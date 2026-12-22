"""Import the three Craftpix packs shipped with the workspace using Pillow."""

import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parent.parent
ATLAS_ROOT = ROOT / "assets/atlases"
VENDOR_PACK_ROOT = ROOT / "design/vendor_packs"
PACKS = {
    "Bloody_Alchemist": "craftpix-net-938458-free-bloody-alchemist-chibi-character-sprites",
    "Seer": "craftpix-net-787868-free-seer-chibi-character-sprites",
    "Valkyrie": "craftpix-net-469596-free-chibi-valkyrie-character-sprites",
}
POSES = (("Idle", "idle", 18), ("Run Throwing", "run_throw", 12), ("Hurt", "hurt", 12))
FRAME_SIZE = 224
COLUMNS = 7


def sequence(source, character, pose, count):
    paths = [source / pose / f"0_{character}_{pose}_{i:03}.png" for i in range(count)]
    for path in paths:
        if not path.is_file():
            raise FileNotFoundError(path)
    return paths


def write_atlas(skin, poses):
    atlas_dir = ATLAS_ROOT / "characters"
    data_path = atlas_dir / f"{skin}.json"
    image_path = atlas_dir / f"{skin}.webp"
    if skin == "Bloody_Alchemist_1" and data_path.is_file() and image_path.is_file():
        return  # This key is also used by the existing board NPC.

    total = sum(map(len, poses.values()))
    size = {"w": FRAME_SIZE * COLUMNS, "h": FRAME_SIZE * ((total + COLUMNS - 1) // COLUMNS)}
    sheet = Image.new("RGBA", (size["w"], size["h"]))
    frames = {}
    for pose, paths in poses.items():
        for i, path in enumerate(paths):
            index = len(frames)
            x, y = (index % COLUMNS) * FRAME_SIZE, (index // COLUMNS) * FRAME_SIZE
            with Image.open(path) as frame:
                if frame.size != (900, 900) or frame.getchannel("A").getbbox() is None:
                    raise ValueError(f"Invalid source frame: {path}")
                scaled = frame.convert("RGBA").resize((FRAME_SIZE, FRAME_SIZE), Image.Resampling.LANCZOS)
                sheet.paste(scaled, (x, y))
            suffix = str(i) if pose == "run_throw" else f"{i:03}"
            frame_size = {"w": FRAME_SIZE, "h": FRAME_SIZE}
            frames[f"{pose}_{suffix}"] = {
                "frame": {"x": x, "y": y, **frame_size},
                "rotated": False,
                "trimmed": False,
                "spriteSourceSize": {"x": 0, "y": 0, **frame_size},
                "sourceSize": frame_size,
            }
    sheet.save(image_path, quality=90, alpha_quality=100, method=6)
    atlas = {"frames": frames, "meta": {
        "image": image_path.name, "format": "RGBA8888", "size": size, "scale": "1",
    }}
    data_path.write_text(json.dumps(atlas, separators=(",", ":")) + "\n", encoding="utf-8")


def write_preview_frames(character, skin, folder, paths):
    destination = ROOT / "assets/characters" / character / skin / "PNG/PNG Sequences" / folder
    destination.mkdir(parents=True, exist_ok=True)
    for i, source in enumerate(paths):
        target = destination / f"0_{character}_{folder}_{i:03}.png"
        if target.exists():
            continue
        # Existing scene loaders depend on 900px individual PNGs. The in-match
        # atlas above uses the original RGBA images directly.
        with Image.open(source) as frame:
            frame.convert("RGBA").quantize(256, method=Image.Quantize.FASTOCTREE).save(target, optimize=True)


def main():
    for character, pack in PACKS.items():
        for number in range(1, 4):
            skin = f"{character}_{number}"
            source = VENDOR_PACK_ROOT / pack / skin / "PNG/PNG Sequences"
            poses = {}
            for folder, pose, count in POSES:
                paths = sequence(source, character, folder, count)
                poses[pose] = paths
                write_preview_frames(character, skin, folder, paths)
            blinking = sequence(source, character, "Idle Blinking", 18) if (source / "Idle Blinking").is_dir() else poses["idle"]
            write_preview_frames(character, skin, "Idle Blinking", blinking)
            write_atlas(skin, poses)
            print(skin)


if __name__ == "__main__":
    main()
