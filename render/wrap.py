"""Encode the painted image as WebP and wrap it in an SVG file that a web page can show with <img>."""
import base64
import sys
import cv2

im = cv2.imread(sys.argv[1])
ok, buf = cv2.imencode('.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 85])
b64 = base64.b64encode(buf.tobytes()).decode()
h, w = im.shape[:2]
with open(sys.argv[2], 'w') as f:
    f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><image width="{w}" height="{h}" href="data:image/webp;base64,{b64}"/></svg>\n')
print(sys.argv[2], len(buf))
