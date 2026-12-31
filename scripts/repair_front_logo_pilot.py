"""Stage one Gemini logo repair without changing the product archive."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import gemini_batch as gemini


ROOT = Path(r"D:\footwear photos\solevista_cleaned")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("number", type=int)
    parser.add_argument("--timeout-minutes", type=int, default=15)
    args = parser.parse_args()
    folder = ROOT / f"image{args.number}"
    source = folder / "final" / "4. Straight Front View (0°).png"
    if not source.is_file():
        raise FileNotFoundError(source)
    stage = folder / "logo_repair_staged"
    stage.mkdir(exist_ok=True)
    output = stage / source.name
    state = stage / "pilot.json"
    attachments = (source, gemini.LOGO, gemini.STAMP_REFERENCE)
    prompt = (
        f"Edit the FIRST attached photograph, which is image{args.number}'s existing straight front product view. "
        "Output exactly ONE corrected image. The SECOND attachment is the official SOLEVISTA logo artwork; "
        "the THIRD shows its approved small gold foil stamp on a leather footbed. "
        "Replace only the incorrect printed branding on the two heel footbeds with the exact logo artwork: "
        "the angular interlocked monogram, uppercase SOLEVISTA, and 'where style meets sole'. "
        "Remove invented letters or symbols. Match each footbed's original perspective and small stamp size. "
        "Keep every pixel outside the printed branding as close as possible to the FIRST photo. "
        "Do not change the footwear design, materials, colour, placement, camera angle, crop, lighting, "
        "background, or shoe scale. Do not create a new product photo or add any other mark. "
        "Return the single edited image under the heading '1. Corrected Straight Front View'."
    )
    driver = None
    try:
        driver = gemini.connect_browser(gemini.PROFILE_DIR, 9222)
        ids = gemini.conversation_ids(driver)
        previous_id = ids[-1] if ids else None
        conversation_id = gemini.attach_and_send(driver, attachments, prompt, previous_id)
        state.write_text(json.dumps({"status": "submitted", "conversation_id": conversation_id,
                                     "source": str(source)}, indent=2), encoding="utf-8")
        images = gemini.wait_for_views(driver, conversation_id, 1, args.timeout_minutes)
        data = gemini.read_view_png(driver, images[0])
        output.write_bytes(data)
        state.write_text(json.dumps({"status": "staged", "conversation_id": conversation_id,
                                     "source": str(source), "output": str(output)}, indent=2), encoding="utf-8")
        print(f"STAGED: {output}", flush=True)
    finally:
        gemini.close_browser(driver)


if __name__ == "__main__":
    main()
