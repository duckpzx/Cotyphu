"""Bake the wing spritesheet and measure shoulder positions from the character atlases.

Run from the repository with Python and Pillow: python scripts/build-wing-atlas.py
"""

import colorsys
import json
import math
from pathlib import Path
from statistics import median

from PIL import Image, ImageDraw, ImageOps


ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / "assets/atlases/wings"
WING_SOURCE = ROOT / "design/sources/wings/wing-source.png"
CHARACTERS = ROOT / "assets/atlases/characters"
WIDTH, HEIGHT, ROOT_Y = 144, 112, 84
FLAP_FRAMES = 12
AA = 2

# Rows keep the existing shop item IDs. Palettes reuse the artwork where appropriate.
# Each entry is (source cell, target hue or None, saturation multiplier, brightness).
VARIANTS = [
    (0, None, 1, 1), (1, None, 1, 1), (2, .085, .81, .78), (1, .61, .75, .84),
    (3, None, 1, 1), (4, None, 1, 1), (5, None, 1, 1), (7, .41, 1, 1),
    (3, "rainbow", 1.18, 1.05), (2, None, 1, 1), (0, .45, 1.62, 1.02), (2, .053, .74, .65),
    (6, .632, .96, .84), (7, .79, .73, 1.04), (4, .93, .68, 1.18), (6, None, 1, 1),
]
ROOTS = [(.94, .82), (.94, .83), (.93, .81), (.95, .86),
         (.94, .82), (.94, .82), (.95, .83), (.94, .84)]
SPARKS = [(210, 232, 255), (185, 153, 255), (247, 188, 110), (150, 180, 247),
          (255, 167, 242), (255, 126, 94), (194, 124, 255), (131, 255, 218),
          (255, 190, 243), (255, 220, 122), (150, 255, 220), (255, 173, 116),
          (150, 168, 255), (224, 159, 255), (255, 135, 197), (144, 231, 255)]


def source_wings():
    source = Image.open(WING_SOURCE).convert("RGBA")
    wings = []
    for cell in range(8):
        col, row = cell % 4, cell // 4
        wing = source.crop((col * source.width // 4, row * source.height // 2,
                            (col + 1) * source.width // 4, (row + 1) * source.height // 2))
        bounds = wing.getchannel("A").point(lambda alpha: 255 if alpha >= 48 else 0).getbbox()
        if not bounds:
            raise ValueError(f"Missing wing in source cell {cell}")
        wing = wing.crop(bounds)
        wing.thumbnail((185, 185), Image.Resampling.LANCZOS)
        wings.append(wing)
    return wings


def recolor(wing, hue, saturation, brightness):
    if hue is None:
        return wing
    out = wing.copy()
    pixels = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, alpha = pixels[x, y]
            if not alpha:
                continue
            _, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            new_hue = (.54 + .47 * x / out.width + .15 * y / out.height) % 1 if hue == "rainbow" else hue
            values = colorsys.hsv_to_rgb(new_hue, min(1, s * saturation), min(1, v * brightness))
            pixels[x, y] = (*[round(255 * c) for c in values], alpha)
    return out


def wing_pose(wing, root, hinge, width, height, angle):
    size = (WIDTH * AA, HEIGHT * AA)
    ox, oy = hinge[0] * AA, hinge[1] * AA
    sx, sy = width * AA / wing.width, height * AA / wing.height
    c, s = math.cos(angle), math.sin(angle)
    # Inverse affine transform keeps the attachment root fixed across every pose.
    mapping = (c / sx, s / sx, root[0] * wing.width - (c * ox + s * oy) / sx,
               -s / sy, c / sy, root[1] * wing.height + (s * ox - c * oy) / sy)
    return wing.transform(size, Image.Transform.AFFINE, mapping, Image.Resampling.BICUBIC)


def compose_frame(wing, root, frame, variant, icon=False):
    phase = math.tau * frame / FLAP_FRAMES
    sweep = math.cos(phase)
    # The wing farther from the camera folds earlier and has a shorter apparent span.
    near = wing_pose(wing, root, (69, ROOT_Y), 57 + 12 * sweep, 57 - 4 * sweep, .29 * math.sin(phase))
    far_phase = phase - .48
    far = ImageOps.mirror(wing_pose(wing, root, (69, ROOT_Y),
                                   53 + 10 * math.cos(far_phase), 50, .24 * math.sin(far_phase)))
    if icon:
        near = wing_pose(wing, root, (71, 72), 66, 65, .08)
        far = ImageOps.mirror(near)
    far.alpha_composite(near)
    if not icon:
        effects = Image.new("RGBA", far.size)
        draw = ImageDraw.Draw(effects)
        for i, (x, y) in enumerate(((22, 37), (122, 53), (32, 87))):
            t = (frame / FLAP_FRAMES + i / 3) % 1
            glow = math.sin(t * math.pi) ** 2
            x, y = x * AA, (y - 7 * t) * AA
            r = AA * (1.2 + glow * (3.2 if variant >= 8 else 2.4))
            draw.polygon([(x, y - r), (x + r / 3, y - r / 3), (x + r, y),
                          (x + r / 3, y + r / 3), (x, y + r), (x - r / 3, y + r / 3),
                          (x - r, y), (x - r / 3, y - r / 3)],
                         fill=(*SPARKS[variant], round(225 * glow)))
        far.alpha_composite(effects)
    return far.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)


def write_wing_sheet():
    sources = source_wings()
    sheet = Image.new("RGBA", (WIDTH * (FLAP_FRAMES + 1), HEIGHT * len(VARIANTS)))
    for row, (cell, hue, saturation, brightness) in enumerate(VARIANTS):
        wing = recolor(sources[cell], hue, saturation, brightness)
        for frame in range(FLAP_FRAMES + 1):
            tile = compose_frame(wing, ROOTS[cell], frame, row, icon=frame == FLAP_FRAMES)
            sheet.paste(tile, (frame * WIDTH, row * HEIGHT))
    sheet.save(ART / "wing-cosmetics-v2.webp", quality=87, alpha_quality=100, method=6)


def shoulder(frame):
    alpha = frame.getchannel("A")
    feet = alpha.crop((86, 166, 137, 203)).point(lambda a: 255 if a > 112 else 0).getbbox()
    bottom = 166 + feet[3] if feet else 185
    y = min(157, max(143, bottom - 35))
    centers = []
    pixels = alpha.load()
    for row in range(y, y + 7):
        filled = [x for x in range(73, 151) if pixels[x, row] > 112]
        if filled:
            centers.append((filled[0] + filled[-1]) / 2)
    x = min(111, max(86, round(median(centers) - 11))) if centers else 99
    return [x, y]


def write_shoulder_anchors():
    entries = {}
    for path in sorted(CHARACTERS.glob("*.json")):
        image = Image.open(path.with_suffix(".webp")).convert("RGBA")
        frames = json.loads(path.read_text(encoding="utf-8"))["frames"]
        entries[path.stem] = {}
        for pose, count in (("idle", 18), ("run_throw", 12), ("hurt", 12)):
            anchors = []
            for i in range(count):
                key = f"{pose}_{i if pose == 'run_throw' else f'{i:03}'}"
                f = frames[key]["frame"]
                frame = image.crop((f["x"], f["y"], f["x"] + f["w"], f["y"] + f["h"]))
                if frame.size != (224, 224):
                    frame = frame.resize((224, 224), Image.Resampling.LANCZOS)
                anchors.append(shoulder(frame))
            entries[path.stem][pose] = anchors
    lines = [f"  {json.dumps(name)}: {json.dumps(poses, separators=(',', ':'))}," for name, poses in entries.items()]
    (ROOT / "src/utils/wingAnchors.js").write_text(
        "// Shoulder positions in 224px character frames. Generated by scripts/build-wing-atlas.py.\n"
        "export const WING_ANCHORS = {\n" + "\n".join(lines) + "\n};\n", encoding="utf-8")


if __name__ == "__main__":
    write_wing_sheet()
    write_shoulder_anchors()
