"""Remove the visible Gemini sparkle from archived Solevista final images.

One-time setup: py -m pip install opencv-python-headless
Preview:        py scripts/clean_gemini_marks.py --dry-run
Trial:          py scripts/clean_gemini_marks.py --limit 10
Full run:       py scripts/clean_gemini_marks.py
Repair old copies: py scripts/clean_gemini_marks.py --force

The originals in D:\\footwear photos\\solevista are never changed. Cleaned copies
go to D:\\footwear photos\\solevista_cleaned with the same folder and file names.
Existing cleaned copies are skipped unless their source image was replaced after
cleaning, or --force is specified. Regenerated images saved to the original path
are cleaned on the next run.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

try:
    import cv2
    import numpy as np
except ImportError:
    raise SystemExit("OpenCV is missing. Run: py -m pip install opencv-python-headless")


DEFAULT_SOURCE = Path(r"D:\footwear photos\solevista")
DEFAULT_OUTPUT = Path(r"D:\footwear photos\solevista_cleaned")
EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
MASK_PATH = Path(__file__).with_name("gemini_sparkle_mask.png")


def clean_image(source: Path, output: Path) -> None:
    """The generated sparkle is centred 120 px from the right and 122 px up."""
    encoded = np.fromfile(str(source), dtype=np.uint8)  # Handles ° in Windows names.
    image = cv2.imdecode(encoded, cv2.IMREAD_UNCHANGED)
    if image is None:
        raise ValueError("OpenCV could not read the image")
    height, width = image.shape[:2]
    if width < 300 or height < 300:
        raise ValueError("Image is too small for the verified watermark position")

    if image.ndim != 3 or image.shape[2] not in (3, 4):
        raise ValueError("Expected a colour image")
    colour = image[:, :, :3]
    centre_x, centre_y = width - 120, height - 122
    half = 47
    if centre_x - half < 0 or centre_y - half < 0:
        raise ValueError("Image is too small for a safe repair")

    # The mask follows the actual sparkle. Repairing a large circular patch
    # can replace shoe details with nearby pavement or background texture.
    mask = cv2.imread(str(MASK_PATH), cv2.IMREAD_GRAYSCALE)
    if mask is None or mask.shape != (2 * half + 1, 2 * half + 1):
        raise ValueError(f"Missing or invalid sparkle mask: {MASK_PATH}")
    cleaned = image.copy()
    region = cleaned[centre_y - half:centre_y + half + 1,
                     centre_x - half:centre_x + half + 1, :3]
    region[:] = cv2.inpaint(region, mask, 3, cv2.INPAINT_TELEA)

    extension = source.suffix.lower()
    ok, data = cv2.imencode(extension, cleaned)
    if not ok:
        raise ValueError("OpenCV could not encode the cleaned image")
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_name(output.name + ".part")
    try:
        data.tofile(str(temporary))
        temporary.replace(output)
    finally:
        temporary.unlink(missing_ok=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--dry-run", action="store_true", help="Count files without writing")
    parser.add_argument("--force", action="store_true", help="Reclean existing output from untouched source images")
    parser.add_argument("--limit", type=int, help="Process only this many files for a trial")
    args = parser.parse_args()

    source = args.source.resolve()
    output = args.output.resolve()
    if not source.is_dir():
        parser.error(f"Source folder does not exist: {source}")
    if source == output or source in output.parents or output in source.parents:
        parser.error("Source and output must be separate folders")
    if args.limit is not None and args.limit < 1:
        parser.error("--limit must be at least 1")

    folders = sorted(
        (folder for folder in source.iterdir() if folder.is_dir() and folder.name.startswith("image")
         and folder.name[5:].isdigit()),
        key=lambda folder: int(folder.name[5:]),
    )
    files = [file for folder in folders for file in sorted((folder / "final").glob("*"))
             if file.is_file() and file.suffix.lower() in EXTENSIONS]
    pending = []
    for file in files:
        cleaned = output / file.relative_to(source)
        if args.force or not cleaned.exists() or file.stat().st_mtime_ns > cleaned.stat().st_mtime_ns:
            pending.append(file)
    print(f"Found {len(files)} final images; {len(pending)} still need cleaning.")
    if args.dry_run:
        return 0

    selected = pending[:args.limit] if args.limit else pending
    failed = 0
    for number, file in enumerate(selected, 1):
        destination = output / file.relative_to(source)
        try:
            clean_image(file, destination)
            print(f"[{number}/{len(selected)}] {file.relative_to(source)}")
        except (OSError, ValueError, cv2.error) as error:
            failed += 1
            print(f"FAILED {file}: {error}", file=sys.stderr)
    print(f"Done: {len(selected) - failed} cleaned, {failed} failed. Originals are unchanged.")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
