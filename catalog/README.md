# Adding products

Two things per product: **a row in a spreadsheet** and **a folder of photos**.
No admin login, no import button, no database. Save the file, reload the page.
After the site is deployed, publish a new deployment to make CSV or photo changes live.

The first 23 Solevista articles are already in `catalog/products.csv`. Their
optimized images are in `public/photography/<article number>/`. The CSV's
`photo_folder` column stores that public path; the image files are separate.
Run `node scripts/import-footwear-photos.mjs "D:\footwear photos\Final categories"`
to regenerate the CSV and optimized photos from the original folders.

## 1. Start the spreadsheet

```bash
cp catalog/products.example.csv catalog/products.csv
```

Open `catalog/products.csv` in Excel, Numbers or Google Sheets. The moment that
file has rows in it, it replaces the 65 built-in placeholder styles entirely.
Delete it and the placeholders come back — useful for design review.

Then, after every edit:

```bash
npm run catalog:check
```

That prints the row number and the reason for every problem, tells you which
photo folders are still missing, and refuses to pass if anything is wrong.

## 2. The columns

**Required** — a row without these is skipped and reported.

| Column | What it is | Example |
|---|---|---|
| `model` | Your model number. **Also the photo folder name.** Must be unique. | `SV-401`, `TF-2291` |
| `name` | What the customer sees | `Ashdown cap-toe oxford` |
| `category` | One slug from the list below | `men-formals` |
| `colour` | Free text, shown on the product page | `Black`, `Colour 8 oxblood` |
| `colour_family` | One value from the list below — drives the colour filter | `black` |
| `material` | Upper material, from the list below | `full_grain_calf` |
| `sole` | Sole material, from the list below | `leather` |
| `description` | One or two sentences. Wrap in quotes if it contains a comma. | `"A single seam across the toe."` |

**Optional** — leave blank and the product page drops the row rather than
showing an empty one.

| Column | What it is |
|---|---|
| `mrp` | Optional internal field. The enquiry catalogue does not display prices. |
| `price` | Optional internal field. Leave blank for an enquiry-only catalogue. |
| `sizes` | UK sizes separated by `|`, for example `6|7|8|9|10`. Larger sizes can be requested in the enquiry. |
| `construction` | From the list below. Blank means "not stated". Also decides whether the style is marked resoleable and whether it gets a cross-section diagram. |
| `released` | `YYYY-MM-DD`. Drives "new arrivals" ordering. Defaults to today. |
| `widths` | `D\|E\|F`. Only for styles genuinely cut in multiple fittings — **each width becomes its own size run**, so do not list widths you do not stock. Blank means one standard fitting. |
| `sole_mm` | Sole thickness, e.g. `6` |
| `lining` | e.g. `Full calf lining` |
| `last_name`, `last_code` | Bench-made styles only |
| `tannery` | e.g. `Tannerie d'Annonay, France` |
| `break_in` | Honest expectations. Reduces returns on welted footwear. |
| `patina` | How it ages |
| `care` | Overrides the automatic advice for the material |
| `photo_folder` | Public image folder, such as `/photography/sv-1101`. Defaults to `/photography/<model>`. |
| `also_categories` | Additional category slugs separated by `|`. The article appears in each listed category without duplicating its product page. |

If `sizes` is blank, the site uses the category's default size run. Enter the
sizes listed for each article to avoid showing sizes that are not in its range.
Availability is confirmed in the enquiry; the site does not display stock levels.

## 3. The valid values

Copy these exactly. `npm run catalog:check` will tell you if you miss.

**`category`**

```
men-formals   men-casual   men-boots   men-slip-on   men-sandals
men-oxfords   men-loafers  men-mojri   men-nagra    men-kolhapuri
men-outdoor   men-clogs    men-slider  men-flip-flop

women-heels   women-pumps  women-ballerina  women-flats  women-sneakers
women-lifestyle  women-wedges  women-clogs  women-slider  women-flip-flop

kids-shoes    kids-sandals  kids-ballerina  kids-heels
kids-clogs    kids-slider   kids-flip-flop

sports-running-shoes  sports-walking-shoes  sports-activewear
sports-sandals        sports-flip-flop
```

Need a category that is not here? It is a two-line edit in
`src/data/taxonomy.ts` — ask and it is done in a minute.

**`colour_family`**

```
black  brown  tan  oxblood  grey  white  blue  green  red  pink  yellow  metallic  multi
```

**`material`**

```
unknown          full_grain_calf  shell_cordovan  museum_calf  suede  nubuck  pull_up
scotch_grain     patent          canvas       knit_textile  mesh
synthetic        pu_leather      rubber       eva           jute   velvet
```

**`sole`**

```
unknown  leather  dainite  crepe  commando  rubber  eva  phylon  tpr  pu  cork
```

**`construction`**

```
goodyear_welt  blake  blake_rapid  hand_sewn  norwegian  stitchdown     <- resoleable, gets a diagram
cemented  vulcanised  direct_injection  strobel  moulded                <- not resoleable, no diagram
```

## 4. The photos

One folder per product, named exactly like the `model` column:

```
public/photography/SV-401/1-three-quarter-outer.jpg
public/photography/SV-401/2-profile-outer.jpg
public/photography/SV-401/7-grain-macro.jpg
```

Any number from one photo to eight. The site adapts:

| Photos | Behaviour |
|---|---|
| 8 | Full angle sequence, gallery complete, hover swap on the grid |
| 2–7 | Exactly those, in sequence order |
| 1 | Grid tile and product hero. Hover swap and dots switch off. |
| 0 | Generated placeholder plate, so the page still reviews |

Filenames can be the role slug, numeric-prefixed, or **anything at all** —
unrecognised names fill the next free role in order, sorted by filename. Drop
three loose JPEGs in and you get a coherent gallery with no configuration.
Accepted: `.avif` `.webp` `.jpg` `.jpeg` `.png`.

The eight roles, in order, are listed in `public/photography/README.md` along
with the lighting and backdrop rules. Photo 7 (`grain-macro`) doubles as the
colour swatch, so shoot it even if you skip others.

## 5. A complete worked example

Add one product, start to finish:

```bash
# 1. the row  (append to catalog/products.csv)
echo 'TF-5510,Meridian mesh runner,sports-running-shoes,Cobalt,blue,mesh,phylon,strobel,2799,3299,"An 8mm drop, which suits most people running on road for the first time.",2026-08-25,,,,,,,,,' >> catalog/products.csv

# 2. the photos
mkdir -p public/photography/TF-5510
cp ~/Desktop/runner-side.jpg public/photography/TF-5510/1-three-quarter-outer.jpg
cp ~/Desktop/runner-grain.jpg public/photography/TF-5510/7-grain-macro.jpg

# 3. check it
npm run catalog:check
```

Then reload. It appears at `/sports/running-shoes`, in `/shoes`, in search, in
the colour and price filters, and at
`/products/meridian-mesh-runner-cobalt`.

## Gotchas

- **Commas inside a description** need the whole field wrapped in `"quotes"`.
  Every spreadsheet does this automatically on export — it only bites if you
  edit the raw file by hand.
- **Excel mangles long numbers.** If a model number turns into `5.51E+09`,
  format that column as Text before typing.
- **`model` is a folder name.** Letters, numbers, dot, dash, underscore only —
  no spaces or slashes.
- **Don't invent width fittings.** Listing `D|E|F` triples the size rows and
  claims you stock all three.
- **The URL comes from `name` + `colour`.** Renaming a live product changes its
  link. Fine before launch, worth thinking about after.
