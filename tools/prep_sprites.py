import base64
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
SPRITE_DIR = ASSETS / "sprites"
SOURCE = ASSETS / "original_sprite_sheet.png"
BASE_WIDTH, BASE_HEIGHT = 1536, 1024

if not SOURCE.exists():
    raise FileNotFoundError(f"Sprite sheet not found: {SOURCE}")

sheet = Image.open(SOURCE).convert("RGB")
if sheet.width % BASE_WIDTH or sheet.width // BASE_WIDTH != 4 or sheet.height != BASE_HEIGHT * 4:
    raise ValueError(f"Expected a 4x sprite sheet based on {BASE_WIDTH}x{BASE_HEIGHT}")
scale = sheet.width // BASE_WIDTH


def extract(box):
    x0, y0, x1, y1 = box
    image = sheet.crop((x0 * scale, y0 * scale, x1 * scale, y1 * scale)).convert("RGBA")
    pixels = np.array(image)
    red, green, blue = pixels[:, :, 0], pixels[:, :, 1], pixels[:, :, 2]
    chroma = (green > 80) & (green > red + 40) & (green > blue + 25)
    pixels[chroma, 3] = 0
    image = Image.fromarray(pixels)
    bounds = image.getchannel("A").getbbox()
    if bounds is None:
        raise ValueError(f"No character pixels found in sprite region {box}")
    image = image.crop(bounds)
    if scale > 1:
        size = (
            max(1, (image.width + scale // 2) // scale),
            max(1, (image.height + scale // 2) // scale),
        )
        image = image.resize(size, Image.Resampling.NEAREST)
    pixels = np.array(image)
    alpha = pixels[:, :, 3] == 0
    near_transparent = np.zeros_like(alpha)
    near_transparent[1:, :] |= alpha[:-1, :]
    near_transparent[:-1, :] |= alpha[1:, :]
    near_transparent[:, 1:] |= alpha[:, :-1]
    near_transparent[:, :-1] |= alpha[:, 1:]
    red, green, blue = pixels[:, :, 0], pixels[:, :, 1], pixels[:, :, 2]
    spill = near_transparent & (green > red + 20) & (green > blue + 10)
    pixels[spill, 3] = 0
    return Image.fromarray(pixels)


def data_url(image, name):
    SPRITE_DIR.mkdir(parents=True, exist_ok=True)
    path = SPRITE_DIR / name
    image.save(path, format="PNG")
    output = io.BytesIO()
    image.save(output, format="PNG")
    return "data:image/png;base64," + base64.b64encode(output.getvalue()).decode("ascii")


columns = [(20, 205), (215, 398), (400, 592), (598, 775)]
directions = ["left", "front", "right", "back"]
rows = {
    "m": [(62, 262), (262, 396), (396, 512)],
    "f": [(585, 783), (783, 915), (915, 1024)],
}
sprites = {"m": {}, "f": {}, "emo": {"m": [], "f": []}}

for gender, gender_rows in rows.items():
    for direction, (x0, x1) in enumerate(columns):
        middle = (x0 + x1) // 2
        idle = extract((x0, gender_rows[0][0], x1, gender_rows[0][1]))
        entry = {
            "idle": data_url(idle, f"{gender}_{directions[direction]}_idle.png"),
            "walk": [],
            "run": [],
        }
        for animation, row in (("walk", gender_rows[1]), ("run", gender_rows[2])):
            for frame, bounds in enumerate(((x0, middle), (middle, x1))):
                image = extract((bounds[0], row[0], bounds[1], row[1]))
                entry[animation].append(
                    data_url(image, f"{gender}_{directions[direction]}_{animation}{frame}.png")
                )
        sprites[gender][str(direction)] = entry

emotion_columns = [(800, 945), (950, 1095), (1100, 1245), (1250, 1395), (1395, 1536)]
for gender, (y0, y1) in (("m", (75, 330)), ("f", (595, 850))):
    for index, (x0, x1) in enumerate(emotion_columns):
        image = extract((x0, y0, x1, y1))
        sprites["emo"][gender].append(data_url(image, f"{gender}_emotion{index}.png"))

(ASSETS / "legacy_sprites.json").write_text(json.dumps(sprites, separators=(",", ":")), encoding="utf-8")
print("Prepared 50 legacy character sprites from", SOURCE)
