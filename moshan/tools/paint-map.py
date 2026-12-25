"""Paints the in-game map in ink and wash from the baked terrain. Run after bake-world.mjs."""
import os
import numpy as np
from PIL import Image, ImageFilter
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
N = 1280
Image.MAX_IMAGE_PIXELS = None
H = np.asarray(Image.open(f'{A}/height.png'), dtype=np.float32) / 65535 * 660 - 40
H = np.asarray(Image.fromarray(H).resize((N, N), Image.BILINEAR))
mask = np.asarray(Image.open(f'{A}/mask.png').resize((N, N), Image.BILINEAR), dtype=np.float32) / 255
tint = np.asarray(Image.open(f'{A}/tint.png').convert('RGB').resize((N, N), Image.BICUBIC), dtype=np.float32) / 255
rng = np.random.default_rng(3)
def cloud(s, o=5):
    t = np.zeros((N, N), np.float32); a = 1; n = 0
    for _ in range(o):
        k = max(2, int(N / s)); t += a * np.asarray(Image.fromarray(rng.random((k, k)).astype(np.float32)).resize((N, N), Image.BICUBIC)); n += a; a *= .5; s /= 2
    return t / n
S = 2560 / N; gy, gx = np.gradient(H, S); sl = np.hypot(gx, gy)
sm = np.asarray(Image.fromarray(H).resize((N // 16, N // 16), Image.BOX).resize((N, N), Image.BICUBIC)); curv = H - sm
paper = np.array([.925, .885, .800]) * (0.95 + .10 * cloud(400)[..., None]) * (0.975 + .05 * rng.random((N, N, 1)))
nx, ny, nz = -gx, -gy, np.ones_like(gx); L = np.sqrt(nx**2 + ny**2 + 1); sh = (nx * -.55 + ny * -.62 + nz * .56) / L
ink = np.clip((.50 - sh) * 1.05, 0, 1) * np.clip(sl * 1.5, 0, 1) * (.62 + .7 * cloud(60))
ridge = np.clip(-curv / 7, 0, 1) * np.clip(sl * 1.1, 0, 1) * .55
land = H > 0
wash = np.clip(sl * 1.3, 0, 1)[..., None]
col = paper * (1 - .30 * (1 - wash)) + paper * (tint ** .8 * 1.45) * .30 * (1 - wash)
sea = np.clip(-H / 26, 0, 1); wat = np.array([.56, .675, .69]) * (.93 + .14 * cloud(120)[..., None]); wat = wat * (1 - .20 * sea[..., None]) + paper * .02
f = np.clip(H / .8 + .5, 0, 1)[..., None]; col = wat * (1 - f) + col * f
dark = np.array([.13, .125, .14]); a = np.clip(ink + ridge, 0, .92)[..., None] * f; col = col * (1 - a) + dark * a
edge = np.exp(-(H / 1.5) ** 2) * np.clip(1.6 - sl, .3, 1); col = col * (1 - .75 * edge[..., None]) + dark * .75 * edge[..., None]
rip = (np.sin(H * 1.9 + cloud(200) * 6) > .93) & (H < -1.2) & (H > -15); col[rip] = col[rip] * .90
tr = mask[..., 2] * (rng.random((N, N)) > .955); tr = np.asarray(Image.fromarray((tr * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.7)), np.float32) / 255
tc = (tint * np.array([.75, .62, .6])); col = col * (1 - .62 * tr[..., None]) + tc * .62 * tr[..., None]
rd = np.clip((mask[..., 0] - .45) * 3, 0, 1)[..., None]; col = col * (1 - .8 * rd) + np.array([.62, .36, .22]) * .8 * rd
snow = np.clip((H - 360) / 60, 0, 1)[..., None] * (1 - a); col = col * (1 - .7 * snow) + .98 * .7 * snow
Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.2, 60)).save(f'{A}/map.webp', quality=82, method=6)
print(os.path.getsize(f'{A}/map.webp') // 1024, 'KB')
