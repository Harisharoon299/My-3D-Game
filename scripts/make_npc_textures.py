#!/usr/bin/env python3
"""Builds recoloured NPC versions of the player character texture atlas.

The player GLB has one material / one texture atlas (shirt, jeans, skin, hair).
This script recolours those regions into different clothes, skin tones, hair
colours and facial hair, so every NPC built from the player model looks
different. Output: public/models/npc_look_<n>.jpg (1024x1024).

Run from the project root:  python3 scripts/make_npc_textures.py
"""
import io
import os
import struct
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GLB = os.path.join(ROOT, 'public', 'models', 'player.glb')
OUT_DIR = os.path.join(ROOT, 'public', 'models')
SIZE = 768


def read_glb_image(path, image_name='rig_basecolor'):
    data = open(path, 'rb').read()
    json_len = struct.unpack_from('<I', data, 12)[0]
    import json
    gltf = json.loads(data[20:20 + json_len])
    bin_start = 20 + json_len + 8
    for img in gltf['images']:
        if img.get('name') != image_name:
            continue
        bv = gltf['bufferViews'][img['bufferView']]
        off = bin_start + bv.get('byteOffset', 0)
        return Image.open(io.BytesIO(data[off:off + bv['byteLength']])).convert('RGB')
    raise SystemExit('basecolor image not found in ' + path)


def luma(r, g, b):
    return 0.3 * r + 0.59 * g + 0.11 * b


# (shirt, bottom, skin, hair, clean_shave, beard)
LOOKS = [
    ((225, 228, 232), (222, 216, 200), (198, 150, 120), (26, 24, 24), False, False),  # 0 white kameez
    ((86, 132, 190), (40, 44, 62), (168, 118, 86), (26, 24, 24), True, False),        # 1 blue shirt, jeans
    ((62, 122, 84), (38, 42, 50), (140, 96, 66), (24, 22, 22), False, False),         # 2 green shirt
    ((204, 160, 60), (92, 70, 48), (186, 136, 104), (70, 46, 30), True, False),       # 3 mustard shirt
    ((142, 52, 52), (72, 74, 80), (206, 160, 130), (24, 22, 22), False, False),       # 4 maroon shirt
    ((42, 122, 122), (150, 135, 105), (120, 82, 56), (24, 22, 22), True, False),      # 5 teal shirt, khaki
    ((58, 60, 66), (38, 42, 56), (100, 68, 46), (22, 20, 20), False, False),          # 6 charcoal
    ((214, 122, 150), (214, 122, 150), (196, 148, 118), (24, 22, 22), True, False),   # 7 pink kameez
    ((42, 42, 46), (42, 42, 46), (170, 120, 90), (20, 18, 18), True, False),          # 8 black abaya
    ((238, 238, 232), (232, 226, 210), (150, 104, 74), (168, 164, 158), True, True),  # 9 elder, grey hair, beard
    ((232, 122, 48), (40, 44, 52), (176, 126, 94), (24, 22, 22), True, False),        # 10 orange shirt
    ((122, 82, 152), (66, 64, 96), (188, 140, 108), (50, 34, 24), True, False),       # 11 purple
    ((246, 210, 84), (62, 96, 156), (188, 140, 108), (70, 46, 30), True, False),      # 12 yellow (kids)
    ((244, 244, 240), (150, 140, 120), (132, 90, 62), (24, 22, 22), True, False),     # 13 off-white, tan trouser
]

# face region in 1024 UV space (found from the atlas: one eye, nose, moustache)
FACE = (556, 682, 614, 762)
MOUSTACHE = (562, 734, 607, 750)
CHIN = (566, 748, 604, 763)


def classify(r, g, b):
    L = luma(r, g, b)
    sat = max(r, g, b) - min(r, g, b)
    if L < 22:
        return 'bg'
    if r > g + 8 and g > b and (r - b) > 18 and L > 70 and r > 86:
        return 'skin'
    if b > r + 8 and L < 105:
        return 'bottom'
    if sat < 24 and 26 < L < 165:
        return 'shirt'
    if L < 120 and r >= g and g >= b:
        return 'hair'
    return 'other'


def scale_to(px, target, ref):
    f = max(0.42, min(1.3, px / ref))
    return (
        min(255, int(target[0] * f)),
        min(255, int(target[1] * f)),
        min(255, int(target[2] * f)),
    )


def make_look(base, look):
    shirt, bottom, skin, hair, clean, beard = look
    src = base.load()
    img = Image.new('RGB', base.size)
    dst = img.load()
    skin_ref = max(60.0, luma(*skin))
    shirt_ref = 90.0
    bottom_ref = 46.0
    hair_ref = 46.0
    for y in range(base.size[1]):
        for x in range(base.size[0]):
            r, g, b = src[x, y]
            k = classify(r, g, b)
            L = luma(r, g, b)
            if k == 'skin':
                c = scale_to(L, skin, 140.0)
            elif k == 'bottom':
                c = scale_to(L, bottom, bottom_ref)
            elif k == 'shirt':
                c = scale_to(L, shirt, shirt_ref)
            elif k == 'hair':
                c = scale_to(L, hair, hair_ref)
            else:
                c = (r, g, b)
            dst[x, y] = c

    # facial hair: remove the moustache for some looks, add a beard for elders
    if clean or beard:
        fx0, fy0, fx1, fy1 = MOUSTACHE
        sp = img.load()
        for y in range(fy0, fy1):
            for x in range(fx0, fx1):
                r, g, b = sp[x, y]
                L = luma(r, g, b)
                # dark brown moustache pixels inside the face patch
                if L < 118 and r >= g >= b and (r - b) > 8:
                    sp[x, y] = scale_to(L + 34, skin, 140.0)
    if beard:
        d = ImageDraw.Draw(img, 'RGBA')
        cx0, cy0, cx1, cy1 = CHIN
        d.ellipse((cx0, cy0 - 2, cx1, cy1), fill=(hair[0] // 3, hair[1] // 3, hair[2] // 3, 205))
        d.ellipse((cx0 + 4, cy0 - 3, cx1 - 4, cy1 - 3), fill=(hair[0] // 2, hair[1] // 2, hair[2] // 2, 170))
        # moustache stays dark for the bearded look
        mx0, my0, mx1, my1 = MOUSTACHE
        d.ellipse((mx0 + 1, my0 + 1, mx1 - 1, my1 - 1), fill=(hair[0] // 2, hair[1] // 2, hair[2] // 3, 185))
    return img


def main():
    base = read_glb_image(GLB).resize((SIZE, SIZE), Image.LANCZOS)
    for i, look in enumerate(LOOKS):
        out = make_look(base, look)
        path = os.path.join(OUT_DIR, f'npc_look_{i}.jpg')
        out.save(path, 'JPEG', quality=78, optimize=True)
        print('wrote', path, os.path.getsize(path))
    # contact sheet for a quick visual check
    cols = 5
    rows = (len(LOOKS) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * 256, rows * 256), (12, 12, 12))
    for i in range(len(LOOKS)):
        im = Image.open(os.path.join(OUT_DIR, f'npc_look_{i}.jpg')).resize((256, 256))
        sheet.paste(im, ((i % cols) * 256, (i // cols) * 256))
    prev = os.path.join(ROOT, 'tmp', 'npc_looks_sheet.jpg')
    os.makedirs(os.path.dirname(prev), exist_ok=True)
    sheet.save(prev, 'JPEG', quality=88)
    print('sheet', prev)


if __name__ == '__main__':
    main()
