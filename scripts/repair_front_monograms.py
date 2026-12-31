"""Stage exact Solevista monogram replacements on front product views.

Only the incorrect monogram is touched. Original product files stay intact.
"""

from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from brand_stamp_pilot import exact_logo_alpha


ROOT = Path(r"D:\footwear photos\solevista_cleaned")
STAGE = Path(__file__).resolve().parent.parent / "output" / "front_logo_audit" / "monogram_staged"
STAGE.mkdir(parents=True, exist_ok=True)


def monogram() -> np.ndarray:
    alpha = exact_logo_alpha()
    _, labels, stats, _ = cv2.connectedComponentsWithStats(np.uint8(alpha > 80))
    component = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
    x, y, w, h, _ = stats[component]
    cropped = alpha[y:y + h, x:x + w].copy()
    cropped[labels[y:y + h, x:x + w] != component] = 0
    return cv2.rotate(cropped, cv2.ROTATE_90_CLOCKWISE)


STAMP = monogram()


def replace(number: int, boxes: list[tuple[int, int, int, int]],
            color: tuple[int, int, int], dark: bool) -> Path:
    source = next((ROOT / f"image{number}" / "final").glob("4. Straight Front View*.png"))
    image = np.asarray(Image.open(source).convert("RGB")).copy()
    for x, y, width, height in boxes:
        x0, y0 = x - 8, y - 8
        x1, y1 = x + width + 8, y + height + 8
        region = image[y0:y1, x0:x1].copy()
        mask = np.zeros(region.shape[:2], dtype=np.uint8)
        # Erase the whole old mark within its tight bounds to avoid ghost letters.
        mask[4:height + 8, 4:width + 12] = 255
        image[y0:y1, x0:x1] = cv2.inpaint(region, mask, 2, cv2.INPAINT_TELEA)
        alpha = cv2.resize(STAMP, (width, height), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        current = image[y:y + height, x:x + width].astype(np.float32)
        ink = np.array(color, np.float32)
        image[y:y + height, x:x + width] = np.uint8(np.clip(
            current * (1 - alpha[..., None]) + ink * alpha[..., None], 0, 255))
    destination = STAGE / f"image{number}.png"
    Image.fromarray(image).save(destination)
    return destination


PLANS = {
    38: ([(408, 195, 43, 48), (697, 195, 43, 48)], (166, 122, 64), False),
    39: ([(410, 195, 42, 48), (696, 195, 42, 48)], (196, 151, 82), True),
    42: ([(428, 159, 36, 39), (685, 159, 36, 39)], (195, 149, 79), True),
    43: ([(431, 171, 36, 39), (684, 171, 36, 39)], (224, 180, 99), False),
    44: ([(439, 199, 33, 37), (681, 199, 33, 37)], (238, 200, 120), False),
    46: ([(438, 189, 35, 38), (683, 189, 35, 38)], (238, 199, 119), False),
    47: ([(428, 178, 42, 46), (692, 178, 42, 46)], (194, 149, 79), True),
    48: ([(428, 183, 42, 44), (690, 183, 42, 44)], (194, 149, 79), True),
    54: ([(427, 208, 39, 41), (692, 208, 39, 41)], (190, 146, 77), True),
}


if __name__ == "__main__":
    for number, plan in PLANS.items():
        print(replace(number, *plan))
