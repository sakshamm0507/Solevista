# Photography drop folder

The Solevista import script creates optimized WebP copies from the original
photo folders. The current articles have up to 10 angles per style, and the
gallery displays the extra named angles too.
On a deployed site, upload new files through the site's normal deployment process.

One folder per SKU. Drop image files in and they are picked up on next request —
there is no import step, no database row, and nothing to rebuild.

    public/photography/SV-401-BLK/1-three-quarter-outer.jpg
    public/photography/SV-401-BLK/2-profile-outer.jpg
    ...

## How many photos does a SKU need?

Any number of photos. The site adapts:

| Photos | Behaviour                                                             |
|--------|-----------------------------------------------------------------------|
| 8+     | Standard angles and any additional views appear in the gallery.      |
| 2–7    | Gallery shows exactly those, in sequence order. Hover swap active.    |
| 1      | Used as the grid tile and the PDP hero. Hover swap and dots disabled. |
| 0      | Generated plate placeholders so the page stays reviewable pre-shoot.  |

## Naming

Preferred — the role slug, optionally numeric-prefixed:

    1-three-quarter-outer   three-quarter view, outer side, toe to camera-right
    2-profile-outer         full profile, outer side
    3-top-down-pair         top-down, pair, heels together
    4-heel-counter          heel and back counter
    5-sole-flat             sole, flat to camera
    6-welt-macro            welt and stitch, macro          (1:1 crop)
    7-grain-macro           leather grain, macro            (1:1 crop, also the swatch)
    8-on-foot               on-foot, mid-stride or seated

Anything else works too. Unrecognised filenames are assigned to the next free
role in that order, sorted by filename — so three loose JPEGs become roles 1, 2
and 3 with no configuration.

Accepted extensions: `.avif` `.webp` `.jpg` `.jpeg` `.png`.
Next.js re-encodes to AVIF then WebP and generates the srcset, so upload the
largest master you have (4:5 at 1600×2000 for the hero, 1:1 at 1400×1400 for the
two macros) and let the pipeline do the rest.

## Consistency beats quality

Per section 6 of the design spec: one soft key from upper-left at ~45°, one white
fill card camera-right, no rim light, seamless plate backdrop in one of the three
`--plate` tones. A single shoe shot from a different height will visibly break
the grid, and it will be the only thing anyone notices.

Run `npm run photos:report` for per-SKU coverage.
