"""Create review sheets for Solevista straight-front product views."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(r"D:\footwear photos\solevista_cleaned")
OUT = Path(__file__).resolve().parent.parent / "output" / "front_logo_audit"
OUT.mkdir(parents=True, exist_ok=True)
files = []
for folder in sorted(ROOT.glob("image*"), key=lambda p: int(p.name[5:]) if p.name[5:].isdigit() else 999):
    if not folder.name[5:].isdigit() or int(folder.name[5:]) <= 30:
        continue
    matches = list((folder / "final").glob("4. Straight Front View (0°).png"))
    if matches:
        files.append(matches[0])
    else:
        print(f"MISSING: {folder.name}")

font = ImageFont.truetype("arial.ttf", 28)
cell_w, cell_h = 480, 390
for start in range(0, len(files), 12):
    group = files[start:start + 12]
    sheet = Image.new("RGB", (cell_w * 3, cell_h * 4), "#ffffff")
    draw = ImageDraw.Draw(sheet)
    for index, path in enumerate(group):
        image = Image.open(path).convert("RGB")
        width, height = image.size
        # Upper portion covers the footbed branding in most front views.
        crop = image.crop((int(width * .08), 0, int(width * .92), int(height * .68)))
        thumb = ImageOps.contain(crop, (cell_w - 20, cell_h - 55))
        x = (index % 3) * cell_w
        y = (index // 3) * cell_h
        sheet.paste(thumb, (x + (cell_w - thumb.width) // 2, y + 5))
        draw.text((x + 12, y + cell_h - 42), path.parent.parent.name, fill="black", font=font)
    destination = OUT / f"sheet_{start // 12 + 1}.jpg"
    sheet.save(destination, quality=88)
    print(destination)

pilots = sorted(OUT.glob("image*_exact_logo_pilot.png"), key=lambda p: int(p.name.split("_")[0][5:]))
if pilots:
    sheet = Image.new("RGB", (cell_w * 3, cell_h * 3), "white")
    draw = ImageDraw.Draw(sheet)
    for index, path in enumerate(pilots[:9]):
        image = Image.open(path).convert("RGB")
        width, height = image.size
        crop = image.crop((int(width * .2), int(height * .05), int(width * .8), int(height * .48)))
        thumb = ImageOps.contain(crop, (cell_w - 20, cell_h - 55))
        x, y = (index % 3) * cell_w, (index // 3) * cell_h
        sheet.paste(thumb, (x + (cell_w - thumb.width) // 2, y + 5))
        draw.text((x + 12, y + cell_h - 42), path.name.split("_")[0], fill="black", font=font)
    destination = OUT / "pilot_sheet.jpg"
    sheet.save(destination, quality=92)
    print(destination)
