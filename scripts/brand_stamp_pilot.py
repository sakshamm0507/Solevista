"""Stage an exact official logo stamp over a visibly incorrect front-view mark."""

from pathlib import Path

import cv2
import numpy as np
from PIL import Image


ROOT = Path(r"D:\footwear photos\solevista_cleaned")
OUT = Path(__file__).resolve().parent.parent / "output" / "front_logo_audit"
OUT.mkdir(parents=True, exist_ok=True)


def exact_logo_alpha() -> np.ndarray:
    artwork = np.asarray(Image.open(Path(__file__).resolve().parent.parent /
                                    "Design" / "Solevista_logo.jpeg").convert("RGB"))
    crop = artwork[732:1138, 292:1618].astype(np.float32)
    # The source artwork is pink on a nearly uniform burgundy field.
    background = np.array([106, 34, 56], dtype=np.float32)
    foreground = np.array([240, 192, 218], dtype=np.float32)
    channels = (crop - background) / (foreground - background)
    alpha = np.clip(np.median(channels, axis=2), 0, 1)
    alpha[alpha < .08] = 0
    return (alpha * 255).astype(np.uint8)


def repair(number: int, placements: list[tuple[int, int, int, int]],
           gold_rgb: tuple[int, int, int] = (188, 143, 77),
           dark_footbed: bool = False) -> Path:
    source = next((ROOT / f"image{number}" / "final").glob("4. Straight Front View*.png"))
    photo = np.asarray(Image.open(source).convert("RGB")).copy()
    stamp = exact_logo_alpha()
    stamp = cv2.rotate(stamp, cv2.ROTATE_90_CLOCKWISE)
    for x, y, width, height in placements:
        # Detect only the existing gold ink inside the marked footbed area.
        x0, y0 = max(0, x - 20), max(0, y - 10)
        x1, y1 = min(photo.shape[1], x + width + 20), min(photo.shape[0], y + height + 20)
        region = photo[y0:y1, x0:x1].copy()
        if dark_footbed:
            red, green, blue = [region[:, :, index].astype(np.int16) for index in range(3)]
            ink_mask = np.uint8((red > 75) & (red - green > 6) &
                                 (green - blue > 6)) * 255
        else:
            baseline = cv2.medianBlur(region, 19)
            contrast = np.max(np.abs(region.astype(np.int16) - baseline.astype(np.int16)), axis=2)
            ink_mask = np.uint8(contrast > 18) * 255
        ink_mask = cv2.dilate(ink_mask, np.ones((3, 3), np.uint8), iterations=1)
        Image.fromarray(ink_mask).save(OUT / f"image{number}_mask_{x}.png")
        clean = cv2.inpaint(region, ink_mask, 3, cv2.INPAINT_TELEA)
        photo[y0:y1, x0:x1] = clean
        alpha = cv2.resize(stamp, (width, height), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        gold = np.array(gold_rgb, dtype=np.float32)
        current = photo[y:y + height, x:x + width].astype(np.float32)
        photo[y:y + height, x:x + width] = np.uint8(np.clip(
            current * (1 - alpha[..., None]) + gold * alpha[..., None], 0, 255))
    destination = OUT / f"image{number}_exact_logo_pilot.png"
    Image.fromarray(photo).save(destination)
    return destination


if __name__ == "__main__":
    plans = {
        38: ([(404, 192, 51, 184), (693, 192, 51, 184)], (166, 122, 64), False),
        39: ([(402, 194, 51, 180), (688, 194, 51, 180)], (196, 151, 82), True),
        42: ([(419, 155, 43, 132), (691, 155, 43, 132)], (195, 149, 79), True),
        43: ([(422, 166, 43, 141), (689, 166, 43, 141)], (224, 180, 99), False),
        44: ([(430, 194, 42, 134), (695, 194, 42, 134)], (238, 200, 120), False),
        46: ([(430, 183, 44, 136), (694, 183, 44, 136)], (238, 199, 119), False),
        47: ([(424, 174, 46, 158), (694, 174, 46, 158)], (194, 149, 79), True),
        48: ([(423, 180, 46, 143), (688, 180, 46, 143)], (194, 149, 79), True),
        54: ([(423, 202, 44, 139), (693, 202, 44, 139)], (190, 146, 77), True),
    }
    for number, (placements, color, dark) in plans.items():
        print(repair(number, placements, color, dark))
