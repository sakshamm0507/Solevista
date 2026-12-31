import type {
  ColorFamily, Construction, SoleMaterial, UpperMaterial, WidthFitting,
} from './types.ts';

/* Placeholder catalogue. The taxonomy is real (Trends Footwear's); the styles,
   prices and copy are invented and meant to be replaced wholesale. Two to three
   products per category, so every category page, facet and size run has
   something in it. */

export interface Seed {
  cat: string;
  alsoCategories?: string[];
  name: string;
  /** Style / model code. */
  code: string;
  /** Full SKU. Defaults to `SV-<code>` for the placeholder styles; a CSV row
      supplies its model number here verbatim so it is not double-prefixed. */
  sku?: string;
  photoFolder?: string;
  color: string;
  family: ColorFamily;
  upper: UpperMaterial;
  sole: SoleMaterial;
  construction: Construction | null;
  /** rupees, whole */
  price: number;
  /** rupees, whole — set only where the style is marked down */
  mrp?: number;
  note: string;
  released: string;
  /* Bench-made extras. Omitted for anything moulded or bonded. */
  last?: [name: string, code: string];
  tannery?: string;
  widths?: WidthFitting[];
  sizes?: string[];
  soleMm?: number;
  lining?: string;
  breakIn?: string;
  patina?: string;
  care?: string;
}

export const SEEDS: Seed[] = [
  /* ── Men · Formals ────────────────────────────────────────────────────── */
  { cat: 'men-formals', name: 'Ashdown cap-toe oxford', code: '401', color: 'Black', family: 'black',
    upper: 'full_grain_calf', sole: 'leather', construction: 'goodyear_welt', price: 4999, mrp: 5999,
    last: ['Cavendish', '3421'], tannery: 'Tannerie d’Annonay, France', widths: ['D', 'E', 'F'],
    soleMm: 6, lining: 'Full calf lining, vegetable-tanned', released: '2026-02-14',
    note: 'The plainest shoe in the range and the one that shows every mistake. A single seam across the toe, a closed throat, and a waist cut close enough that the sole is visible from above.',
    breakIn: 'Three to four wears. The Cavendish last has a close-fitting waist and the heel will feel snug before the insole cork takes your print.',
    patina: 'A tight, even grain that holds a mirror on the toe cap. Expect a deep charcoal cast through the vamp after a year rather than dramatic colour movement.' },
  { cat: 'men-formals', name: 'Marlow punch-cap derby', code: '404', color: 'Chestnut', family: 'brown',
    upper: 'full_grain_calf', sole: 'leather', construction: 'blake', price: 3999,
    last: ['Rundle', '3208'], widths: ['E', 'F'], soleMm: 5, lining: 'Full calf lining',
    released: '2026-04-02',
    note: 'Open lacing over a fuller instep, with a punched cap and a quarter brogue along the seam. Blake stitched, so the waist stays close and the forepart flexes from the first hour.',
    breakIn: 'Two wears. The Rundle is a round, generous last and takes a high instep without complaint.',
    patina: 'Lightens at the flex point and holds its depth at the heel. A year in, the two ends of the shoe will not match, and should not.' },
  { cat: 'men-formals', name: 'Sherborne wholecut', code: '409', color: 'Oxblood', family: 'oxblood',
    upper: 'full_grain_calf', sole: 'leather', construction: 'blake', price: 5499,
    last: ['Pellow', '3110'], widths: ['D', 'E'], soleMm: 5, lining: 'Unlined quarters, calf-lined vamp',
    released: '2026-01-20',
    note: 'One piece of leather, one seam at the heel. There is no way to cut this shoe economically and no way to correct a mistake in the clicking.',
    breakIn: 'Eight to ten wears. A wholecut has no seams to give, so buy for the length and accept the initial tightness across the joint.',
    patina: 'Starts near-burgundy and settles toward a dark cherry, with the crease pattern across the vamp becoming the shoe’s signature.' },

  /* ── Men · Casual ─────────────────────────────────────────────────────── */
  { cat: 'men-casual', name: 'Drift canvas sneaker', code: '512', color: 'Off white', family: 'white',
    upper: 'canvas', sole: 'rubber', construction: 'vulcanised', price: 1499, released: '2026-06-19',
    note: 'Cotton canvas vulcanised to a gum rubber sole — the upper is bonded under heat rather than glued, which is why the sidewall never peels.',
    care: 'Machine washable at 30°C in a bag, air dried. Do not tumble dry; the heat that built the sole will unbuild it.' },
  { cat: 'men-casual', name: 'Halstead suede derby', code: '517', color: 'Cognac', family: 'tan',
    upper: 'suede', sole: 'rubber', construction: 'cemented', price: 2799, mrp: 3299, released: '2026-05-28',
    note: 'Three eyelets, an unlined quarter and a sole light enough to forget you have it on. The everyday shoe in the range.' },
  { cat: 'men-casual', name: 'Ilsham penny loafer', code: '521', color: 'Dark brown', family: 'brown',
    upper: 'pu_leather', sole: 'tpr', construction: 'cemented', price: 1999, released: '2026-03-30',
    note: 'A full strap with a keyhole slot. Cut narrower through the heel than the laced styles, because a loafer that does not grip the heel will slip forever.' },

  /* ── Men · Boots ──────────────────────────────────────────────────────── */
  { cat: 'men-boots', name: 'Thornbury chukka', code: '604', color: 'Snuff', family: 'tan',
    upper: 'suede', sole: 'crepe', construction: 'goodyear_welt', price: 4499,
    last: ['Rundle', '3208'], widths: ['E', 'F'], soleMm: 12, lining: 'Full calf lining',
    released: '2026-07-08',
    note: 'Two eyelets, an unbroken quarter, and a natural crepe sole that squeaks for the first week and then never again.',
    breakIn: 'Two wears. Boots feel tight over the instep on the first pull — that is the lacing, not the fit.',
    patina: 'Snuff suede is the fastest-changing thing we sell. It darkens across the toe within weeks and holds that shading permanently.' },
  { cat: 'men-boots', name: 'Kellet cap-toe boot', code: '611', color: 'Black', family: 'black',
    upper: 'full_grain_calf', sole: 'dainite', construction: 'goodyear_welt', price: 5999,
    last: ['Cavendish', '3421'], widths: ['D', 'E', 'F'], soleMm: 8, lining: 'Full calf lining',
    released: '2026-05-05',
    note: 'The Ashdown taken up over the ankle on a storm welt and a Dainite sole. Formal enough for a suit in bad weather, which is the only reason it exists.',
    breakIn: 'Four to six wears. Seven eyelets means you can dial the fit precisely — firm at the joint, loose at the top, for the first fortnight.',
    patina: 'Black calf deepens rather than patinas. The cap takes a mirror and the shaft stays matte; that contrast is worth maintaining deliberately.' },

  /* ── Men · Slip-on ────────────────────────────────────────────────────── */
  { cat: 'men-slip-on', name: 'Wexcombe knit slip-on', code: '702', color: 'Slate grey', family: 'grey',
    upper: 'knit_textile', sole: 'phylon', construction: 'strobel', price: 1799, released: '2026-07-24',
    note: 'A single piece of engineered knit over a Phylon midsole. The lightest thing in the men’s range by a wide margin.' },
  { cat: 'men-slip-on', name: 'Pennard suede slip-on', code: '706', color: 'Tobacco', family: 'brown',
    upper: 'suede', sole: 'rubber', construction: 'cemented', price: 2299, released: '2026-04-22',
    note: 'Twin elastic gores at the throat, no lacing at all. Sized to be snug on day one because unlined suede gives about half a size.' },

  /* ── Men · Sandals ────────────────────────────────────────────────────── */
  { cat: 'men-sandals', name: 'Lockgate leather sandal', code: '811', color: 'Tan', family: 'tan',
    upper: 'full_grain_calf', sole: 'tpr', construction: 'cemented', price: 1899, released: '2026-06-02',
    note: 'Three buckled straps on a leather-covered footbed that moulds to the arch within a week.' },
  { cat: 'men-sandals', name: 'Trailhead strap sandal', code: '815', color: 'Charcoal', family: 'grey',
    upper: 'synthetic', sole: 'eva', construction: 'moulded', price: 1299, mrp: 1599, released: '2026-05-14',
    note: 'Webbing straps with a hook-and-loop heel adjustment, on a moulded EVA footbed. Meant to get wet.' },

  /* ── Men · Outdoor ────────────────────────────────────────────────────── */
  { cat: 'men-outdoor', name: 'Ridgeway trail shoe', code: '901', color: 'Olive', family: 'green',
    upper: 'synthetic', sole: 'rubber', construction: 'direct_injection', price: 2999, released: '2026-06-30',
    note: 'Sole injected directly onto the upper, so there is no bond line to fail. Four-millimetre lugs and a heel brake.' },
  { cat: 'men-outdoor', name: 'Fenmoor hiking boot', code: '907', color: 'Dark brown', family: 'brown',
    upper: 'nubuck', sole: 'commando', construction: 'stitchdown', price: 5499,
    widths: ['E', 'F'], soleMm: 14, lining: 'Membrane-lined', released: '2026-07-15',
    note: 'Stitchdown construction — the upper is turned outward and sewn through the midsole, which is why it can be resoled and why it takes a fortnight to break in.',
    breakIn: 'Ten to fifteen wears, and short walks first. A membrane-lined boot does not stretch; it packs out.',
    patina: 'Nubuck scuffs to a smoother finish rather than a worse one. Expect the toe to burnish within a season.' },

  /* ── Men · Clogs ──────────────────────────────────────────────────────── */
  { cat: 'men-clogs', name: 'Cove moulded clog', code: 'C01', color: 'Navy', family: 'blue',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 899, released: '2026-04-10',
    note: 'One piece of injected EVA with a pivoting heel strap. Ninety grams, and it floats.' },
  { cat: 'men-clogs', name: 'Harbour lined clog', code: 'C04', color: 'Charcoal', family: 'grey',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 1099, released: '2026-08-01',
    note: 'The Cove with a removable fleece liner, which makes it a winter shoe and a summer one depending on the month.' },

  /* ── Men · Slider ─────────────────────────────────────────────────────── */
  { cat: 'men-slider', name: 'Baseline slider', code: 'S01', color: 'Black', family: 'black',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 699, released: '2026-03-18',
    note: 'A single moulded band and a contoured footbed. Nothing to fasten, nothing to break.' },
  { cat: 'men-slider', name: 'Court slider', code: 'S04', color: 'White', family: 'white',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 799, released: '2026-06-11',
    note: 'A wider band than the Baseline and a deeper footbed, for wearing after sport rather than instead of it.' },

  /* ── Men · Flip flop ──────────────────────────────────────────────────── */
  { cat: 'men-flip-flop', name: 'Beacon thong', code: 'F01', color: 'Black', family: 'black',
    upper: 'rubber', sole: 'rubber', construction: 'moulded', price: 499, released: '2026-02-28',
    note: 'Solid rubber, one piece, no glued post. The cheapest thing we make and the hardest to wear out.' },
  { cat: 'men-flip-flop', name: 'Reef textured thong', code: 'F04', color: 'Deep blue', family: 'blue',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 599, released: '2026-05-20',
    note: 'A textured EVA footbed that stays grippy wet, which is the only thing that matters in a flip flop.' },

  /* ── Women · Heels ────────────────────────────────────────────────────── */
  { cat: 'women-heels', name: 'Odette stiletto', code: 'W101', color: 'Black', family: 'black',
    upper: 'patent', sole: 'tpr', construction: 'cemented', price: 2299, released: '2026-03-05',
    note: 'A 90mm pin with a steel shank through the waist, which is what stops a stiletto folding at the arch.' },
  { cat: 'women-heels', name: 'Rosalind block heel', code: 'W104', color: 'Oxblood', family: 'oxblood',
    upper: 'suede', sole: 'tpr', construction: 'cemented', price: 2499, mrp: 2999, released: '2026-04-16',
    note: 'A 60mm block set slightly forward of the heel seat, so the weight lands under the bone rather than behind it.' },
  { cat: 'women-heels', name: 'Camille kitten heel', code: 'W107', color: 'Nude', family: 'tan',
    upper: 'pu_leather', sole: 'tpr', construction: 'cemented', price: 1899, released: '2026-06-24',
    note: 'A 35mm heel and a padded footbed. The pair in the range you can actually stand in all evening.' },

  /* ── Women · Pumps ────────────────────────────────────────────────────── */
  { cat: 'women-pumps', name: 'Juliette court pump', code: 'W201', color: 'Black', family: 'black',
    upper: 'patent', sole: 'tpr', construction: 'cemented', price: 2099, released: '2026-02-20',
    note: 'A low throat and a closed quarter, on a 50mm heel. The most formal shoe in the women’s range.' },
  { cat: 'women-pumps', name: 'Elowen pointed pump', code: 'W204', color: 'Deep red', family: 'red',
    upper: 'suede', sole: 'tpr', construction: 'cemented', price: 2399, released: '2026-07-02',
    note: 'A long, tapered toe that reads a half size bigger than it measures. Take your true size and ignore the shape.' },

  /* ── Women · Ballerina ────────────────────────────────────────────────── */
  { cat: 'women-ballerina', name: 'Lyra ballerina', code: 'W301', color: 'Black', family: 'black',
    upper: 'pu_leather', sole: 'tpr', construction: 'cemented', price: 1199, released: '2026-03-12',
    note: 'An elasticated topline that holds the heel without gripping it, and a 4mm padded insole.' },
  { cat: 'women-ballerina', name: 'Mireille bow ballerina', code: 'W304', color: 'Blush', family: 'pink',
    upper: 'synthetic', sole: 'tpr', construction: 'cemented', price: 1399, released: '2026-05-08',
    note: 'The Lyra with a grosgrain bow at the throat. Unlined at the quarter, so it softens within a fortnight.' },

  /* ── Women · Flats ────────────────────────────────────────────────────── */
  { cat: 'women-flats', name: 'Anwen mule flat', code: 'W401', color: 'Tan', family: 'tan',
    upper: 'pu_leather', sole: 'tpr', construction: 'cemented', price: 1499, released: '2026-06-05',
    note: 'Open at the back, closed at the toe. Sized snug because there is no heel counter to hold it on.' },
  { cat: 'women-flats', name: 'Sorrel woven flat', code: 'W404', color: 'Black', family: 'black',
    upper: 'synthetic', sole: 'tpr', construction: 'cemented', price: 1299, mrp: 1599, released: '2026-04-28',
    note: 'A hand-woven upper that breathes, which matters more than it sounds in a closed flat in June.' },

  /* ── Women · Sneakers ─────────────────────────────────────────────────── */
  { cat: 'women-sneakers', name: 'Aster court sneaker', code: 'W501', color: 'White', family: 'white',
    upper: 'pu_leather', sole: 'rubber', construction: 'vulcanised', price: 1799, released: '2026-05-02',
    note: 'A clean court shape with a vulcanised sidewall. Perforated at the quarter so it is wearable past March.' },
  { cat: 'women-sneakers', name: 'Lumen knit runner', code: 'W504', color: 'Grey', family: 'grey',
    upper: 'knit_textile', sole: 'phylon', construction: 'strobel', price: 2299, released: '2026-07-19',
    note: 'Seamless knit over a Phylon midsole. Cut on the women’s last rather than a scaled-down men’s one.' },

  /* ── Women · Lifestyle ────────────────────────────────────────────────── */
  { cat: 'women-lifestyle', name: 'Marlowe retro trainer', code: 'W601', color: 'Off white', family: 'white',
    upper: 'pu_leather', sole: 'phylon', construction: 'cemented', price: 2199, released: '2026-06-14',
    note: 'A 1980s tennis silhouette with a gum outsole and a suede mudguard. Worn for the shape, not the sport.' },
  { cat: 'women-lifestyle', name: 'Vesper chunky trainer', code: 'W604', color: 'Cream', family: 'white',
    upper: 'synthetic', sole: 'eva', construction: 'cemented', price: 2499, mrp: 2999, released: '2026-07-28',
    note: 'A 45mm stacked EVA platform. Heavier than it looks and deliberately so.' },

  /* ── Women · Wedges ──────────────────────────────────────────────────── */
  { cat: 'women-wedges', name: 'Cascade cork wedge', code: 'W701', color: 'Tan', family: 'tan',
    upper: 'synthetic', sole: 'cork', construction: 'cemented', price: 1999, released: '2026-04-06',
    note: 'A 70mm cork wedge with a 20mm platform at the toe, so the effective pitch is closer to 50mm.' },
  { cat: 'women-wedges', name: 'Verity espadrille wedge', code: 'W704', color: 'Navy', family: 'blue',
    upper: 'jute', sole: 'cork', construction: 'cemented', price: 2199, released: '2026-05-24',
    note: 'A jute-wrapped wedge with a cotton canvas upper and an ankle tie. Keep it out of the rain.',
    care: 'Jute darkens permanently when wet. Brush dry, spot clean, and never soak.' },

  /* ── Women · Clogs ────────────────────────────────────────────────────── */
  { cat: 'women-clogs', name: 'Nella moulded clog', code: 'W801', color: 'Lilac', family: 'pink',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 899, released: '2026-03-22',
    note: 'The same moulded shell as the men’s Cove on a narrower footbed, in colours the men’s range does not run to.' },
  { cat: 'women-clogs', name: 'Fern lined clog', code: 'W804', color: 'Sage', family: 'green',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 999, released: '2026-08-04',
    note: 'Removable fleece liner, pivoting heel strap. Washable in full, liner included.' },

  /* ── Women · Slider ──────────────────────────────────────────────────── */
  { cat: 'women-slider', name: 'Halo padded slider', code: 'W901', color: 'Black', family: 'black',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 749, released: '2026-04-01',
    note: 'A quilted band over a deep footbed. Runs true to size, unlike most sliders.' },
  { cat: 'women-slider', name: 'Dune slider', code: 'W904', color: 'Sand', family: 'tan',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 749, released: '2026-06-28',
    note: 'A flat band and a lower profile than the Halo, for wearing with something other than shorts.' },

  /* ── Women · Flip flop ───────────────────────────────────────────────── */
  { cat: 'women-flip-flop', name: 'Lagoon thong', code: 'WF01', color: 'Rose', family: 'pink',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 499, released: '2026-03-08',
    note: 'A soft EVA post that does not cut between the toes on the first wear.' },
  { cat: 'women-flip-flop', name: 'Palm braided thong', code: 'WF04', color: 'Gold', family: 'metallic',
    upper: 'synthetic', sole: 'eva', construction: 'moulded', price: 699, released: '2026-05-30',
    note: 'A braided metallic strap on a plain footbed. The only pair in the range that could pass for a sandal.' },

  /* ── Kids · Shoes ─────────────────────────────────────────────────────── */
  { cat: 'kids-shoes', name: 'Scholar school shoe', code: 'K101', color: 'Black', family: 'black',
    upper: 'synthetic', sole: 'pu', construction: 'direct_injection', price: 1099, released: '2026-05-16',
    note: 'Sole injected onto the upper, so there is no bond line for a six-year-old to find. Wipes clean with a damp cloth.' },
  { cat: 'kids-shoes', name: 'Bramble velcro shoe', code: 'K104', color: 'Brown', family: 'brown',
    upper: 'pu_leather', sole: 'tpr', construction: 'cemented', price: 999, mrp: 1249, released: '2026-06-08',
    note: 'One wide hook-and-loop strap a child can work unaided, and a rounded toe bumper.' },

  /* ── Kids · Sandals ───────────────────────────────────────────────────── */
  { cat: 'kids-sandals', name: 'Rockpool strap sandal', code: 'K201', color: 'Navy', family: 'blue',
    upper: 'synthetic', sole: 'eva', construction: 'moulded', price: 699, released: '2026-04-12',
    note: 'A closed toe and a closed heel with three adjustable straps. Meant for water and rocks in the same afternoon.' },
  { cat: 'kids-sandals', name: 'Meadow buckle sandal', code: 'K204', color: 'Tan', family: 'tan',
    upper: 'pu_leather', sole: 'tpr', construction: 'cemented', price: 899, released: '2026-05-26',
    note: 'Two buckles set on elastic, so they fasten like a buckle and go on like a slip-on.' },

  /* ── Kids · Ballerina ─────────────────────────────────────────────────── */
  { cat: 'kids-ballerina', name: 'Pippin ballerina', code: 'K301', color: 'Pink', family: 'pink',
    upper: 'synthetic', sole: 'tpr', construction: 'cemented', price: 799, released: '2026-03-26',
    note: 'An elastic topline so it stays on while running, which is what separates a child’s ballerina from an adult’s.' },
  { cat: 'kids-ballerina', name: 'Dot glitter ballerina', code: 'K304', color: 'Silver', family: 'metallic',
    upper: 'synthetic', sole: 'tpr', construction: 'cemented', price: 899, released: '2026-07-06',
    note: 'Bonded glitter rather than loose, so it stays on the shoe and off the floor.' },

  /* ── Kids · Heels ─────────────────────────────────────────────────────── */
  { cat: 'kids-heels', name: 'Petal party heel', code: 'K401', color: 'Pink', family: 'pink',
    upper: 'synthetic', sole: 'tpr', construction: 'cemented', price: 999, released: '2026-04-20',
    note: 'A 25mm block heel and an ankle strap. High enough to feel grown up, low enough to walk in.' },
  { cat: 'kids-heels', name: 'Twinkle low heel', code: 'K404', color: 'White', family: 'white',
    upper: 'synthetic', sole: 'tpr', construction: 'cemented', price: 949, released: '2026-06-16',
    note: 'A 20mm heel with a buckled strap. The lowest heel we make and the one we recommend first.' },

  /* ── Kids · Clogs ─────────────────────────────────────────────────────── */
  { cat: 'kids-clogs', name: 'Puddle clog', code: 'K501', color: 'Bright blue', family: 'blue',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 599, released: '2026-03-02',
    note: 'Injected EVA with a pivoting strap. The only footwear that survives a monsoon playground.' },
  { cat: 'kids-clogs', name: 'Sprout clog', code: 'K504', color: 'Leaf green', family: 'green',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 599, released: '2026-06-20',
    note: 'The Puddle in green, with a wider vent pattern across the toe.' },

  /* ── Kids · Slider ────────────────────────────────────────────────────── */
  { cat: 'kids-slider', name: 'Bounce slider', code: 'K601', color: 'Blue', family: 'blue',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 499, released: '2026-04-24',
    note: 'One band, no fastening, nothing to lose. Textured footbed so it does not slip wet.' },
  { cat: 'kids-slider', name: 'Comet slider', code: 'K604', color: 'Black', family: 'black',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 499, released: '2026-07-12',
    note: 'The Bounce in black, which is the colour that survives a school corridor.' },

  /* ── Kids · Flip flop ─────────────────────────────────────────────────── */
  { cat: 'kids-flip-flop', name: 'Splash thong', code: 'K701', color: 'Yellow', family: 'yellow',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 349, released: '2026-03-16',
    note: 'A soft post and a shallow footbed, sized for small feet rather than scaled down from an adult pair.' },
  { cat: 'kids-flip-flop', name: 'Ripple thong', code: 'K704', color: 'Red', family: 'red',
    upper: 'rubber', sole: 'rubber', construction: 'moulded', price: 399, released: '2026-05-04',
    note: 'Solid rubber, which is heavier than EVA and lasts about three times as long.' },

  /* ── Sports · Running ─────────────────────────────────────────────────── */
  { cat: 'sports-running-shoes', name: 'Meridian runner', code: 'R101', color: 'Cobalt', family: 'blue',
    upper: 'mesh', sole: 'phylon', construction: 'strobel', price: 2799, released: '2026-06-26',
    note: 'A 28mm heel and 20mm forefoot — an 8mm drop, which suits most people running on road for the first time.' },
  { cat: 'sports-running-shoes', name: 'Tempo lightweight runner', code: 'R104', color: 'Black', family: 'black',
    upper: 'knit_textile', sole: 'eva', construction: 'strobel', price: 2499, mrp: 2999, released: '2026-07-30',
    note: 'A 4mm drop and 210 grams. Less shoe under the heel, which is the point and also the risk.' },

  /* ── Sports · Walking ─────────────────────────────────────────────────── */
  { cat: 'sports-walking-shoes', name: 'Causeway walker', code: 'R201', color: 'Grey', family: 'grey',
    upper: 'mesh', sole: 'pu', construction: 'direct_injection', price: 1999, released: '2026-05-10',
    note: 'A firmer PU midsole than a runner, because walking loads the heel for longer and a soft foam bottoms out.' },
  { cat: 'sports-walking-shoes', name: 'Stride cushioned walker', code: 'R204', color: 'White', family: 'white',
    upper: 'synthetic', sole: 'phylon', construction: 'strobel', price: 2199, released: '2026-06-18',
    note: 'A rocker profile through the forefoot that rolls the step forward. Odd for the first kilometre, then not.' },

  /* ── Sports · Activewear ──────────────────────────────────────────────── */
  { cat: 'sports-activewear', name: 'Circuit trainer', code: 'R301', color: 'Black', family: 'black',
    upper: 'mesh', sole: 'phylon', construction: 'strobel', price: 2599, released: '2026-04-18',
    note: 'A flat, wide platform with a firm heel — built for lifting and lateral work, not road miles.' },
  { cat: 'sports-activewear', name: 'Anchor gym shoe', code: 'R304', color: 'Red', family: 'red',
    upper: 'synthetic', sole: 'rubber', construction: 'cemented', price: 1899, released: '2026-07-22',
    note: 'A gum rubber outsole that grips a wooden floor, and a low collar that leaves the ankle free.' },

  /* ── Sports · Sandals ─────────────────────────────────────────────────── */
  { cat: 'sports-sandals', name: 'Terrain sports sandal', code: 'R401', color: 'Black', family: 'black',
    upper: 'synthetic', sole: 'eva', construction: 'moulded', price: 1299, released: '2026-05-18',
    note: 'Three points of adjustment and a lugged outsole. Dries without hardening, which cheap webbing does not.' },
  { cat: 'sports-sandals', name: 'Current water sandal', code: 'R404', color: 'Slate', family: 'grey',
    upper: 'synthetic', sole: 'eva', construction: 'moulded', price: 1199, released: '2026-06-22',
    note: 'A closed toe bumper and drainage ports through the footbed. Made to be worn in water rather than near it.' },

  /* ── Sports · Flip flop ───────────────────────────────────────────────── */
  { cat: 'sports-flip-flop', name: 'Recovery thong', code: 'R501', color: 'Black', family: 'black',
    upper: 'eva', sole: 'eva', construction: 'moulded', price: 599, released: '2026-04-14',
    note: 'A 30mm footbed with a deep arch. For after the run, when a flat sole is the last thing you want.' },
  { cat: 'sports-flip-flop', name: 'Tide thong', code: 'R504', color: 'Deep blue', family: 'blue',
    upper: 'rubber', sole: 'rubber', construction: 'moulded', price: 549, released: '2026-07-04',
    note: 'Solid rubber for poolside and changing rooms, where EVA goes slick.' },
];
