import numpy as np
from PIL import Image, ImageFilter
from rembg import remove, new_session

SRC = "public/hero/hero-runner.webp"
OUT = "public/hero/hero-runner.webp"
BG = (0x1C, 0x1B, 0x19)

img = Image.open(SRC).convert("RGB")
session = new_session("u2net")
person = remove(img, session=session)  # RGBA

w, h = person.size
alpha = np.array(person.getchannel("A"), dtype=np.float32) / 255.0

# Slight erosion kills light-background fringe on the silhouette edge
mask_img = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))
alpha = np.array(mask_img, dtype=np.float32) / 255.0

# Rim light: band just inside the silhouette edge, soft falloff
inner = np.array(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(9)), dtype=np.float32) / 255.0
edge = np.clip(alpha - inner, 0, 1)  # bright right at the edge
edge_soft = np.array(Image.fromarray((edge * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)), dtype=np.float32) / 255.0

# Directional rim: stronger on upper-left (key light side)
yy, xx = np.mgrid[0:h, 0:w]
dir_w = np.clip(1.0 - (xx / w * 0.6 + yy / h * 0.4), 0.35, 1.0).astype(np.float32)
rim = edge_soft * dir_w * 0.35  # subtle

base = np.zeros((h, w, 3), dtype=np.float32)
base[:] = BG

rgb = np.array(person.convert("RGB"), dtype=np.float32)
# add rim as warm-neutral light on the person's edge pixels
lit = np.clip(rgb + rim[..., None] * np.array([255.0, 246.0, 230.0], dtype=np.float32), 0, 255)

a = alpha[..., None]
out = base * (1 - a) + lit * a
Image.fromarray(out.astype(np.uint8)).save(OUT, "WEBP", quality=92)
print("saved", OUT, Image.open(OUT).size)
