"""Test a local clean-footbed patch and exact monogram on image43."""

from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from repair_front_monograms import STAMP


ROOT = Path(r"D:\footwear photos\solevista_cleaned\image43\final")
SOURCE = next(ROOT.glob("4. Straight Front View*.png"))
CLEAN = Path(r"C:\Users\mehro\.codex\generated_images\01a2c28e-ed3b-7f11-b8f7-c59a5a00f107\exec-08624b87-0e72-4883-a0bb-8de452cdd579.png")
OUT = Path(__file__).resolve().parent.parent / "output" / "front_logo_audit" / "image43_clean_heel_pilot.png"

photo = np.asarray(Image.open(SOURCE).convert("RGB")).copy()
clean = np.asarray(Image.open(CLEAN).convert("RGB").resize((150, 195), Image.Resampling.LANCZOS))

for shift, stamp_x in [(0, 430), (257, 687)]:
    x0, x1 = 416 + shift, 488 + shift
    y0, y1 = 154, 216
    patch = clean[y0 - 125:y1 - 125, x0 - 365 - shift:x1 - 365 - shift].astype(np.float32)
    original = photo[y0:y1, x0:x1].astype(np.float32)
    # Match the local leather tone before feathering the clean texture in.
    patch += np.mean(original, axis=(0, 1)) - np.mean(patch, axis=(0, 1))
    yy, xx = np.mgrid[0:y1 - y0, 0:x1 - x0]
    edge = np.minimum.reduce((xx, yy, x1 - x0 - 1 - xx, y1 - y0 - 1 - yy)).astype(np.float32)
    blend = np.clip(edge / 7, 0, 1)[..., None]
    photo[y0:y1, x0:x1] = np.uint8(np.clip(original * (1 - blend) + patch * blend, 0, 255))
    stamp_y, width, height = 168, 39, 42
    alpha = cv2.resize(STAMP, (width, height), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    current = photo[stamp_y:stamp_y + height, stamp_x:stamp_x + width].astype(np.float32)
    gold = np.array([224, 180, 99], np.float32)
    photo[stamp_y:stamp_y + height, stamp_x:stamp_x + width] = np.uint8(np.clip(
        current * (1 - alpha[..., None]) + gold * alpha[..., None], 0, 255))

Image.fromarray(photo).save(OUT)
print(OUT)
