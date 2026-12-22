import os, re, sys, json, hashlib, subprocess, urllib.parse, urllib.request
# Usage : build.py docs                                        (Kioku)
#         build.py docs/anniversaires tanjobi 誕 "#2a2350" "#d8342b"  (Tanjobi)
APP = sys.argv[1]
NAME, GLYPH, GROUND, SEAL = (sys.argv[2:] + ["kioku", "記", "#f3ede0", "#c23b2a"][len(sys.argv) - 2:])
# Applis indépendantes rangées dans le dossier d'une autre : à ne pas mélanger.
NESTED = [d for d in sorted(os.listdir(APP)) if os.path.exists(os.path.join(APP, d, "index.html"))]
def walk():
    for root, dirs, fs in os.walk(APP):
        if root == APP: dirs[:] = [d for d in dirs if d not in NESTED]
        yield root, dirs, fs
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"}
def get(url, headers={}):
    return urllib.request.urlopen(urllib.request.Request(url, headers=headers)).read()
# 1. caractères utilisés
chars = set()
for root, _, fs in walk():
    for f in fs:
        if f.endswith((".js", ".html", ".css")) and "fonts" not in root:
            chars |= set(open(os.path.join(root, f), encoding="utf-8").read())
chars |= set(" !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~«»’…éèêëàâäîïôöùûüçœæÉÈÊÀÂÎÔÙÛÇŒ°×÷−–—·")
chars |= {chr(c) for c in range(0x3041, 0x3097)} | {chr(c) for c in range(0x30A0, 0x30FF)}
chars = "".join(sorted(c for c in chars if c.isprintable() and c not in "\n\r\t"))
os.makedirs(f"{APP}/fonts", exist_ok=True)
css_out = []
for fam, wts in [("Shippori Mincho", "600"), ("Zen Kaku Gothic New", "400;700")]:
    url = "https://fonts.googleapis.com/css2?family=" + fam.replace(" ", "+") + ":wght@" + wts + "&display=swap&text=" + urllib.parse.quote(chars)
    css = get(url, UA).decode()
    for m in re.finditer(r"@font-face \{(.*?)\}", css, re.S):
        block = m.group(1)
        w = re.search(r"font-weight: (\d+)", block).group(1)
        src = re.search(r"url\((.*?)\)", block).group(1)
        name = fam.replace(" ", "") + "-" + w + ".woff2"
        open(f"{APP}/fonts/{name}", "wb").write(get(src, UA))
        css_out.append(f"@font-face{{font-family:'{fam}';font-weight:{w};font-style:normal;font-display:swap;src:url({name}) format('woff2')}}")
open(f"{APP}/fonts/fonts.css", "w").write("\n".join(css_out))
# 2. icônes
os.makedirs(f"{APP}/icons", exist_ok=True)
css = get("https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@800&text=" + urllib.parse.quote(GLYPH)).decode()
ttf = get(re.search(r"url\((.*?)\)", css).group(1))
open("/tmp/kioku-icon.ttf", "wb").write(ttf)
from PIL import Image, ImageDraw, ImageFont
def icon(size, mask=False):
    im = Image.new("RGB", (size, size), GROUND)
    d = ImageDraw.Draw(im)
    pad = size * (0.2 if mask else 0.1)
    d.rounded_rectangle([pad, pad, size - pad, size - pad], radius=size * 0.12, fill=SEAL)
    f = ImageFont.truetype("/tmp/kioku-icon.ttf", int(size * (0.42 if mask else 0.55)))
    d.text((size / 2, size / 2), GLYPH, font=f, fill="white", anchor="mm")
    return im
for s in (180, 192, 512): icon(s).save(f"{APP}/icons/icon-{s}.png")
icon(512, True).save(f"{APP}/icons/icon-maskable-512.png")
# 3. liste du service worker
files = []
for root, _, fs in walk():
    for f in fs:
        rel = os.path.relpath(os.path.join(root, f), APP)
        if rel != "sw.js": files.append(rel.replace(os.sep, "/"))
files = ["./"] + sorted(files)
h = hashlib.sha1()
for f in files[1:]: h.update(open(os.path.join(APP, f), "rb").read())
tpl = open(os.path.join(os.path.dirname(__file__), "sw.tpl.js")).read()
open(f"{APP}/sw.js", "w").write(tpl.replace("__VERSION__", NAME + "-" + h.hexdigest()[:10]).replace("__FILES__", json.dumps(files)).replace("__NESTED__", json.dumps(NESTED)))
print(len(files), "fichiers en cache, version", h.hexdigest()[:10], "· glyphes:", len(chars))
