"""Regenerate image73-78 in the configured Gemini chat, then replace bad backgrounds.

Preview the queue: py scripts/regenerate_backgrounds_gemini.py --dry-run
Trial:             py scripts/regenerate_backgrounds_gemini.py --limit 1 --stage-only
Apply staged:      py scripts/regenerate_backgrounds_gemini.py --apply-staged
Full run:          py scripts/regenerate_backgrounds_gemini.py
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import sys
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image, ImageStat
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

import gemini_batch as gemini


ARCHIVE = gemini.ARCHIVE_DIR
STATE_NAME = ".background_regeneration.json"
STAGE_DIR = "background_regenerated"
BACKUP_DIR = "background_previous"
PRODUCT_VIEWS = (1, 2, 3, 4, 5, 7, 9)


def selected_views(number: int) -> tuple[int, ...]:
    views = list(PRODUCT_VIEWS)
    if number != 75:
        views.append(6)
    if number in {74, 77}:
        views.append(8)
    return tuple(sorted(views))


def digest(path: Path) -> str:
    result = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            result.update(block)
    return result.hexdigest()


def read_state(folder: Path) -> dict:
    path = folder / STATE_NAME
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else {}


def write_state(folder: Path, state: dict) -> None:
    path = folder / STATE_NAME
    temporary = folder / f"{STATE_NAME}.{os.getpid()}.tmp"
    temporary.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")
    temporary.replace(path)


def product_files(folder: Path) -> tuple[Path, list[str]]:
    manifest = json.loads((folder / ".job.json").read_text(encoding="utf-8"))
    names = manifest.get("view_names")
    if manifest.get("status") != "done" or names != gemini.STANDARD_VIEW_NAMES:
        raise RuntimeError(f"Expected a completed standard ten-view product: {folder}")
    source = folder / "raw" / manifest["source_name"]
    if not source.is_file() or digest(source) != manifest["source_sha256"]:
        raise RuntimeError(f"Archived raw photo is missing or changed: {source}")
    for name in names:
        if not gemini.valid_png(folder / "final" / name):
            raise RuntimeError(f"Missing or invalid current view: {folder / 'final' / name}")
    return source, names


def style_reference(archive: Path) -> Path:
    reference = archive / "image1" / "final" / gemini.STANDARD_VIEW_NAMES[0]
    if not reference.is_file():
        raise RuntimeError(f"Early catalog background reference is missing: {reference}")
    return reference


def prompt(folder: Path, names: list[str]) -> str:
    base = gemini.product_prompt(folder.name, names, True, regenerate=True)
    opening = f"Regenerate the complete ten-view product photography set for {folder.name}. "
    background_reference = (
        "The FOURTH attached image is a finished early SOLEVISTA catalog photo. "
        "Use its warm beige wall, raised pale travertine platform, front stone "
        "edge and lighting as the BACKGROUND reference for views 1-5, 7 and 9. "
        "Do not copy the shoe or its design from the fourth image. For views 6 "
        "and 8 show the same pale travertine surface from above. View 10 stays "
        "an on-foot limestone courtyard photo. Match the FIRST image's shoe, "
        "not the fourth image's shoe. "
    )
    return base.replace(opening, opening + background_reference, 1)


def switch_to_chat(driver) -> None:
    for handle in driver.window_handles:
        driver.switch_to.window(handle)
        if urlsplit(driver.current_url).path == gemini.CHAT_PATH:
            break
    else:
        driver.switch_to.new_window("tab")
        driver.get(gemini.CHAT_URL)
    WebDriverWait(driver, 45).until(
        lambda d: urlsplit(d.current_url).path == gemini.CHAT_PATH
        and bool(d.find_elements(By.CSS_SELECTOR, gemini.EDITOR_SELECTOR))
        and bool(gemini.conversation_ids(d))
    )


def recover_turn(driver, state: dict, attachments: tuple[Path, ...]) -> str | None:
    conversation_id = state.get("conversation_id")
    if conversation_id and driver.find_elements(By.ID, conversation_id):
        return conversation_id
    if state.get("status") not in {"submitting", "sent", "staging"}:
        return None
    previous_id = state.get("previous_conversation_id")
    ids = gemini.conversation_ids(driver)
    newer = ids[ids.index(previous_id) + 1:] if previous_id in ids else ids
    for turn_id in reversed(newer):
        if gemini.uploaded_count(driver, turn_id) == len(attachments):
            if gemini.uploaded_files_match(driver, turn_id, attachments):
                return turn_id
    if conversation_id:
        raise RuntimeError("Submitted Gemini turn is not visible; no new upload made")
    return None


def validate_backgrounds(stage: Path, names: list[str]) -> None:
    # The established wall and travertine are warm beige; white/gray outputs
    # have nearly equal RGB channels in the unobstructed top-left corner.
    for view in (1, 2, 3, 4, 5, 6, 7, 9):
        with Image.open(stage / names[view - 1]) as image:
            rgb = image.convert("RGB")
            tile = rgb.crop((0, 0, min(100, rgb.width // 8), min(100, rgb.height // 8)))
            red, _, blue = ImageStat.Stat(tile).mean
        if red - blue < 14:
            raise RuntimeError(f"View {view} still has a cool or plain background")


def stage_product(driver, folder: Path, source: Path, names: list[str],
                  attachments: tuple[Path, ...], timeout_minutes: int) -> None:
    state = read_state(folder)
    if state.get("status") in {"staged", "done"}:
        return
    if state.get("status") in {"failed", "rate_limited"}:
        raise RuntimeError(f"Previous attempt is {state['status']}: {state.get('last_error', '')}")
    switch_to_chat(driver)
    conversation_id = recover_turn(driver, state, attachments)
    if not conversation_id:
        resume_pending = state.get("status") == "submitting"
        ids = gemini.conversation_ids(driver)
        previous_id = ids[-1] if ids else None
        if state.get("status") == "submitting" and previous_id != state.get("previous_conversation_id"):
            state["previous_conversation_id"] = previous_id
            write_state(folder, state)
        state = {"status": "submitting", "chat_url": gemini.CHAT_URL,
                 "previous_conversation_id": previous_id,
                 "source_sha256": digest(source)}
        write_state(folder, state)
        conversation_id = gemini.attach_and_send(
            driver, attachments, prompt(folder, names), previous_id,
            allow_existing=resume_pending,
        )
    state.update({"status": "sent", "conversation_id": conversation_id})
    write_state(folder, state)
    if not gemini.uploaded_files_match(driver, conversation_id, attachments):
        raise RuntimeError("Gemini turn does not contain the expected four reference images")
    try:
        images = gemini.wait_for_views(driver, conversation_id, 10, timeout_minutes)
        actual_names = gemini.view_names(driver, images)
        if actual_names != names:
            raise gemini.GeminiGenerationError(f"Unexpected view headings: {actual_names}")
        stage = folder / STAGE_DIR
        stage.mkdir(exist_ok=True)
        state["status"] = "staging"
        write_state(folder, state)
        # Read the full set before writing, so failures never replace current views.
        data = [gemini.read_view_png(driver, image) for image in images]
        for name, contents in zip(names, data, strict=True):
            temporary = stage / (name + ".part")
            temporary.write_bytes(contents)
            if not gemini.valid_png(temporary):
                raise RuntimeError(f"Invalid generated PNG: {name}")
            temporary.replace(stage / name)
        validate_backgrounds(stage, names)
    except gemini.GeminiLimitError as error:
        state.update({"status": "rate_limited", "last_error": str(error)})
        write_state(folder, state)
        raise
    except (gemini.GeminiGenerationError, gemini.GeminiStoppedError,
            RuntimeError, TimeoutError) as error:
        state.update({"status": "failed", "last_error": str(error)})
        write_state(folder, state)
        raise
    state["status"] = "staged"
    state["stage_sha256"] = {name: digest(stage / name) for name in names}
    write_state(folder, state)
    print(f"  Staged ten views for {folder.name}", flush=True)


def replace_product(folder: Path, names: list[str], number: int) -> None:
    state = read_state(folder)
    if state.get("status") == "done":
        return
    if state.get("status") not in {"staged", "replacing"}:
        raise RuntimeError(f"No validated staged set for {folder.name}")
    resuming_replacement = state["status"] == "replacing"
    stage = folder / STAGE_DIR
    selected = selected_views(number)
    for view in selected:
        name = names[view - 1]
        replacement = stage / name
        current = folder / "final" / name
        if not gemini.valid_png(replacement) or digest(replacement) != state["stage_sha256"][name]:
            raise RuntimeError(f"Staged view changed: {replacement}")
        if not gemini.valid_png(current):
            raise RuntimeError(f"Current view is invalid: {current}")
    backup_dir = folder / BACKUP_DIR
    if not resuming_replacement and backup_dir.exists():
        raise RuntimeError(f"Existing backup folder needs review: {backup_dir}")
    state["status"] = "replacing"
    write_state(folder, state)
    backup_dir.mkdir(exist_ok=True)
    for view in selected:
        name = names[view - 1]
        replacement = stage / name
        current = folder / "final" / name
        backup = backup_dir / name
        if not backup.exists():
            shutil.copy2(current, backup)
        if digest(current) == state["stage_sha256"][name]:
            continue
        temporary = current.with_name(current.name + ".background-part")
        shutil.copy2(replacement, temporary)
        temporary.replace(current)
        print(f"  Replaced {folder.name} view {view}", flush=True)
    state["status"] = "done"
    write_state(folder, state)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--stage-only", action="store_true")
    parser.add_argument("--apply-staged", action="store_true")
    parser.add_argument("--limit", type=int)
    parser.add_argument("--timeout-minutes", type=int, default=30)
    parser.add_argument("--retry-failed", action="store_true")
    parser.add_argument("--retry-rate-limited", action="store_true")
    parser.add_argument("--archive", type=Path, default=ARCHIVE)
    parser.add_argument("--profile", type=Path, default=gemini.PROFILE_DIR)
    parser.add_argument("--port", type=int, default=9223)
    args = parser.parse_args()
    if args.limit is not None and args.limit < 1:
        parser.error("--limit must be positive")
    if args.timeout_minutes < 1:
        parser.error("--timeout-minutes must be positive")
    if args.stage_only and args.apply_staged:
        parser.error("Choose --stage-only or --apply-staged")
    archive = args.archive.resolve()
    reference = style_reference(archive)
    for image in (gemini.LOGO, gemini.STAMP_REFERENCE, reference):
        if not image.is_file():
            parser.error(f"Missing reference: {image}")
    folders = [archive / f"image{number}" for number in range(73, 79)]
    if args.limit:
        folders = folders[:args.limit]
    for folder in folders:
        source, _ = product_files(folder)
        print(f"{folder.name}: {read_state(folder).get('status', 'queued')} — {source.name}; "
              f"replace views {selected_views(int(folder.name[5:]))}", flush=True)
    if args.dry_run:
        return 0
    driver = None
    with gemini.batch_lock(archive):
        try:
            for folder in folders:
                number = int(folder.name[5:])
                source, names = product_files(folder)
                state = read_state(folder)
                if state.get("status") == "done":
                    continue
                if (state.get("status") == "failed" and args.retry_failed
                        or state.get("status") == "rate_limited" and args.retry_rate_limited):
                    write_state(folder, {})
                if args.apply_staged:
                    replace_product(folder, names, number)
                    continue
                attachments = (source, gemini.LOGO, gemini.STAMP_REFERENCE, reference)
                if driver is None:
                    driver = gemini.connect_browser(args.profile, args.port)
                stage_product(driver, folder, source, names, attachments, args.timeout_minutes)
                if not args.stage_only:
                    replace_product(folder, names, number)
        finally:
            gemini.close_browser(driver)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"ERROR: {type(error).__name__}: {error}", file=sys.stderr, flush=True)
        raise SystemExit(1)
