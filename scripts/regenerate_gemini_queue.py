"""Regenerate queued Solevista views and restore them to their original paths.

Preview: py scripts/regenerate_gemini_queue.py --dry-run
Trial:   py scripts/regenerate_gemini_queue.py --limit 1
Run:     py scripts/regenerate_gemini_queue.py

Uses the Gemini Chrome profile and chat configured by gemini_batch.py. Each
product is submitted with its archived raw photo and the official logo in
Design/Solevista_logo.jpeg. If Design/solevista_stamp_reference.png exists,
it is attached as a third image to show the desired gold footbed stamp.
Gemini makes ten numbered views; only views listed in regeneration_queue.csv
are saved to D:\\footwear photos\\solevista. After a product is complete, its
old queued PNGs move to that product's replaced folder for review or rollback.
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import sys
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlsplit

from selenium.common.exceptions import WebDriverException
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait

import gemini_batch as gemini


ROOT = Path(r"D:\footwear photos")
QUEUE = ROOT / "regenerate"
ARCHIVE = ROOT / "solevista"
LOGO = Path(__file__).resolve().parent.parent / "Design" / "Solevista_logo.jpeg"
STAMP_REFERENCE = Path(__file__).resolve().parent.parent / "Design" / "solevista_stamp_reference.png"
STATE_NAME = ".regeneration.json"


@dataclass(frozen=True)
class QueuedView:
    folder: str
    number: int
    queued: Path
    destination: Path


def within(path: Path, root: Path) -> bool:
    return path == root or root in path.parents


def load_queue(queue: Path, archive: Path) -> dict[str, list[QueuedView]]:
    manifest = queue / "regeneration_queue.csv"
    if not manifest.is_file():
        raise RuntimeError(f"Regeneration queue is missing: {manifest}")
    groups: dict[str, list[QueuedView]] = defaultdict(list)
    with manifest.open(newline="", encoding="utf-8-sig") as stream:
        rows = csv.DictReader(stream)
        for row in rows:
            folder = row["image_folder"]
            if not folder.startswith("image") or not folder[5:].isdigit():
                raise RuntimeError(f"Invalid image folder in queue: {folder!r}")
            number = int(row["view"])
            if number not in range(1, 11):
                raise RuntimeError(f"Invalid view number for {folder}: {number}")
            queued = (queue / row["queued_relative_path"]).resolve()
            destination = (archive / row["original_relative_path"]).resolve()
            if not within(queued, queue) or not within(destination, archive):
                raise RuntimeError("Queue path escapes its designated folder")
            if destination.parent != archive / folder / "final":
                raise RuntimeError(f"Unexpected destination: {destination}")
            if queued.parent != queue / folder / "final":
                raise RuntimeError(f"Unexpected queue path: {queued}")
            if not destination.name.startswith(f"{number}. ") or destination.suffix.lower() != ".png":
                raise RuntimeError(f"View and filename do not agree: {destination}")
            if not queued.is_file() and not destination.is_file():
                raise RuntimeError(f"Queued and restored view are both missing: {queued}")
            groups[folder].append(QueuedView(folder, number, queued, destination))
    for folder, views in groups.items():
        if len({view.number for view in views}) != len(views):
            raise RuntimeError(f"Duplicate view number in queue for {folder}")
    return dict(sorted(groups.items(), key=lambda item: int(item[0][5:])))


def source_and_headings(archive: Path, folder: str) -> tuple[Path, list[str]]:
    job_file = archive / folder / ".job.json"
    if not job_file.is_file():
        raise RuntimeError(f"Archived source manifest is missing: {job_file}")
    job = json.loads(job_file.read_text(encoding="utf-8"))
    source_name = job.get("source_name")
    names = job.get("view_names")
    if not isinstance(source_name, str) or Path(source_name).name != source_name:
        raise RuntimeError(f"Invalid source name in {job_file}")
    if not isinstance(names, list) or len(names) != 10 or not all(isinstance(n, str) for n in names):
        raise RuntimeError(f"Expected ten original view names in {job_file}")
    source = archive / folder / "raw" / source_name
    if not source.is_file():
        raise RuntimeError(f"Archived raw photo is missing: {source}")
    return source, names


def state_file(queue: Path, folder: str) -> Path:
    return queue / folder / STATE_NAME


def read_state(queue: Path, folder: str) -> dict:
    file = state_file(queue, folder)
    return json.loads(file.read_text(encoding="utf-8")) if file.is_file() else {}


def write_state(queue: Path, folder: str, state: dict) -> None:
    file = state_file(queue, folder)
    file.parent.mkdir(parents=True, exist_ok=True)
    temporary = file.with_name(f"{file.name}.{os.getpid()}.tmp")
    temporary.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")
    temporary.replace(file)


def archive_completed_views(queue: Path, archive: Path,
                            groups: dict[str, list[QueuedView]]) -> int:
    """Drain completed queue files while retaining the pre-regeneration images."""
    moved = 0
    for folder, views in groups.items():
        if read_state(queue, folder).get("status") != "done":
            continue
        for view in views:
            if not view.queued.is_file():
                continue
            if not view.destination.is_file() or not gemini.valid_png(view.destination):
                raise RuntimeError(f"Completed replacement is missing or invalid: {view.destination}")
            previous = archive / folder / "replaced" / view.queued.name
            if previous.exists():
                raise RuntimeError(f"Previous image already exists; cannot archive queued file: {previous}")
            previous.parent.mkdir(parents=True, exist_ok=True)
            view.queued.replace(previous)
            moved += 1
            print(f"  Archived old view {view.queued} -> {previous}", flush=True)
    return moved


def prompt_for(folder: str, headings: list[str], has_stamp_reference: bool) -> str:
    return gemini.product_prompt(folder, headings, has_stamp_reference, regenerate=True)


def uploaded_files_match(driver, conversation_id: str, attachments: tuple[Path, ...]) -> bool:
    return gemini.uploaded_files_match(driver, conversation_id, attachments)


def find_matching_turn(driver, attachments: tuple[Path, ...]) -> str | None:
    for conversation_id in reversed(gemini.conversation_ids(driver)):
        if gemini.uploaded_count(driver, conversation_id) != len(attachments):
            continue
        if uploaded_files_match(driver, conversation_id, attachments):
            return conversation_id
    return None


def turn_is_for_folder(driver, conversation_id: str, folder: str) -> bool:
    turn = driver.find_element(By.ID, conversation_id)
    queries = turn.find_elements(By.CSS_SELECTOR, "user-query")
    return any(f"Regenerate the complete ten-view product photography set for {folder}."
               in query.text for query in queries)


def attach_and_send(driver, attachments: tuple[Path, ...], prompt: str, previous_id: str) -> str:
    if gemini.attachment_count(driver):
        raise RuntimeError("Gemini has an unsent attachment. Clear it before running this script.")
    stage = "finding Gemini's upload control"
    try:
        return _attach_and_send(driver, attachments, prompt, previous_id, stage)
    except WebDriverException as error:
        raise RuntimeError(
            f"Gemini stopped while {getattr(error, 'stage', stage)} "
            f"({type(error).__name__}). Rerun the same command to resume."
        ) from error


def _attach_and_send(driver, attachments: tuple[Path, ...], prompt: str,
                     previous_id: str, stage: str) -> str:
    for expected, file in enumerate(attachments, 1):
        stage = f"uploading reference {expected}/{len(attachments)}"
        try:
            file_input = WebDriverWait(driver, 30).until(
                lambda d: d.find_element(By.CSS_SELECTOR, gemini.FILE_INPUT_SELECTOR))
            file_input.send_keys(str(file.resolve()))
            WebDriverWait(driver, 90, poll_frequency=0.5).until(
                lambda d: gemini.attachment_count(d) == expected)
        except WebDriverException as error:
            error.stage = stage
            raise
    stage = "waiting for Gemini to finish attaching the references"
    try:
        return _send_attached(driver, attachments, prompt, previous_id)
    except WebDriverException as error:
        error.stage = stage
        raise


def _send_attached(driver, attachments: tuple[Path, ...], prompt: str,
                   previous_id: str) -> str:
    WebDriverWait(driver, 90, poll_frequency=0.5).until(
        lambda d: gemini.attachment_count(d) == len(attachments)
        and not d.find_elements(By.CSS_SELECTOR, 'gem-media-attachment .gem-attachment-content.loading')
        and d.find_element(By.CSS_SELECTOR, 'button[aria-label="Send message"]').is_enabled()
    )
    editor = driver.find_element(By.CSS_SELECTOR, gemini.EDITOR_SELECTOR)
    if editor.text.strip():
        raise RuntimeError("Gemini's message box has unsent text. Clear it before running this script.")
    editor.send_keys(prompt)
    WebDriverWait(driver, 30, poll_frequency=0.5).until(
        lambda d: (button := d.find_element(By.CSS_SELECTOR, 'button[aria-label="Send message"]'))
        .get_attribute("aria-disabled") != "true" and button.is_enabled()
    )
    editor.send_keys(Keys.ENTER)
    WebDriverWait(driver, 45, poll_frequency=0.5).until(
        lambda d: gemini.attachment_count(d) == 0
    )
    conversation_id = WebDriverWait(driver, 60, poll_frequency=0.5).until(
        lambda d: gemini.find_new_conversation(d, previous_id)
    )
    WebDriverWait(driver, 45).until(
        lambda d: gemini.uploaded_count(d, conversation_id) == len(attachments))
    if not uploaded_files_match(driver, conversation_id, attachments):
        raise RuntimeError("Gemini's submitted attachments do not match the reference images")
    return conversation_id


def process_group(driver, queue: Path, archive: Path, folder: str,
                  pending: list[QueuedView], logo: Path, stamp_reference: Path | None,
                  timeout_minutes: int,
                  retry_failed: bool, retry_rate_limited: bool) -> None:
    source, headings = source_and_headings(archive, folder)
    attachments = (source, logo, stamp_reference) if stamp_reference else (source, logo)
    state = read_state(queue, folder)
    for view in pending:
        if view.destination.name != headings[view.number - 1]:
            raise RuntimeError(f"Queue filename differs from the archived view: {view.destination}")
    if state.get("status") == "done":
        # A completed view was queued again after review. Generate a fresh set.
        state = {}
    if state.get("status") == "rate_limited" and not retry_rate_limited:
        raise RuntimeError(f"Gemini limit stopped {folder}; rerun with --retry-rate-limited after it resets")
    if state.get("status") == "failed" and not retry_failed:
        raise RuntimeError(f"Gemini did not finish {folder}; inspect the chat, then use --retry-failed")
    if state.get("status") in {"rate_limited", "failed"}:
        state = {}
    if urlsplit(driver.current_url).path != gemini.CHAT_PATH:
        raise RuntimeError("Browser left the configured Gemini chat")

    conversation_id = state.get("conversation_id")
    if conversation_id and not driver.find_elements(By.ID, conversation_id):
        conversation_id = find_matching_turn(driver, attachments)
        if not conversation_id:
            raise RuntimeError(f"Previous Gemini turn for {folder} is not visible; no new upload made")
    if not conversation_id and state.get("previous_conversation_id"):
        previous_id = state["previous_conversation_id"]
        ids = gemini.conversation_ids(driver)
        newer_ids = ids[ids.index(previous_id) + 1:] if previous_id in ids else ids
        for newer_id in reversed(newer_ids):
            if turn_is_for_folder(driver, newer_id, folder):
                if not uploaded_files_match(driver, newer_id, attachments):
                    raise RuntimeError(f"Gemini turn for {folder} has unexpected attachments")
                conversation_id = newer_id
                break
    if not conversation_id:
        previous_id = WebDriverWait(driver, 45).until(
            lambda d: gemini.conversation_ids(d)[-1] if gemini.conversation_ids(d) else None
        )
        state = {"status": "submitting", "previous_conversation_id": previous_id}
        write_state(queue, folder, state)
        conversation_id = attach_and_send(
            driver, attachments, prompt_for(folder, headings, bool(stamp_reference)), previous_id)
    state.update({"status": "sent", "conversation_id": conversation_id})
    write_state(queue, folder, state)

    try:
        images = gemini.wait_for_views(driver, conversation_id, 10, timeout_minutes)
        gemini.view_names(driver, images)  # Check that the response has views 1 through 10.
    except gemini.GeminiLimitError:
        state["status"] = "rate_limited"
        write_state(queue, folder, state)
        raise
    except (gemini.GeminiGenerationError, gemini.GeminiStoppedError, TimeoutError) as error:
        state.update({"status": "failed", "last_error": str(error)})
        write_state(queue, folder, state)
        raise
    except RuntimeError as error:
        state.update({"status": "failed", "last_error": str(error)})
        write_state(queue, folder, state)
        raise

    # Read all requested PNGs before replacing any destination; a partial
    # download can be resumed from this chat turn without another upload.
    replacements = {view.number: gemini.read_view_png(driver, images[view.number - 1])
                    for view in pending}
    for view in pending:
        view.destination.parent.mkdir(parents=True, exist_ok=True)
        temporary = view.destination.with_name(view.destination.name + ".part")
        temporary.write_bytes(replacements[view.number])
        if not gemini.valid_png(temporary):
            temporary.unlink(missing_ok=True)
            raise RuntimeError(f"Generated image failed validation: {view.destination}")
        temporary.replace(view.destination)
        print(f"  Restored {view.destination}", flush=True)
    state["status"] = "done"
    write_state(queue, folder, state)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="Show the queue without opening Gemini")
    parser.add_argument("--archive-completed", action="store_true",
                        help="Move old queued PNGs for completed products without opening Gemini")
    parser.add_argument("--limit", type=int, help="Regenerate at most this many product folders")
    parser.add_argument("--timeout-minutes", type=int, default=30)
    parser.add_argument("--retry-failed", action="store_true")
    parser.add_argument("--retry-rate-limited", action="store_true")
    parser.add_argument("--queue", type=Path, default=QUEUE)
    parser.add_argument("--archive", type=Path, default=ARCHIVE)
    parser.add_argument("--logo", type=Path, default=LOGO)
    parser.add_argument("--stamp-reference", type=Path, default=STAMP_REFERENCE,
                        help="Close-up example of the gold footbed stamp")
    parser.add_argument("--profile", type=Path, default=gemini.PROFILE_DIR)
    parser.add_argument("--port", type=int, default=9223)
    args = parser.parse_args()
    if args.limit is not None and args.limit < 1:
        parser.error("--limit must be at least one product folder")
    if args.timeout_minutes < 1:
        parser.error("--timeout-minutes must be positive")
    queue, archive, logo = args.queue.resolve(), args.archive.resolve(), args.logo.resolve()
    stamp_reference = args.stamp_reference.resolve() if args.stamp_reference.is_file() else None
    if not logo.is_file():
        parser.error(f"Logo reference is missing: {logo}")
    if not stamp_reference and not args.dry_run:
        parser.error(f"Save the approved stamp example here before generating: {args.stamp_reference}")
    print(f"Stamp reference: {stamp_reference if stamp_reference else 'not saved yet'}")
    groups = load_queue(queue, archive)
    pending = {folder: [view for view in views if not view.destination.is_file()]
               for folder, views in groups.items()}
    pending = {folder: views for folder, views in pending.items() if views}
    count = sum(len(views) for views in pending.values())
    print(f"{count} queued views across {len(pending)} product folders.")
    for folder, views in pending.items():
        print(f"  {folder}: {', '.join(str(view.number) for view in views)}")
    if args.dry_run:
        return 0
    if args.archive_completed:
        archive_completed_views(queue, archive, groups)
        return 0
    selected = list(pending.items())[:args.limit]
    driver = None
    with gemini.batch_lock(archive):
        archive_completed_views(queue, archive, groups)
        try:
            for position, (folder, views) in enumerate(selected, 1):
                print(f"[{position}/{len(selected)}] Regenerating {folder}", flush=True)
                try:
                    if driver is None:
                        driver = gemini.connect_browser(args.profile, args.port)
                    process_group(driver, queue, archive, folder, views, logo, stamp_reference,
                                  args.timeout_minutes, args.retry_failed, args.retry_rate_limited)
                    archive_completed_views(queue, archive, {folder: groups[folder]})
                except WebDriverException as error:
                    raise RuntimeError(
                        f"Gemini browser error for {folder}: {type(error).__name__}: "
                        f"{getattr(error, 'msg', str(error)) or 'no details from Selenium'}"
                    ) from error
        finally:
            gemini.close_browser(driver)
    if not pending:
        print("No views need regeneration.")
    else:
        print("Regeneration complete. Run the watermark cleaner after reviewing the replacements.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"ERROR: {error}", file=sys.stderr, flush=True)
        raise SystemExit(1)
