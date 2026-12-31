"""Check the published tree. Use --write only after reviewing inline script changes."""

import argparse
import base64
import hashlib
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit


PAGES = {"index.html", "704/index.html", "works/index.html", "share/index.html"}
DOMAIN = "dingchenxi704.com"
# Mirror the published static routes. Before adding an unsupported path, update
# the edge rules and verify the new URL, then update this release check.
# Keep ZIP distribution restricted to the reviewed release, including its bytes.
SKILL_ZIP = "share/maskbeat-video-2.1.0-rc2.zip"
SKILL_SHA256 = "bc477dbf7df04a9d14d809db8ec66141aeeeeb95a66ef5aa802234838d8826e4"
PUBLIC_AUXILIARY = {
    "src/boot.js", "src/catalog.js", "src/cinema.js", "src/gesture.js",
    "src/lights.js", "src/site.css", "src/site.js", "src/wall.js",
    "works/main.js", "works/page.css", "works/terminal.js", "works/webgl.js",
    "art/ReactBits-License.txt", "art/Three-License.txt",
    "art/Unbounded-License.txt", "assets/Manrope-License.txt",
    "robots.txt", "sitemap.xml", "favicon.ico", "apple-touch-icon.png",
    "apple-touch-icon-precomposed.png",
}


def check_delivery(paths):
    if SKILL_ZIP not in paths or hashlib.sha256(Path(SKILL_ZIP).read_bytes()).hexdigest() != SKILL_SHA256:
        raise ValueError(f"missing or changed Skill release: {SKILL_ZIP}")
    for name in sorted(paths):
        if name.startswith(".github/") or name in {
            "CNAME", "README.md", "LICENSE", ".nojekyll", ".gitignore", ".gitattributes"
        }:
            continue  # repository metadata
        if name == SKILL_ZIP or name in PAGES or name in PUBLIC_AUXILIARY:
            continue
        if (name.startswith(("art/", "assets/", "share/"))
                and name.endswith((".woff2", ".webp", ".svg", ".mp4"))
                and "/." not in name):
            continue
        raise ValueError(f"review edge delivery rules before adding this public path: {name}")


# The published root contains only these static formats, plus repository metadata.
# Review and extend the list if a future release intentionally adds a new file type.
STATIC = {".html", ".css", ".js", ".webp", ".woff2", ".mp4", ".jpg", ".jpeg", ".png", ".avif", ".ico"}
SPECIAL = {"CNAME", ".nojekyll", ".gitignore", ".gitattributes", "README.md", "LICENSE",
           "robots.txt", "sitemap.xml", "assets/d.svg"}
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
            if path.suffix.lower() == ".zip" and path.as_posix() != SKILL_ZIP:
                raise ValueError(f"unapproved ZIP archive: {path}")
            if (path.parts[0] != ".github" and path.as_posix() not in SPECIAL
                    and path.as_posix() != SKILL_ZIP
                    and path.suffix.lower() not in STATIC and not path.name.endswith("-License.txt")):
                raise ValueError(f"unexpected file for a public static site: {path}")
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
        if len(fields) != len(attrs) or any(name.startswith('on') for name in fields):
            raise ValueError(f"duplicate attribute or inline handler on {tag}")
        if tag in {"object", "embed", "form", "base", "iframe"}:
            raise ValueError(f"unexpected embedded or active markup: {tag}")
        if tag == "a" and fields.get("target") == "_blank":
            if "noopener" not in (fields.get("rel") or "").split():
                raise ValueError("new window link requires noopener")
        for key in ("src", "href", "poster", "data-src"):
            if not fields.get(key):
                continue
            address = urlsplit(fields[key].strip())
            outbound = tag == "a" and key == "href" and address.scheme == "https" and address.hostname
            if (address.scheme or address.netloc) and not outbound:
                if address.scheme != "https" or address.netloc != DOMAIN:
                    raise ValueError(f"non-local automatic resource or unsupported URL: {tag} {key}")
        if tag == "meta":
            if (fields.get("http-equiv") or "").lower() == "refresh":
                raise ValueError("unexpected automatic redirect")
            self.csp += (fields.get("http-equiv") or "").lower() == "content-security-policy"
            self.referrer += (fields.get("name") or "").lower() == "referrer"
        if tag == "script":
            if "src" in fields:
                raise ValueError("page scripts must be bundled for hash-only CSP")
            self.inline = True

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
    if not hashes:
        raise ValueError(f"{path}: missing inline application")
    frames = "'self'" if path == Path('index.html') else "'none'"
    policy = (
        f"default-src 'none'; script-src {hashes}; script-src-attr 'none'; "
        "connect-src 'none'; worker-src 'none'; "
        "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; "
        "media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'; "
        f"frame-src {frames}; upgrade-insecure-requests"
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
    check_delivery(inventory)
    for name, builder in [('inline', 'pack.py'), ('thumbnails', 'thumbnails.mjs')]:
        manifest = Path(f'.github/{name}.sha256').read_text(encoding='utf-8').splitlines()
        if not manifest:
            raise ValueError('empty source manifest: ' + name)
        for record in manifest:
            expected, source = record.split('  ', 1)
            if source not in inventory or hashlib.sha256(Path(source).read_bytes()).hexdigest() != expected:
                raise ValueError('Rebuild with .github/scripts/' + builder + ' after editing ' + source)
    for asset in ('latte-960', 'latte-1600', 'latte-1920', 'wallpaper-1280', 'wallpaper-1920', 'ink-1200'):
        if f'assets/fast/{asset}.webp' not in inventory:
            raise ValueError("missing optimized texture: " + asset)
    # The production icon is raw SVG. Allow only the simple geometric drawing it uses.
    from xml.etree import ElementTree
    icon = ElementTree.parse("assets/d.svg")
    for element in icon.iter():
        if (element.tag not in {"{http://www.w3.org/2000/svg}" + n for n in ("svg", "g", "rect", "path", "circle")}
                or any(k.lower().startswith("on") or k.lower().endswith(("href", "style"))
                       or "url(" in v.lower() for k, v in element.attrib.items())):
            raise ValueError("unexpected SVG element or active attribute")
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
