"""Regenerate queued Solevista front views in Gemini and stage them for review.

Run: py scripts/regenerate_front_logos_gemini.py --dry-run
     py scripts/regenerate_front_logos_gemini.py --limit 1
     py scripts/regenerate_front_logos_gemini.py

The ten originals are in the Solevista logo repair queue under D:/footwear photos.
This script never replaces an original or writes into solevista_cleaned.
"""

from __future__ import annotations

import argparse
import csv
import json
import sys
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

import gemini_batch as gemini


ROOT = Path(r"D:\footwear photos")
QUEUE = ROOT / "solevista_logo_repair_queue"
CLEANED = ROOT / "solevista_cleaned"
ARCHIVE = ROOT / "solevista"
STATE = ".logo_regeneration.json"

PRODUCTS = {
    38: "a pair of white leather slip-on shoes",
    39: "a pair of black leather slip-on shoes",
    42: "a pair of black leather lace-up dress shoes",
    43: "a pair of dark brown leather lace-up dress shoes",
    44: "a pair of tan leather slip-on dress shoes",
    46: "a pair of tan leather horsebit loafers",
    47: "a pair of black leather slip-on dress shoes",
    48: "a pair of black leather horsebit loafers",
    54: "a pair of black leather loafers",
    70: "a pair of tan brown leather sandals",
}


def rows() -> list[dict[str, str]]:
    with (QUEUE / "queue.csv").open(newline="", encoding="utf-8-sig") as stream:
        items = list(csv.DictReader(stream))
    if len(items) != len(PRODUCTS):
        raise RuntimeError("The logo repair queue has an unexpected number of files")
    for item in items:
        number = int(item["image_folder"].removeprefix("image"))
        if number not in PRODUCTS:
            raise RuntimeError(f"Unexpected product: {number}")
        queued = (QUEUE / item["queued_relative_path"]).resolve()
        destination = (CLEANED / item["original_relative_path"]).resolve()
        if QUEUE.resolve() not in queued.parents or CLEANED.resolve() not in destination.parents:
            raise RuntimeError("A queue path is outside the expected folder")
        if not gemini.valid_png(queued):
            raise RuntimeError(f"Missing or invalid queued photo: {queued}")
        item["queued"] = str(queued)
        item["destination"] = str(destination)
        item["number"] = str(number)
    return items


def raw_photo(number: int) -> Path:
    files = list((ARCHIVE / f"image{number}" / "raw").iterdir())
    if len(files) != 1 or not files[0].is_file():
        raise RuntimeError(f"Expected one original raw product photo for image{number}")
    return files[0]


def prompt(number: int) -> str:
    return (
        f"Regenerate exactly ONE catalog photograph: image{number}, '4. Straight Front View (0°)'. "
        f"The product is {PRODUCTS[number]}. The FIRST attached image is the EXISTING front-view photo: "
        "match its shoe design, silhouette, material, colour, straps or laces, hardware, pose, pair spacing, "
        "camera angle, crop, scale, lighting, shadows, and background as closely as possible. "
        "The SECOND attached image is the raw source product photo: use it to verify the physical shoe details, "
        "but keep the FIRST image's straight-front composition. "
        "The THIRD image is the official SOLEVISTA logo artwork. This is the only allowed brand mark. "
        "Copy its EXACT angular interlocked monogram, uppercase SOLEVISTA wordmark, and the tagline "
        "'where style meets sole'. The FOURTH image shows the approved small gold-foil footbed stamp size and "
        "placement; copy only the stamp appearance, never its sandal design. "
        "On each heel insole where branding is visible, replace the current incorrect branding with the "
        "official logo. Use accurate spelling and letter shapes, no cursive SV, no extra glyphs, no mirrored "
        "or reversed lettering, and no invented symbols. Keep the stamp small, aligned with each footbed's "
        "perspective, and naturally integrated into the leather. Do not add branding where the footbed is "
        "hidden by the shoe. Preserve the original pale stone platform and warm beige wall, or the FIRST "
        "image's existing background if different; do not switch to white studio, gray, or a new scene. "
        "Do not add a watermark or sparkle. Return exactly one separate image, landscape aspect ratio "
        "matching the FIRST image, under the heading '1. Corrected Straight Front View'."
    )


def state_path(number: int) -> Path:
    return QUEUE / f"image{number}" / STATE


def save_state(number: int, data: dict) -> None:
    target = state_path(number)
    temporary = target.with_suffix(".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(target)


def load_state(number: int) -> dict:
    path = state_path(number)
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else {}


def matching_turn(driver, number: int, attachment_count: int) -> str | None:
    needle = f"Regenerate exactly ONE catalog photograph: image{number},"
    for turn_id in reversed(gemini.conversation_ids(driver)):
        if gemini.uploaded_count(driver, turn_id) != attachment_count:
            continue
        turn = driver.find_element(By.ID, turn_id)
        queries = turn.find_elements(By.CSS_SELECTOR, "user-query")
        if any(needle in query.text for query in queries):
            return turn_id
    return None


def find_existing_turn(driver, number: int, attachment_count: int) -> str | None:
    for handle in driver.window_handles:
        driver.switch_to.window(handle)
        if not urlsplit(driver.current_url).path.startswith("/app/"):
            continue
        turn_id = matching_turn(driver, number, attachment_count)
        if turn_id:
            return turn_id
    return None


def submit(driver, attachments: tuple[Path, ...], message: str, number: int) -> str:
    count = gemini.attachment_count(driver)
    if count and not gemini.pending_files_match(driver, attachments[:count]):
        raise RuntimeError("Pending Gemini attachments do not match this product")
    for expected, file in enumerate(attachments[count:], count + 1):
        upload = WebDriverWait(driver, 30).until(
            lambda d: d.find_element(By.CSS_SELECTOR, gemini.FILE_INPUT_SELECTOR))
        upload.send_keys(str(file.resolve()))
        WebDriverWait(driver, 90).until(lambda d: gemini.attachment_count(d) == expected)
    editor = driver.find_element(By.CSS_SELECTOR, gemini.EDITOR_SELECTOR)
    if editor.text.strip() and editor.text.strip() != message:
        raise RuntimeError("Gemini has different unsent prompt text")
    if not editor.text.strip():
        editor.send_keys(message)
    button = WebDriverWait(driver, 90).until(
        lambda d: (b if (b := d.find_element(By.CSS_SELECTOR, 'button[aria-label="Send message"]')).is_enabled()
                   and b.get_attribute("aria-disabled") != "true" else False))
    button.click()
    WebDriverWait(driver, 90).until(lambda d: gemini.attachment_count(d) == 0)
    return WebDriverWait(driver, 90).until(
        lambda d: matching_turn(d, number, len(attachments)))


def process(driver, item: dict, timeout: int) -> None:
    number = int(item["number"])
    queued = Path(item["queued"])
    attachments = (queued, raw_photo(number), gemini.LOGO, gemini.STAMP_REFERENCE)
    state = load_state(number)
    if state.get("status") == "staged":
        print(f"image{number}: already staged", flush=True)
        return
    if state.get("status") in {"submitting", "sent"}:
        recovered = find_existing_turn(driver, number, len(attachments))
        if recovered:
            conversation_id = recovered
            save_state(number, {"status": "sent", "chat_url": driver.current_url,
                                "conversation_id": conversation_id, "queued": str(queued)})
        else:
            conversation_id = None
        chat_url = state.get("chat_url")
        if chat_url and not recovered:
            for handle in driver.window_handles:
                driver.switch_to.window(handle)
                if driver.current_url == chat_url:
                    break
            else:
                driver.get(chat_url)
        WebDriverWait(driver, 45).until(lambda d: bool(d.find_elements(By.CSS_SELECTOR, gemini.EDITOR_SELECTOR)))
        conversation_id = conversation_id or state.get("conversation_id")
        if not recovered and state.get("status") == "submitting" and gemini.attachment_count(driver):
            if not gemini.pending_files_match(driver, attachments):
                raise RuntimeError(f"image{number}: pending Gemini uploads do not match the queue")
            conversation_id = submit(driver, attachments, prompt(number), number)
            save_state(number, {"status": "sent", "chat_url": driver.current_url,
                                "conversation_id": conversation_id, "queued": str(queued)})
        elif not conversation_id or not driver.find_elements(By.ID, conversation_id):
            conversation_id = WebDriverWait(driver, 90).until(
                lambda d: matching_turn(d, number, len(attachments)))
    else:
        driver.get(gemini.NEW_CHAT_URL)
        WebDriverWait(driver, 45).until(
            lambda d: urlsplit(d.current_url).path.startswith("/app")
            and bool(d.find_elements(By.CSS_SELECTOR, gemini.EDITOR_SELECTOR)))
        save_state(number, {"status": "submitting", "chat_url": driver.current_url,
                            "queued": str(queued)})
        conversation_id = submit(driver, attachments, prompt(number), number)
        save_state(number, {"status": "sent", "chat_url": driver.current_url,
                            "conversation_id": conversation_id, "queued": str(queued)})
    images = gemini.wait_for_views(driver, conversation_id, 1, timeout)
    data = gemini.read_view_png(driver, images[0])
    stage = QUEUE / f"image{number}" / "generated"
    stage.mkdir(exist_ok=True)
    output = stage / "4. Straight Front View (0°).png"
    temporary = output.with_suffix(".part")
    temporary.write_bytes(data)
    with Image.open(temporary) as generated, Image.open(queued) as original:
        ratio_change = abs(generated.width / generated.height - original.width / original.height)
        if ratio_change > .03 or generated.width < original.width * .75:
            temporary.unlink()
            raise RuntimeError(f"image{number}: Gemini changed the framing or image size too much")
    temporary.replace(output)
    save_state(number, {"status": "staged", "chat_url": driver.current_url,
                        "conversation_id": conversation_id, "queued": str(queued),
                        "generated": str(output)})
    print(f"image{number}: staged {output}", flush=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--limit", type=int)
    parser.add_argument("--timeout-minutes", type=int, default=15)
    args = parser.parse_args()
    items = rows()
    pending = [item for item in items if load_state(int(item["number"])).get("status") != "staged"]
    if args.limit is not None:
        pending = pending[:args.limit]
    if args.dry_run:
        for item in pending:
            print(f"image{item['number']}: {item['queued']}")
        return 0
    driver = None
    with gemini.batch_lock(QUEUE):
        try:
            driver = gemini.connect_browser(gemini.PROFILE_DIR, 9222)
            for item in pending:
                process(driver, item, args.timeout_minutes)
        finally:
            gemini.close_browser(driver)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as error:
        print(f"STOPPED: {type(error).__name__}: {error}", file=sys.stderr)
        sys.exit(1)
