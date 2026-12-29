"""Refresh inline critical paths. Run from site root with esbuild 0.28.2 on PATH.
After reviewing changes, renew CSP via python3 -I .github/scripts/security.py --write.
No JavaScript dependencies are downloaded at runtime.
"""
import base64, re, subprocess, hashlib
from pathlib import Path

def text(path):
    return Path(path).read_text(encoding='utf-8')
def data(path):
    return base64.b64encode(Path('assets/fast',path).read_bytes()).decode()
def command(*args,source=None):
    return subprocess.check_output(['esbuild', *args],input=source,text=True).strip()
if command('--version') != '0.28.2':
    raise SystemExit('Use esbuild 0.28.2')
def js(code):
    out=command('--minify','--charset=utf8','--format=iife','--supported:template-literal=false','--target=es2020',source=code)
    if '</script' in out.lower():
        raise ValueError('unsafe closing tag')
    return '<script>'+out+'</script>'
def fill(name,section,content):
    file=Path(name)
    src=text(file)
    result,count=re.subn(f'<!-- {section} -->.*?<!-- /{section} -->',
        lambda m: f'<!-- {section} -->\n'+content+f'\n<!-- /{section} -->',src,flags=re.S)
    if count!=1:
        raise ValueError(f'Expected one managed {section} in {name}')
    file.write_text(result,encoding='utf-8')
def style(css):
    return '<style>'+command('--minify','--loader=css','--charset=utf8',source=css)+'</style>'
boot = js(text('src/boot.js'))
for page in ('index.html','works/index.html','704/index.html','share/index.html'):
    fill(page, 'slow-link', boot)
css=text('src/site.css').replace('url(../','url(')
cut=css.index('html:has(dialog[open])')
fill('index.html','gallery-style','<template id="gallery-style">'+style(css[cut:])+'</template>')
css=css[:cut]
css+="""
@font-face{font-family:FirstTitle;src:url(data:font/woff2;base64,%s) format("woff2");font-weight:200 900;font-display:swap}
h1,.station h2[lang=en]{font-family:FirstTitle,Wide,Arial,sans-serif}
#stills img:first-child{aspect-ratio:16/9;background:center/100%% 100%% no-repeat url(data:image/webp;base64,%s)}
"""%(data('title.woff2'),data('preview.webp'))
fill('index.html','first-style',style(css))
entry=command('src/site.js','--bundle','--format=esm','--charset=utf8','--target=es2020')
if 'import(' in entry:
    raise ValueError('Unexpected runtime dependency')
retry=text('.github/scripts/art-retry.js')+'\n;\n'
fill('index.html','first-script',js(retry+text('works/terminal.js')+'\n;\n'+entry))
fill('works/index.html','first-style',style(text('works/page.css')))
fill('works/index.html','first-script',js(retry+'\n;\n'.join(text('works/'+x+'.js') for x in ('webgl','terminal','main'))))

# A change to one of the original modules must be carried through to production.
sources = [
    '.github/scripts/art-retry.js',
    'src/boot.js', 'src/cinema.js', 'src/site.js', 'src/site.css', 'src/gesture.js', 'src/catalog.js', 'src/wall.js',
    'works/webgl.js', 'works/terminal.js', 'works/main.js', 'works/page.css',
    'assets/fast/title.woff2', 'assets/fast/preview.webp', '.github/scripts/pack.py'
]
digests = [hashlib.sha256(Path(p).read_bytes()).hexdigest()+'  '+p for p in sources]
Path('.github/inline.sha256').write_text('\n'.join(digests)+'\n',encoding='utf-8')
