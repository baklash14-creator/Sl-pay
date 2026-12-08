"""Builds sl-pay.html, a single-file copy of the app, from css/ and js/."""
import pathlib, re
root = pathlib.Path(__file__).parent
page = (root / "index.html").read_text()
head = '<title>SL Pay</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n'
head += re.search(r'<link rel="stylesheet" href="https://fonts[^>]+>', page).group(0)
body = re.search(r"<!--app-->(.*)<!--/app-->", page, re.S).group(1)
out = head + "\n<style>\n" + (root / "css/style.css").read_text() + "</style>\n" + body
out += '<script src="https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js"></script>\n'
for f in ("js/logos.js", "js/qr.js", "js/app.js"):
    out += "<script>\n" + (root / f).read_text() + "</script>\n"
import base64
out = re.sub(r'src="(img/[^"]+)"', lambda m: 'src="data:image/jpeg;base64,' + base64.b64encode((root / m[1]).read_bytes()).decode() + '"', out)
(root / "sl-pay.html").write_text(out)
