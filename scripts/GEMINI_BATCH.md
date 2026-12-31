# Gemini footwear photo pipeline

New products start in separate Gemini chats so earlier product turns do not
fill the same context. Unfinished products resume in their recorded chat.
The batch sends three images per product: the source shoe,
`Design/Solevista_logo.jpeg`, and `Design/solevista_stamp_reference.png`.
It uses the same gold footbed stamp instructions as the regeneration script.
Both reference images must exist before a live run.
The shared prompt now specifies the catalog background by view: raised
travertine platform and beige wall for views 1–5, 7 and 9; overhead travertine
for views 6 and 8; limestone courtyard for view 10.

Run this from `D:\coding\solevista`. The script reads image files directly in
`D:\footwear photos`, one at a time. It ignores subfolders and non-image files
such as MP4 videos. Each successful photo gets the next numbered archive folder:

```text
D:\footwear photos\solevista\image1\
  .job.json
  raw\
    original_photo.jpeg
  final\
    1. Front 45° Angle.png
    2. Outer Side View (90°).png
    ...
```

The `final` filenames come from Gemini's headings for that photo. The original
stays in `D:\footwear photos` until all 10 generated views are saved and
validated in `final`; only then is it moved into `raw`. If the run stops early,
the original stays in the input folder and the next run reuses its numbered
folder. On restart, the script reuses matching unsent attachments or an already
submitted response. Otherwise it uploads the source and both design references.
It checks
for exactly three attachments before sending and verifies all three uploaded
images in the resulting chat turn. Older in-flight turns with one uploaded
source can still be resumed.
Completed photos are absent from the input folder, so newly added photos are
picked up automatically.
If Gemini omits only the first heading, the script uses the established
`1. Front 45° Angle` name for that image. Other headings must still match
their numbered positions. If Gemini writes an exact requested view title
without its number, the script adds the expected number before saving. If
Gemini also generates an unheaded extra image, the script saves only the ten
uniquely headed requested views.

The startup count is the number of source photos still in the input folder,
including photos whose Gemini attempt did not produce a complete set. It is
not Gemini's input usage count. If Gemini changes a submitted turn's ID after
a browser restart, the script matches the uploaded thumbnail to the source
photo before reusing that turn; it does not upload again when a match is found.
The script also checks the uploaded thumbnails before accepting a new turn and
checks that Gemini used the ten requested view headings. Do
not send, edit, or stop messages in a Gemini chat while the batch is using it;
those actions can change the turn that Selenium is waiting for.

## One-time browser setup

```powershell
py -m pip install selenium pillow
py scripts\gemini_batch.py --setup
```

Sign in to Gemini in the Chrome window opened by `--setup`, then close that
window. The script uses the separate profile at
`%LOCALAPPDATA%\SolevistaGeminiAutomation\ChromeProfile`.

## Run

```powershell
py scripts\gemini_batch.py --dry-run
py scripts\gemini_batch.py
```

Run one copy at a time. The script now refuses a second simultaneous batch,
which prevents two processes from writing the same job manifest or sending the
same photo twice.

`--limit 1` processes one root photo for a trial. The default run processes
every root photo in filename order. It waits up to 30 minutes for each set of
10 views; use `--timeout-minutes` to change that. The script retries only a
real Chrome connection failure. A missing page control stops with a specific
automation error. If Gemini reports an image usage limit, the batch stops
immediately and records that state without another upload. After the limit
resets, run `py scripts\gemini_batch.py --retry-rate-limited` to retry that
photo. The original remains in the input folder until all 10 views are saved
and validated. If Gemini stops with fewer than 10 views or reports a generation
failure, the batch stops and records the failed attempt. On later normal runs,
it skips that photo and continues with other queued photos. The blocked original
stays in the input folder. Run `py scripts\gemini_batch.py --retry-failed` after
reviewing the chat to try blocked photos again. This prevents failed inputs
from being spent repeatedly.

If Gemini produces ten correct images but gives them invalid headings, review
their order in the chat, then run
`py scripts\gemini_batch.py --limit 1 --accept-unlabeled-existing` to save that
existing response under the ten requested filenames. This option does not
submit a new prompt for the existing response.

Images are saved from the generated views shown in the chat, usually
864 × 1152 pixels. Gemini's separate full-size download action did not
consistently complete during testing, so the script saves the visible images
as valid PNGs without using Chrome's download popup.

## Regenerate later products with the original backgrounds

`scripts/regenerate_backgrounds_gemini.py` handles image73–78 in the configured
Gemini chat, using Selenium. It attaches the archived raw shoe photo, the logo,
the gold stamp example, and image1's finished front view as a background style
reference. Gemini generates ten views per product. The script validates and
stages all ten, then replaces only views whose backgrounds need correction.
Current versions of replaced views are saved under each product's
`background_previous` folder. View 10 and already-correct stone details are
kept.

```powershell
py scripts\regenerate_backgrounds_gemini.py --dry-run
py scripts\regenerate_backgrounds_gemini.py
```

If Gemini reaches its image limit, the script records `rate_limited` and stops
without uploading another product. After Gemini's limit resets, continue with
`py scripts\regenerate_backgrounds_gemini.py --retry-rate-limited`. A staged
set can be applied without another Gemini prompt using `--apply-staged`.

