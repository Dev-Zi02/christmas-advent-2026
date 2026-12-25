"""25일 만화 페이지용 그림 조각을 만든다.

site/img 의 투명 webp 중에서
 - 글자가 없는 그림은 그대로 복사하고
 - 그림 속에 손글씨가 박혀 있는 조각(말풍선, 똑똑, 죽·음)은 글자/말풍선만 지워서
   comic/img 에 저장한다. 지운 글자는 페이지에서 실제 텍스트(한글·스페인어)로 얹는다.

실행: python tools/comic_art.py   (Pillow, numpy, scipy 필요)
"""
import shutil
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "site" / "img"
OUT = ROOT / "comic" / "img"
OUT.mkdir(parents=True, exist_ok=True)

PLAIN = [
    "love-art", "gift-art", "sin-art", "sad-art", "holy-god", "holy-girl",
    "cross", "rise-jesus", "hug",
]
for name in PLAIN:
    shutil.copy(SRC / f"{name}.webp", OUT / f"{name}.webp")


def load(name):
    return np.array(Image.open(SRC / f"{name}.webp").convert("RGBA"))


def save(arr, name, pad=6):
    """투명 여백을 pad 만큼만 남기고 잘라서 저장"""
    ys, xs = np.nonzero(arr[..., 3] > 12)
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad + 1, arr.shape[0])
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad + 1, arr.shape[1])
    Image.fromarray(arr[y0:y1, x0:x1]).save(OUT / f"{name}.webp", quality=92, method=6)
    print(name, arr[y0:y1, x0:x1].shape[1], "x", arr[y0:y1, x0:x1].shape[0])


def components(arr, grow=4):
    """붙어 있는(가까운) 잉크끼리 묶은 덩어리 라벨"""
    ink = arr[..., 3] > 30
    lab, n = ndimage.label(ndimage.binary_dilation(ink, iterations=grow))
    return lab, n


def keep(arr, labels, wanted):
    out = arr.copy()
    mask = np.isin(labels, wanted)
    out[~mask] = 0
    return out


# 죽음 조각: 가장 큰 덩어리(껍질)만 남기고 글자·낙서는 지운다
for name in ("rise-left", "rise-right"):
    a = load(name)
    lab, n = components(a, grow=2)
    sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    a = keep(a, lab, [int(np.argmax(sizes)) + 1])
    if name == "rise-right":  # '음'의 ㅁ이 껍질에 붙어 남으므로 안쪽을 비운다
        a[90:144, 50:83] = 0
    save(a, name)

# 기도 장면: 말풍선과 꼬리는 지우고 기도하는 아이만 남긴다
a = load("pray-art")
lab, n = components(a)
com = ndimage.center_of_mass(np.ones_like(lab), lab, range(1, n + 1))
girl = [i + 1 for i, (cy, cx) in enumerate(com) if cx < 250]
save(keep(a, lab, girl), "pray-girl")

# 유일한 길: 십자가를 잡은 두 사람만 남긴다 (말풍선은 글자와 함께 CSS로 다시 그림)
a = load("way-art")
a = a[:202, 90:665].copy()
save(a, "way-people", pad=2)

# 문 두드리기: '똑똑' 글자만 지운다
a = load("knock-scene")
lab, n = ndimage.label(a[..., 3] > 30, structure=np.ones((3, 3)))
for i, sl in enumerate(ndimage.find_objects(lab), start=1):
    ys, xs = sl
    if xs.stop <= 214 and ys.start >= 138 and ys.stop <= 198:
        a[lab == i] = 0
save(a, "knock-scene", pad=0)
