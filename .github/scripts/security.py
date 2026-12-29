"""Check the published tree. Use --write only after reviewing inline script changes."""

import argparse
import base64
import hashlib
from html.parser import HTMLParser
from pathlib import Path
import re
import sys


PAGES = {"index.html", "704/index.html", "works/index.html", "share/index.html"}
DOMAIN = "dingchenxi704.com"
SENSITIVE = re.compile(
    r"(?:^|[._-])(?:env|secrets?|credentials?|passwords?|tokens?|private[-_]?key|"
    r"service[-_]?account|id_rsa|id_ed25519|id_ecdsa|kubeconfig)(?:[._-]|$)"
    r"|\.(?:key|pem|pfx|p12|jks|keystore|kdbx|sql|db|sqlite3?|bak|tfstate)(?:\.|$)"
    r"|^(?:config|settings|auth|firebase|appsettings)(?:\.[\w-]+)*\.json$"
    r"|^\.(?:git|npmrc|netrc|pypirc|ssh|aws|gnupg|docker|htaccess|htpasswd|wrangler)$",
    re.I,
)
# Match the managed header only at the start, before any resource or script.
HEADER = re.compile(
    r'\A(\ufeff?\s*<!doctype html>\s*<html\b[^>]*>\s*<head>\s*<meta charset="utf-8">)'
    r'(?:\s*<meta http-equiv="Content-Security-Policy" content="[^"]*">)?'
    r'(?:\s*<meta name="referrer" content="[^"]*">)?',
    re.I,
)


def files(directory):
    for path in sorted(directory.iterdir()):
        if path.is_symlink():
            raise ValueError(f"symbolic link forbidden: {path}")
        if path == Path(".git"):
            continue
        if SENSITIVE.search(path.name) or (
            path.parts[0] != ".github" and path.suffix.lower() in {".ini", ".toml", ".yaml", ".yml", ".conf"}
        ):
            raise ValueError(f"unexpected private/configuration path: {path}")
        if path.is_dir():
            yield from files(path)
        elif path.is_file():
            yield path.as_posix()
        else:
            raise ValueError(f"unexpected file type: {path}")


class Scripts(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hashes = []
        self.inline = False
        self.csp = self.referrer = 0

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if tag == "meta":
            self.csp += (fields.get("http-equiv") or "").lower() == "content-security-policy"
            self.referrer += (fields.get("name") or "").lower() == "referrer"
        if tag == "script":
            self.inline = "src" not in fields

    def handle_data(self, text):
        if self.inline:
            # Browsers normalize line endings before hashing the script text.
            text = text.replace("\r\n", "\n").replace("\r", "\n")
            digest = hashlib.sha256(text.encode()).digest()
            self.hashes.append("'sha256-" + base64.b64encode(digest).decode() + "'")

    def handle_endtag(self, tag):
        if tag == "script":
            self.inline = False


def updated(path):
    source = path.read_bytes().decode()
    match = HEADER.match(source)
    if not match:
        raise ValueError(f"{path}: expected UTF-8 metadata first in head")
    parser = Scripts()
    parser.feed(source)
    parser.close()
    if parser.inline:
        raise ValueError(f"{path}: unclosed script")
    hashes = " ".join(parser.hashes)
    policy = (
        f"default-src 'self'; script-src 'self' {hashes}; script-src-attr 'none'; "
        "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; "
        "media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'; "
        "frame-src 'self'; upgrade-insecure-requests"
    )
    newline = "\r\n" if "\r\n" in source[:128] else "\n"
    header = (f'<meta http-equiv="Content-Security-Policy" content="{policy}">'
              '<meta name="referrer" content="no-referrer">')
    result = match[1] + newline + header + source[match.end():]
    if result != source or (parser.csp, parser.referrer) != (1, 1):
        check = Scripts()
        check.feed(result)
        check.close()
        if (check.csp, check.referrer) != (1, 1) or check.hashes != parser.hashes:
            raise ValueError(f"{path}: ambiguous or misplaced security metadata")
        if result != source:
            return result.encode()
    return None


def main():
    options = argparse.ArgumentParser(description=__doc__)
    options.add_argument("--write", action="store_true", help="refresh the managed HTML metadata")
    args = options.parse_args()
    inventory = set(files(Path(".")))
    pages = {p for p in inventory if p.lower().endswith((".html", ".htm", ".xhtml"))}
    if pages != PAGES:
        raise ValueError("unexpected or missing pages: " + ", ".join(sorted(pages ^ PAGES)))
    if ".nojekyll" not in inventory:
        raise ValueError("missing .nojekyll")
    if "CNAME" not in inventory or Path("CNAME").read_text(encoding="utf-8") not in (DOMAIN, DOMAIN + "\n"):
        raise ValueError("CNAME must contain only " + DOMAIN)
    manifest = Path('.github/inline.sha256').read_text(encoding='utf-8').splitlines()
    if not manifest:
        raise ValueError("empty inline source manifest")
    for record in manifest:
        expected, source = record.split('  ', 1)
        if source not in inventory or hashlib.sha256(Path(source).read_bytes()).hexdigest() != expected:
            raise ValueError("Rebuild with .github/scripts/pack.py after editing " + source)
    for asset in ('latte-960', 'latte-1600', 'latte-1920', 'wallpaper-1280', 'wallpaper-1920', 'ink-1200'):
        if f'assets/fast/{asset}.webp' not in inventory:
            raise ValueError("missing optimized texture: " + asset)
    changes = {}
    for name in sorted(pages):
        content = updated(Path(name))
        if content is not None:
            changes[name] = content
    if changes and not args.write:
        raise ValueError("CSP, script hash or referrer mismatch: " + ", ".join(changes))
    for name, content in changes.items():
        Path(name).write_bytes(content)
        print("Updated", name)
    print(f"OK: {DOMAIN}, .nojekyll, publication paths and {len(pages)} page policies")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        sys.exit(f"Security check failed: {error}")
