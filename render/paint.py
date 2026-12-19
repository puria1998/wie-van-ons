"""Turn the HDR render into a finished 'painted' image: tonemap, soft background, oil-paint finish, canvas grain."""
import sys
import cv2
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
OW, OH = 1280, 800

hdr = cv2.imread(src, cv2.IMREAD_UNCHANGED).astype(np.float32)  # BGR float
H, W = hdr.shape[:2]
dep = np.fromfile(src + ".depth", dtype=np.float32).reshape(H, W)

# exposure + ACES filmic
x = np.clip(hdr * 1.08, 0, None)
a, b, c, d, e = 2.51, 0.03, 2.43, 0.59, 0.14
x = np.clip((x * (a * x + b)) / (x * (c * x + d) + e), 0, 1)
x = np.power(x, 1 / 2.2)
img = (x * 255 + 0.5).astype(np.uint8)

# soft focus on the curtain (depth of field)
far = np.clip((dep - 10.5) / 2.0, 0, 1)[..., None]
blur = cv2.GaussianBlur(img, (0, 0), 7)
img = (img * (1 - far) + blur * far).astype(np.uint8)

img = cv2.resize(img, (OW, OH), interpolation=cv2.INTER_AREA)

# oil-paint finish, blended so it stays crisp ("hyperrealistic painting")
oil = cv2.xphoto.oilPainting(img, 5, 1)
oil = cv2.bilateralFilter(oil, 7, 30, 5)
img = cv2.addWeighted(img, 0.72, oil, 0.28, 0)

# a touch more colour, like varnished paint
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV).astype(np.float32)
hsv[..., 1] = np.clip(hsv[..., 1] * 1.12, 0, 255)
img = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)

# brush-stroke texture: directional noise
rng = np.random.default_rng(7)
n = rng.standard_normal((OH // 2, OW // 2)).astype(np.float32)
n = cv2.resize(n, (OW, OH), interpolation=cv2.INTER_CUBIC)
k = np.zeros((9, 9), np.float32)
cv2.line(k, (0, 7), (8, 1), 1.0, 1)
k /= k.sum()
strokes = cv2.filter2D(n, -1, k)
strokes = strokes / (strokes.std() + 1e-6)

# canvas weave
yy, xx = np.mgrid[0:OH, 0:OW].astype(np.float32)
weave = (np.sin(xx * 1.9) * np.sin(yy * 1.9)) * 0.5
fine = cv2.GaussianBlur(rng.standard_normal((OH, OW)).astype(np.float32), (0, 0), 0.7)
tex = 1 + 0.007 * strokes + 0.006 * weave + 0.006 * fine

# gentle vignette
cx, cy = OW / 2, OH * 0.45
r = np.sqrt(((xx - cx) / OW) ** 2 + ((yy - cy) / OH) ** 2)
vig = 1 - 0.35 * np.clip(r - 0.25, 0, 1) ** 1.5 * 2.2

out = img.astype(np.float32) * (tex * vig)[..., None]
# slight unsharp to keep features crisp
soft = cv2.GaussianBlur(out, (0, 0), 1.2)
out = cv2.addWeighted(out, 1.35, soft, -0.35, 0)
out = np.clip(out, 0, 255).astype(np.uint8)

cv2.imwrite(dst, out)
print(dst, out.shape)
