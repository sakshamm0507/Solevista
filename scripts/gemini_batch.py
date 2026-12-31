"""Archive root footwear photos after Gemini generates and saves every view.

One-time setup: py scripts/gemini_batch.py --setup
Batch run:      py scripts/gemini_batch.py
Preview:        py scripts/gemini_batch.py --dry-run

Requires: py -m pip install selenium pillow
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import io
import json
import msvcrt
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from urllib.parse import urlsplit
from pathlib import Path
from contextlib import contextmanager
from itertools import permutations

from PIL import Image, ImageChops, ImageOps, ImageStat
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.common.exceptions import NoSuchElementException, TimeoutException, WebDriverException
from selenium.webdriver.support.ui import WebDriverWait


CHAT_URL = "https://gemini.google.com/app/77e1a1614fd413e4"
CHAT_PATH = urlsplit(CHAT_URL).path
NEW_CHAT_URL = "https://gemini.google.com/app"
SOURCE_DIR = Path(r"D:\footwear photos")
ARCHIVE_DIR = SOURCE_DIR / "solevista"
PROFILE_DIR = Path(os.environ["LOCALAPPDATA"]) / "SolevistaGeminiAutomation" / "ChromeProfile"
DESIGN_DIR = Path(__file__).resolve().parent.parent / "Design"
LOGO = DESIGN_DIR / "Solevista_logo.jpeg"
STAMP_REFERENCE = DESIGN_DIR / "solevista_stamp_reference.png"
STANDARD_VIEW_NAMES = [
    "1. Front 45° Angle.png",
    "2. Outer Side View (90°).png",
    "3. Inner Side View (270°).png",
    "4. Straight Front View (0°).png",
    "5. Straight Rear View (180°).png",
    "6. Top-Down View.png",
    "7. Bottom Sole View.png",
    "8. Close-Up Detail Shot.png",
    "9. Aesthetic Pair Shot.png",
    "10. On-Foot Lifestyle Shot.png",
]
IMAGE_SELECTOR = 'img[alt*="AI generated"]'
ATTACHMENT_SELECTOR = "gem-media-attachment"
EDITOR_SELECTOR = '[contenteditable="true"][aria-label="Enter a prompt for Gemini"]'
FILE_INPUT_SELECTOR = (
    'input[type="file"][accept="image/*,video/*"], '
    'input[type="file"][accept="image/*"]'
)


class GeminiLimitError(RuntimeError):
    pass


class GeminiStoppedError(RuntimeError):
    pass


class GeminiGenerationError(RuntimeError):
    pass


def product_prompt(folder: str, headings: list[str], has_stamp_reference: bool,
                   regenerate: bool = False) -> str:
    # Keep this on one line: Enter in Gemini's editor submits the message.
    numbered = " | ".join(name.removesuffix(".png") for name in headings)
    action = "Regenerate" if regenerate else "Create"
    return (
        f"{action} the complete ten-view product photography set for {folder}. "
        "The FIRST attached image is the original shoe to preserve: keep its "
        "shape, straps, stitching, colour, material and sole. The SECOND attached "
        "image is the official SOLEVISTA logo artwork. "
        + ("The THIRD image shows the desired gold stamp appearance and placement; "
           "use it only as a stamp reference, never copy its sandal design. "
           if has_stamp_reference else "")
        + "On every visible insole or footbed, stamp the exact angular interlocked "
        "monogram, SOLEVISTA wordmark and 'where style meets sole' tagline from "
        "the logo artwork. Make it a small, realistic gold foil stamp near the heel, "
        "aligned with the footbed's angle and perspective, as in the close-up "
        "example. Keep the mark inside the leather footbed, clear of straps and "
        "stitching. Do not place a large centered logo on the footbed. Do not "
        "substitute a handwritten or script SV, invent letters, or use another logo. "
        "Match the established SOLEVISTA catalog backgrounds: views 1 through 5, "
        "7 and 9 place the shoe on a raised pale travertine platform with its "
        "front stone edge visible and a warm matte beige plaster wall behind it. "
        "Views 6 and 8 use a close, overhead pale travertine stone surface. "
        "View 10 is an on-foot lifestyle photo on a warm limestone courtyard. "
        "Keep soft warm lighting and realistic contact shadows. Never use a "
        "plain white or gray studio background. "
        "Create exactly one separate image for each numbered view below, in this "
        "order, with these exact headings and no extra images: "
        f"{numbered}"
    )


def chrome_executable() -> Path:
    for root in (os.environ.get("PROGRAMFILES"), os.environ.get("PROGRAMFILES(X86)")):
        if root:
            candidate = Path(root) / "Google" / "Chrome" / "Application" / "chrome.exe"
            if candidate.is_file():
                return candidate
    raise RuntimeError("Google Chrome was not found in Program Files.")


def debug_port_available(port: int) -> bool:
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/json/version", timeout=1):
            return True
    except (OSError, urllib.error.URLError):
        return False


def start_setup_browser(profile_dir: Path) -> None:
    profile_dir.mkdir(parents=True, exist_ok=True)
    subprocess.Popen(
        [
            str(chrome_executable()),
            f"--user-data-dir={profile_dir}",
            "--profile-directory=Default",
            CHAT_URL,
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    print("Sign in to Gemini in the Chrome window that just opened, then close that window.")
    print("Afterward, run: py scripts/gemini_batch.py")


def connect_browser(profile_dir: Path, port: int) -> webdriver.Chrome:
    if not (profile_dir / "Default" / "Preferences").is_file():
        raise RuntimeError("Automation profile is missing. Run --setup and sign in first.")

    if not debug_port_available(port):
        subprocess.Popen(
            [
                str(chrome_executable()),
                f"--user-data-dir={profile_dir}",
                "--profile-directory=Default",
                f"--remote-debugging-port={port}",
                "--remote-debugging-address=127.0.0.1",
                CHAT_URL,
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        for _ in range(60):
            if debug_port_available(port):
                break
            time.sleep(0.5)
        else:
            raise RuntimeError(
                "Could not attach to Chrome. Close any window using the automation "
                "profile, then run the batch again."
            )

    options = Options()
    options.debugger_address = f"127.0.0.1:{port}"
    driver = webdriver.Chrome(options=options)
    driver.set_script_timeout(60)

    for handle in driver.window_handles:
        driver.switch_to.window(handle)
        if urlsplit(driver.current_url).path == CHAT_PATH:
            break
    else:
        driver.switch_to.new_window("tab")
        driver.get(CHAT_URL)

    try:
        WebDriverWait(driver, 45).until(
            lambda d: urlsplit(d.current_url).path == CHAT_PATH
            and bool(d.find_elements(By.CSS_SELECTOR, EDITOR_SELECTOR))
        )
    except Exception as error:
        if "accounts.google.com" in driver.current_url:
            raise RuntimeError("Gemini is signed out. Run --setup, sign in, and close Chrome.") from error
        raise
    return driver


def source_images(source_dir: Path) -> list[Path]:
    if not source_dir.is_dir():
        raise RuntimeError(f"Source folder does not exist: {source_dir}")
    return sorted(
        (
            path
            for path in source_dir.iterdir()
            if path.is_file()
            and path.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}
        ),
        key=lambda path: path.name.casefold(),
    )


def valid_png(path: Path) -> bool:
    if not path.is_file():
        return False
    try:
        with Image.open(path) as image:
            if image.format != "PNG" or image.width == 0 or image.height == 0:
                return False
            image.verify()
        return True
    except (OSError, ValueError):
        return False


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def manifest_path(folder: Path) -> Path:
    return folder / ".job.json"


def write_manifest(folder: Path, job: dict) -> None:
    target = manifest_path(folder)
    temporary = folder / f".job.json.{os.getpid()}.tmp"
    temporary.write_text(json.dumps(job, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(target)


def numbered_folders(archive_dir: Path) -> list[tuple[int, Path]]:
    if not archive_dir.is_dir():
        return []
    folders = []
    for path in archive_dir.iterdir():
        match = re.fullmatch(r"image([1-9]\d*)", path.name)
        if path.is_dir() and match:
            folders.append((int(match.group(1)), path))
    return sorted(folders)


def find_or_create_job(archive_dir: Path, source: Path, expected_views: int) -> tuple[Path, dict]:
    source_hash = sha256_file(source)
    folders = numbered_folders(archive_dir)
    matches = []
    for _, folder in folders:
        path = manifest_path(folder)
        if not path.is_file():
            continue
        job = json.loads(path.read_text(encoding="utf-8"))
        if (
            job.get("source_name") == source.name
            and job.get("source_sha256") == source_hash
            and not (folder / "raw" / source.name).exists()
        ):
            matches.append((folder, job))
    if len(matches) > 1:
        raise RuntimeError(f"Multiple archive folders claim {source.name}.")
    if matches:
        folder, job = matches[0]
        if job["expected_views"] != expected_views:
            raise RuntimeError(f"Existing job for {source.name} expects {job['expected_views']} views.")
        (folder / "raw").mkdir(exist_ok=True)
        (folder / "final").mkdir(exist_ok=True)
        return folder, job

    archive_dir.mkdir(parents=True, exist_ok=True)
    number = (folders[-1][0] + 1) if folders else 1
    folder = archive_dir / f"image{number}"
    folder.mkdir()
    (folder / "raw").mkdir()
    (folder / "final").mkdir()
    job = {
        "source_name": source.name,
        "source_sha256": source_hash,
        "expected_views": expected_views,
        "status": "queued",
    }
    write_manifest(folder, job)
    return folder, job


def final_is_complete(folder: Path, job: dict) -> bool:
    names = job.get("view_names")
    return isinstance(names, list) and len(names) == job["expected_views"] and all(
        isinstance(name, str)
        and Path(name).name == name
        and valid_png(folder / "final" / name)
        for name in names
    )


def move_source_to_raw(source: Path, folder: Path, job: dict) -> None:
    if not final_is_complete(folder, job):
        raise RuntimeError(f"Final images are incomplete for {source.name}; original stays in the queue.")
    if sha256_file(source) != job["source_sha256"]:
        raise RuntimeError(f"Source photo changed during processing: {source.name}")
    destination = folder / "raw" / source.name
    if destination.exists():
        raise RuntimeError(f"Raw destination already exists: {destination}")
    source.replace(destination)
    job["status"] = "done"
    write_manifest(folder, job)


def conversation_ids(driver: webdriver.Chrome) -> list[str]:
    return driver.execute_script(
        "return [...document.querySelectorAll('div.conversation-container[id]')]"
        ".map(turn => turn.id)"
    )


def find_new_conversation(driver: webdriver.Chrome, previous_id: str | None) -> str | None:
    ids = conversation_ids(driver)
    if previous_id is None:
        return ids[-1] if ids else None
    if previous_id not in ids:
        return None
    position = ids.index(previous_id)
    return ids[position + 1] if position + 1 < len(ids) else None


def response_images(driver: webdriver.Chrome, conversation_id: str) -> list:
    turn = driver.find_element(By.ID, conversation_id)
    return turn.find_elements(By.CSS_SELECTOR, IMAGE_SELECTOR)


def heading_for_image(driver: webdriver.Chrome, image) -> str:
    return " ".join(driver.execute_script(
        """
        const container = arguments[0].closest('div.attachment-container.generated-images');
        return container?.previousElementSibling?.textContent?.trim() || '';
        """,
        image,
    ).split())


def select_view_images(driver: webdriver.Chrome, images: list, expected_views: int) -> list:
    if len(images) <= expected_views:
        return images
    if expected_views != len(STANDARD_VIEW_NAMES):
        raise RuntimeError("Gemini produced more views than expected; stopping to avoid mismatched files.")
    selected = {}
    for image in images:
        heading = heading_for_image(driver, image)
        if not heading:
            continue
        for number, name in enumerate(STANDARD_VIEW_NAMES, 1):
            expected = name.removesuffix(".png")
            if heading in (expected, expected.split(". ", 1)[1]):
                if number in selected:
                    raise RuntimeError(f"Gemini produced duplicate images for view {number}.")
                selected[number] = image
                break
        else:
            raise RuntimeError(f"Gemini produced an unexpected extra view: {heading!r}")
    if len(selected) != expected_views:
        raise RuntimeError(
            f"Gemini produced {len(images)} images but only {len(selected)}/{expected_views} "
            "requested views have unique headings."
        )
    print(f"  Ignoring {len(images) - expected_views} unheaded extra image(s)", flush=True)
    return [selected[number] for number in range(1, expected_views + 1)]


def attachment_count(driver: webdriver.Chrome) -> int:
    return len(driver.find_elements(By.CSS_SELECTOR, ATTACHMENT_SELECTOR))


def remove_pending_attachments(driver: webdriver.Chrome) -> None:
    while attachment_count(driver):
        before = attachment_count(driver)
        button = driver.find_element(
            By.CSS_SELECTOR, 'gem-media-attachment button[aria-label="Remove attachment"]'
        )
        driver.execute_script("arguments[0].click()", button)
        WebDriverWait(driver, 15).until(lambda d: attachment_count(d) < before)


def pending_files_match(driver: webdriver.Chrome, attachments: tuple[Path, ...]) -> bool:
    previews = driver.find_elements(
        By.CSS_SELECTOR, 'gem-media-attachment img.gem-attachment-style-img'
    )
    if len(previews) != len(attachments):
        return False
    for file, preview in zip(attachments, previews, strict=True):
        with Image.open(file) as original:
            if photo_preview_distance(driver, original.convert("RGB"), preview) > 20:
                return False
    return True


def uploaded_count(driver: webdriver.Chrome, conversation_id: str) -> int:
    turn = driver.find_element(By.ID, conversation_id)
    return len(turn.find_elements(By.CSS_SELECTOR, 'user-query img[data-test-id="uploaded-img"]'))


def photo_preview_distance(driver: webdriver.Chrome, original_rgb: Image.Image, preview_element) -> float:
    driver.execute_script(
        'arguments[0].scrollIntoView({block:"center", inline:"center"})', preview_element
    )
    time.sleep(0.12)  # Chrome may otherwise capture a blank lazy-rendered thumbnail.
    with Image.open(io.BytesIO(preview_element.screenshot_as_png)) as preview:
        thumbnail = preview.convert("RGB")
    reference = ImageOps.fit(original_rgb, thumbnail.size).resize((32, 32))
    difference = ImageChops.difference(reference, thumbnail.resize((32, 32)))
    return sum(ImageStat.Stat(difference).mean) / 3


def uploaded_photo_matches(driver: webdriver.Chrome, conversation_id: str, source: Path) -> bool:
    turn = driver.find_element(By.ID, conversation_id)
    previews = turn.find_elements(By.CSS_SELECTOR, 'user-query img[data-test-id="uploaded-img"]')
    if len(previews) != 1:
        return False
    with Image.open(source) as original:
        return photo_preview_distance(driver, original.convert("RGB"), previews[0]) <= 12


def uploaded_files_match(driver: webdriver.Chrome, conversation_id: str,
                         attachments: tuple[Path, ...]) -> bool:
    if len(attachments) == 1:
        return uploaded_photo_matches(driver, conversation_id, attachments[0])
    turn = driver.find_element(By.ID, conversation_id)
    previews = turn.find_elements(By.CSS_SELECTOR, 'user-query img[data-test-id="uploaded-img"]')
    if len(previews) != len(attachments):
        return False
    scores = []
    for file in attachments:
        with Image.open(file) as original:
            scores.append([photo_preview_distance(driver, original.convert("RGB"), preview)
                           for preview in previews])
    return min(max(scores[row][column] for row, column in enumerate(order))
               for order in permutations(range(len(attachments)))) <= 20


def find_conversation_by_photo(driver: webdriver.Chrome,
                               attachments: tuple[Path, ...]) -> str | None:
    """Find an already submitted turn when Gemini changed its temporary turn ID."""
    matches = []
    for index, turn in enumerate(driver.find_elements(By.CSS_SELECTOR, 'div.conversation-container[id]')):
        conversation_id = turn.get_attribute("id")
        if uploaded_count(driver, conversation_id) != len(attachments):
            continue
        if uploaded_files_match(driver, conversation_id, attachments):
            view_count = len(turn.find_elements(By.CSS_SELECTOR, IMAGE_SELECTOR))
            matches.append((view_count, index, conversation_id))
    if not matches:
        return None
    return max(matches)[2]


def attach_and_send(
    driver: webdriver.Chrome, attachments: tuple[Path, ...], prompt: str,
    previous_id: str | None, allow_existing: bool = False
) -> str:
    pending = attachment_count(driver)
    if pending:
        if not allow_existing:
            raise RuntimeError("Gemini has an unsent attachment from another task.")
        if pending <= len(attachments) and pending_files_match(driver, attachments[:pending]):
            print(f"  Reusing {pending} matching unsent attachments", flush=True)
        else:
            print(f"  Clearing {pending} unmatched pending attachment(s)", flush=True)
            remove_pending_attachments(driver)
    start = attachment_count(driver)
    for expected, file in enumerate(attachments[start:], start + 1):
        file_input = WebDriverWait(driver, 30).until(
            lambda d: d.find_element(By.CSS_SELECTOR, FILE_INPUT_SELECTOR)
        )
        file_input.send_keys(str(file.resolve()))
        WebDriverWait(driver, 90, poll_frequency=0.5).until(
            lambda d: attachment_count(d) == expected
        )
    WebDriverWait(driver, 90, poll_frequency=0.5).until(
        lambda d: (
            attachment_count(d) == len(attachments)
            and not d.find_elements(By.CSS_SELECTOR, 'gem-media-attachment .gem-attachment-content.loading')
            and
            (button := d.find_element(By.CSS_SELECTOR, 'button[aria-label="Send message"]'))
            .get_attribute("aria-disabled")
            != "true"
            and button.is_enabled()
        )
    )
    editor = driver.find_element(By.CSS_SELECTOR, EDITOR_SELECTOR)
    if editor.text.strip():
        raise RuntimeError("Gemini's message box has unsent text. Clear it before running this script.")
    editor.send_keys(prompt)
    WebDriverWait(driver, 30, poll_frequency=0.5).until(
        lambda d: (button := d.find_element(By.CSS_SELECTOR, 'button[aria-label="Send message"]'))
        .get_attribute("aria-disabled") != "true" and button.is_enabled()
    )
    editor.send_keys(Keys.ENTER)
    WebDriverWait(driver, 30, poll_frequency=0.5).until(
        lambda d: not d.find_elements(By.CSS_SELECTOR, ATTACHMENT_SELECTOR)
    )
    conversation_id = WebDriverWait(driver, 45, poll_frequency=0.5).until(
        lambda d: find_new_conversation(d, previous_id)
    )
    WebDriverWait(driver, 45).until(
        lambda d: uploaded_count(d, conversation_id) == len(attachments)
    )
    try:
        WebDriverWait(driver, 90, poll_frequency=1).until(
            lambda d: uploaded_files_match(d, conversation_id, attachments)
        )
    except TimeoutException as error:
        raise RuntimeError(
            f"Gemini's new turn does not contain the expected references for {attachments[0].name}. "
            "A manual chat turn may have appeared during submission; source remains queued."
        ) from error
    print(f"  Submitted {len(attachments)} reference images to Gemini: {attachments[0].name} (turn {conversation_id})", flush=True)
    return conversation_id


def wait_for_views(
    driver: webdriver.Chrome, conversation_id: str, expected_views: int, timeout_minutes: int
) -> list:
    deadline = time.monotonic() + timeout_minutes * 60
    idle_since = time.monotonic()
    last_count = -1
    while time.monotonic() < deadline:
        try:
            turn = driver.find_element(By.ID, conversation_id)
        except NoSuchElementException:
            time.sleep(2)
            continue
        if "You stopped this response" in turn.text:
            raise GeminiStoppedError("Gemini response was stopped")
        generating = bool(driver.find_elements(By.CSS_SELECTOR, 'button[aria-label="Stop response"]'))
        try:
            images = select_view_images(
                driver, turn.find_elements(By.CSS_SELECTOR, IMAGE_SELECTOR), expected_views
            )
        except RuntimeError:
            if not generating:
                raise
            time.sleep(2)
            continue
        if len(images) > expected_views:
            raise RuntimeError("Gemini produced more views than expected; stopping to avoid mismatched files.")
        reply = turn.find_elements(By.CSS_SELECTOR, "message-content")
        if len(images) < expected_views and reply:
            reply_text = reply[-1].text
            if re.search(
                r"(limit resets|usage limit|limit reached|too many images|daily limit|image generation limit|quota limits?|quota reached|quota exceeded)",
                reply_text, re.IGNORECASE
            ):
                raise GeminiLimitError("Gemini image limit reached")
            if re.search(
                r"(couldn't generate|could not generate|unable to generate|failed to generate|something went wrong)",
                reply_text, re.IGNORECASE
            ):
                raise GeminiGenerationError(f"Gemini reported a generation failure: {reply_text[:200]}")
        if len(images) != last_count or generating:
            idle_since = time.monotonic()
            last_count = len(images)
        if (
            len(images) == expected_views
            and not generating
            and driver.execute_script(
                "return arguments[0].every(x => x.complete && x.naturalWidth > 0)", images
            )
        ):
            return images
        if not generating and time.monotonic() - idle_since >= 120:
            raise GeminiGenerationError(
                f"Gemini stopped after {len(images)}/{expected_views} generated views"
            )
        time.sleep(2)
    raise TimeoutError(
        f"Gemini did not finish {expected_views} views within {timeout_minutes} minutes."
    )


def read_view_png(driver: webdriver.Chrome, image_element) -> bytes:
    data_url = driver.execute_script(
        """
        const image = arguments[0];
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        if (!canvas.width || !canvas.height) throw new Error('Image is not loaded');
        canvas.getContext('2d').drawImage(image, 0, 0);
        return canvas.toDataURL('image/png');
        """,
        image_element,
    )
    if not data_url.startswith("data:image/png;base64,"):
        raise RuntimeError("Gemini returned an unexpected image format.")
    data = base64.b64decode(data_url.split(",", 1)[1], validate=True)
    with Image.open(io.BytesIO(data)) as image:
        if image.format != "PNG" or image.width < 100 or image.height < 100:
            raise RuntimeError("Generated image is invalid or too small.")
        image.verify()
    return data


def normalized_view_heading(number: int, heading: str) -> str:
    heading = " ".join(heading.split())
    expected = STANDARD_VIEW_NAMES[number - 1].removesuffix(".png")
    if number == 1 and not heading:
        print("  Gemini omitted view 1's heading; using the established Front 45° Angle name", flush=True)
        return expected
    # Gemini sometimes omits the numeric prefix even when the view title is exact.
    if heading == expected.split(". ", 1)[1]:
        return expected
    return heading


def view_names(driver: webdriver.Chrome, images: list) -> list[str]:
    names = []
    for number, image in enumerate(images, 1):
        heading = heading_for_image(driver, image)
        heading = normalized_view_heading(number, heading)
        if not re.fullmatch(rf"{number}\. .+", heading):
            raise RuntimeError(f"View {number} has an unexpected Gemini heading: {heading!r}")
        if re.search(r'[<>:"/\\|?*]', heading) or heading.endswith((" ", ".")):
            raise RuntimeError(f"View heading cannot be used as a Windows filename: {heading!r}")
        names.append(f"{heading}.png")
    if len(set(names)) != len(names):
        raise RuntimeError("Gemini returned duplicate view headings.")
    return names


def save_views(driver: webdriver.Chrome, images: list, names: list[str], folder: Path) -> None:
    # Read every view before writing files, so the original stays queued on failure.
    data = [read_view_png(driver, image) for image in images]
    final_dir = folder / "final"
    for name, contents in zip(names, data, strict=True):
        destination = final_dir / name
        temporary = final_dir / f"{name}.part"
        temporary.write_bytes(contents)
        temporary.replace(destination)


def process_photo(driver: webdriver.Chrome, source: Path, folder: Path, job: dict, args) -> int:
    in_flight = job.get("status") in {"submitting", "sent", "downloading"}
    attachments = (source, args.logo, args.stamp_reference)
    if in_flight and job.get("attachment_count", 1) == 1:
        attachments = (source,)
    if in_flight and job.get("chat_url") == NEW_CHAT_URL and not job.get("conversation_id"):
        for handle in driver.window_handles:
            driver.switch_to.window(handle)
            if urlsplit(driver.current_url).path == "/app":
                continue
            if not urlsplit(driver.current_url).path.startswith("/app/"):
                continue
            recovered_id = find_conversation_by_photo(driver, attachments)
            if recovered_id:
                job["chat_url"] = driver.current_url
                job["conversation_id"] = recovered_id
                job["status"] = "sent"
                write_manifest(folder, job)
                break
    target_url = job.get("chat_url") if in_flight else NEW_CHAT_URL
    if target_url and driver.current_url != target_url:
        for handle in driver.window_handles:
            driver.switch_to.window(handle)
            if driver.current_url == target_url:
                break
        else:
            driver.get(target_url)
    WebDriverWait(driver, 45).until(
        lambda d: urlsplit(d.current_url).path.startswith("/app")
        and bool(d.find_elements(By.CSS_SELECTOR, EDITOR_SELECTOR))
    )
    if in_flight and job.get("chat_url") != NEW_CHAT_URL:
        WebDriverWait(driver, 45).until(lambda d: bool(conversation_ids(d)))
    # Older in-flight jobs used one image. Resume those exact turns without uploading again.
    conversation_id = job.get("conversation_id")
    if conversation_id and not driver.find_elements(By.ID, conversation_id):
        recovered_id = find_conversation_by_photo(driver, attachments)
        if not recovered_id:
            raise RuntimeError(
                f"The submitted Gemini turn for {source.name} is not visible. "
                "No new upload was made; inspect the chat before retrying."
            )
        print(f"  Matched existing upload after Gemini changed turn ID: {recovered_id}", flush=True)
        conversation_id = recovered_id
    resume_pending = job.get("status") == "submitting"
    if job.get("status") in {"submitting", "sent", "downloading"} and not conversation_id:
        previous_id = job.get("previous_conversation_id")
        newer_id = None
        if previous_id:
            try:
                newer_id = WebDriverWait(driver, 45, poll_frequency=1).until(
                    lambda d: find_new_conversation(d, previous_id)
                )
            except TimeoutException:
                pass
        conversation_id = find_conversation_by_photo(driver, attachments)
        if newer_id and not conversation_id:
            raise RuntimeError(
                f"A newer Gemini turn exists but its upload does not match {source.name}. "
                "No new upload was made."
            )
    if conversation_id:
        print(f"  Recovering Gemini response {conversation_id}", flush=True)
        job["conversation_id"] = conversation_id
        write_manifest(folder, job)
    else:
        attachments = (source, args.logo, args.stamp_reference)
        ids = conversation_ids(driver)
        previous_id = ids[-1] if ids else None
        job["previous_conversation_id"] = previous_id
        job["chat_url"] = driver.current_url
        job["status"] = "submitting"
        job["attachment_count"] = len(attachments)
        write_manifest(folder, job)
        prompt = product_prompt(folder.name, STANDARD_VIEW_NAMES, True)
        conversation_id = attach_and_send(
            driver, attachments, prompt, previous_id, allow_existing=resume_pending
        )
        job["conversation_id"] = conversation_id
        job["chat_url"] = driver.current_url
        job["status"] = "sent"
        write_manifest(folder, job)

    WebDriverWait(driver, 45).until(lambda d: uploaded_count(d, conversation_id) > 0)
    if uploaded_count(driver, conversation_id) != len(attachments):
        raise RuntimeError("Gemini turn has an unexpected number of reference images; original remains queued.")
    if not uploaded_files_match(driver, conversation_id, attachments):
        raise RuntimeError(
            f"Gemini turn {conversation_id} does not contain the expected references for {source.name}; "
            "no generated images were saved under this source."
        )
    images = wait_for_views(driver, conversation_id, args.expected_views, args.timeout_minutes)
    try:
        names = view_names(driver, images)
        if len(attachments) == 3 and names != STANDARD_VIEW_NAMES:
            raise RuntimeError(f"Gemini returned unexpected view headings for {source.name}: {names}")
    except RuntimeError as error:
        if not (in_flight and args.accept_unlabeled_existing and len(images) == 10):
            raise GeminiGenerationError(str(error)) from error
        names = STANDARD_VIEW_NAMES.copy()
        print("  Using image order for this existing response; Gemini's view headings are invalid", flush=True)
    job["view_names"] = names
    job["status"] = "downloading"
    write_manifest(folder, job)
    save_views(driver, images, names, folder)
    move_source_to_raw(source, folder, job)
    return len(images)


def close_browser(driver: webdriver.Chrome | None) -> None:
    if driver is not None:
        try:
            # This driver attaches to an existing Chrome debugging session.
            # Stop ChromeDriver without closing that Chrome window.
            driver.service.stop()
        except (WebDriverException, OSError):
            pass


def is_connection_error(error: WebDriverException) -> bool:
    message = str(error).lower()
    return any(
        marker in message
        for marker in (
            "invalid session id",
            "session deleted",
            "disconnected",
            "not connected to devtools",
            "chrome not reachable",
            "connection refused",
            "failed to establish a new connection",
            "target window already closed",
        )
    )


@contextmanager
def batch_lock(archive_dir: Path):
    archive_dir.mkdir(parents=True, exist_ok=True)
    try:
        lock_file = (archive_dir / ".batch.lock").open("a+b")
    except PermissionError as error:
        raise RuntimeError("Another Gemini batch is already running. Stop it before starting a second copy.") from error
    with lock_file:
        lock_file.seek(0)
        try:
            msvcrt.locking(lock_file.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError as error:
            raise RuntimeError("Another Gemini batch is already running. Stop it before starting a second copy.") from error
        try:
            yield
        finally:
            lock_file.seek(0)
            msvcrt.locking(lock_file.fileno(), msvcrt.LK_UNLCK, 1)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--setup", action="store_true", help="Open the one-time Gemini sign-in window")
    parser.add_argument("--dry-run", action="store_true", help="List work without opening Chrome")
    parser.add_argument("--limit", type=int, help="Process at most this many unfinished sources")
    parser.add_argument("--expected-views", type=int, default=10)
    parser.add_argument("--timeout-minutes", type=int, default=30)
    parser.add_argument(
        "--retry-rate-limited", action="store_true",
        help="Retry a photo only after you know Gemini's image limit has reset",
    )
    parser.add_argument(
        "--retry-failed", action="store_true",
        help="Retry a photo whose Gemini generation failed or was stopped",
    )
    parser.add_argument("--port", type=int, default=9223)
    parser.add_argument("--source", type=Path, default=SOURCE_DIR)
    parser.add_argument("--output", type=Path, default=ARCHIVE_DIR)
    parser.add_argument("--profile", type=Path, default=PROFILE_DIR)
    parser.add_argument("--logo", type=Path, default=LOGO)
    parser.add_argument("--stamp-reference", type=Path, default=STAMP_REFERENCE)
    parser.add_argument(
        "--accept-unlabeled-existing", action="store_true",
        help="Save an existing ten-image response in order when its headings are invalid",
    )
    args = parser.parse_args()

    if args.setup:
        start_setup_browser(args.profile)
        return 0
    if (args.expected_views < 1 or args.timeout_minutes < 1
            or (args.limit is not None and args.limit < 1)):
        parser.error("Expected views, timeout, and limit must be positive.")
    if args.expected_views != 10:
        parser.error("The shared SOLEVISTA prompt requires exactly 10 views.")

    sources = source_images(args.source)
    if not sources:
        print(f"No unprocessed photos in {args.source}")
        return 0
    if args.limit is not None:
        sources = sources[: args.limit]
    print(
        f"Found {len(sources)} photos still in the input folder {args.source}. "
        "This queue count is not Gemini upload usage.",
        flush=True,
    )
    for source in sources:
        print(f"  {source.name}")
    if args.dry_run:
        return 0

    args.logo = args.logo.resolve()
    args.stamp_reference = args.stamp_reference.resolve()
    for reference in (args.logo, args.stamp_reference):
        if not reference.is_file():
            parser.error(f"Gemini reference image is missing: {reference}")

    with batch_lock(args.output):
        return run_sources(args, sources)


def run_sources(args, sources: list[Path]) -> int:
    driver = None
    skipped = 0
    try:
        for position, source in enumerate(sources, 1):
            folder, job = find_or_create_job(args.output, source, args.expected_views)
            print(f"[{position}/{len(sources)}] {source.name} -> {folder.name}", flush=True)

            if final_is_complete(folder, job):
                move_source_to_raw(source, folder, job)
                print(f"[{position}/{len(sources)}] Final files recovered; original moved to raw", flush=True)
                continue

            if job.get("status") == "rate_limited":
                if not args.retry_rate_limited:
                    raise RuntimeError(
                        f"Gemini's image limit was reached for {source.name}. "
                        "This run made no new upload. After the limit resets, run with --retry-rate-limited."
                    )
                job["status"] = "queued"
                write_manifest(folder, job)

            if (job.get("status") == "generation_failed"
                    and args.accept_unlabeled_existing and job.get("conversation_id")):
                job["status"] = "sent"
                write_manifest(folder, job)

            if job.get("status") in {"generation_failed", "stopped"}:
                if not args.retry_failed:
                    skipped += 1
                    print(
                        f"  Skipping blocked photo: {job.get('last_error', job['status'])}. "
                        "No new upload; use --retry-failed to try this photo again.",
                        flush=True,
                    )
                    continue
                job.pop("conversation_id", None)
                job["status"] = "queued"
                write_manifest(folder, job)

            connection_failures = 0
            while True:
                try:
                    if driver is None:
                        driver = connect_browser(args.profile, args.port)
                    count = process_photo(driver, source, folder, job, args)
                    print(f"[{position}/{len(sources)}] Saved {count} views and moved original", flush=True)
                    break
                except GeminiStoppedError as error:
                    job["status"] = "stopped"
                    job["last_error"] = str(error)
                    write_manifest(folder, job)
                    raise RuntimeError(
                        f"Gemini response was stopped for {source.name}. "
                        "The original remains queued; run with --retry-failed to try again."
                    ) from error
                except (GeminiGenerationError, TimeoutError) as error:
                    job["status"] = "generation_failed"
                    job["last_error"] = str(error)
                    write_manifest(folder, job)
                    raise RuntimeError(
                        f"Gemini did not finish {source.name}: {error}. "
                        "The original remains queued; run with --retry-failed after reviewing the chat."
                    ) from error
                except GeminiLimitError:
                    job["status"] = "rate_limited"
                    job["rate_limited_at"] = datetime.now(timezone.utc).isoformat()
                    job.pop("conversation_id", None)
                    write_manifest(folder, job)
                    raise RuntimeError(
                        f"Gemini's image limit was reached for {source.name}. "
                        "The batch stopped without another upload. "
                        "After the limit resets, run with --retry-rate-limited."
                    )
                except WebDriverException as error:
                    if not is_connection_error(error):
                        raise RuntimeError(
                            f"Gemini page automation failed for {source.name}: "
                            f"{type(error).__name__}: {str(error).splitlines()[0]}"
                        ) from error
                    connection_failures += 1
                    delay = min(30 * 2 ** min(connection_failures - 1, 5), 900)
                    print(
                        f"  Chrome connection failed ({connection_failures}): "
                        f"{str(error).splitlines()[0]}. Retrying in {delay} seconds",
                        flush=True,
                    )
                    close_browser(driver)
                    driver = None
                    time.sleep(delay)
    finally:
        close_browser(driver)
    print(f"Done. Archived photos are in {args.output}", flush=True)
    if skipped:
        print(f"Skipped {skipped} blocked photo(s); their originals remain in the input folder.", flush=True)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as error:
        print(f"ERROR: {error}", file=sys.stderr, flush=True)
        sys.exit(1)
