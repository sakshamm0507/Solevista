import type { ImageRole, Product } from '../data/types.ts';

/* ============================================================================
   Generated plates. These stand in until real photography lands in
   public/photography/<SKU>/ — see that folder's README.

   They are deliberately line-only and honest: a plate tone, a hairline
   silhouette and the angle name. They never pretend to be a product photo, and
   they hold the exact 4:5 / 1:1 crops so nothing shifts when real files arrive.
   ========================================================================= */

const PLATE = ['#F0EBE3', '#EDE8E0', '#E8E2D8'];
const INK = '#211D1A';
const INK_SECONDARY = '#6E665C';

/* One plate tone per department — never mixed within a department. */
const DEPARTMENT_PLATE: Record<string, number> = {
  men: 0, women: 1, kids: 2, sports: 1,
};

/* Provisional only. Real swatches are 48px crops of the grain macro,
   photographed under the same key. No hex can represent shell cordovan. */
const PROVISIONAL_LEATHER: Record<string, [string, string]> = {
  black:    ['#2A2522', '#171310'],
  brown:    ['#5C3B26', '#3E2717'],
  tan:      ['#A0602F', '#7A431E'],
  oxblood:  ['#6E2B26', '#4A1A18'],
  grey:     ['#6F6B66', '#4E4A46'],
  white:    ['#E6DED2', '#CFC3B2'],
  blue:     ['#2E4A6B', '#1B2F47'],
  green:    ['#3E5340', '#26361F'],
  red:      ['#8A3128', '#5E1E18'],
  pink:     ['#C08A92', '#9A626C'],
  yellow:   ['#C8A03C', '#9A7622'],
  metallic: ['#B9AE96', '#8E836B'],
  multi:    ['#8B7F72', '#5E544A'],
};

export const ROLE_CAPTION: Record<ImageRole, string> = {
  three_quarter_outer: 'Three-quarter, outer',
  profile_outer: 'Profile, outer',
  top_down_pair: 'Top-down, pair',
  heel_counter: 'Heel and counter',
  sole_flat: 'Sole, flat',
  welt_macro: 'Welt and stitch',
  grain_macro: 'Leather grain',
  on_foot: 'On foot',
};

/* Drawn in a fixed 410 x 420 box, ground line at y = 322. */
const BOX_W = 410;
const BOX_H = 420;

/* Shared dress-shoe side profile, so the profile, three-quarter and on-foot
   plates are unmistakably the same shoe from different angles. */
/* Attributes are composed here rather than overridden at the call site: a
   duplicate `opacity` is legal in HTML but makes an SVG unparseable when it is
   loaded through <img>, and the image then has no intrinsic size at all. */
function pen(opacity = 0.46, width = 1.5): string {
  return `fill="none" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"`;
}

function sideProfile(stroke: string): string {
  return `
    <path ${stroke} d="M26 300
      C26 278 42 262 82 252
      C136 238 188 228 230 214
      C256 205 282 202 306 206
      C332 210 350 222 360 238
      C368 252 372 270 372 300"/>
    <path ${stroke} d="M96 250 C104 266 108 284 108 300"/>
    <path ${stroke} d="M230 214 C244 230 252 250 256 268"/>
    <path ${stroke} d="M306 206 C322 212 340 218 356 227"/>
    <path ${stroke} d="M20 300 L336 300 L336 314 L26 314 C20 314 17 309 20 300 Z"/>
    <path ${stroke} d="M326 300 L384 300 L384 320 L326 320 Z"/>
    <path ${stroke} d="M327 313 L383 313"/>`;
}

function silhouette(role: ImageRole): string {
  const s = pen();
  const faint = pen(0.32);
  const ground = `<path ${pen(0.22)} d="M14 322 L396 322"/>`;

  switch (role) {
    case 'profile_outer':
      return `${sideProfile(s)}${ground}`;

    case 'three_quarter_outer':
      /* Same profile, plus the near-side welt line and inner topline that a
         three-quarter view reveals. */
      return `
        ${sideProfile(s)}
        <path ${faint} d="M28 306 C110 314 214 316 330 308"/>
        <path ${faint} d="M230 214 C262 222 296 226 330 224"/>
        <path ${faint} d="M330 224 C344 232 352 244 356 258"/>
        ${ground}`;

    case 'top_down_pair': {
      /* Wide forepart, narrow waist, rounded heel — heels together. */
      const shoe = (dx: number, flip: number) => `
        <g transform="translate(${dx} 0) scale(${flip} 1)">
          <path ${s} d="M0 26
            C33 26 51 54 53 97
            C55 131 51 165 45 203
            C40 238 35 267 33 292
            C31 321 20 336 0 336
            C-20 336 -31 321 -33 292
            C-35 267 -40 238 -45 203
            C-51 165 -55 131 -53 97
            C-51 54 -33 26 0 26 Z"/>
          <path ${s} d="M-37 116 C-19 126 19 126 37 116"/>
          <path ${s} d="M0 150
            C22 150 34 172 34 208
            C34 254 26 296 20 316
            C15 332 8 340 0 340
            C-8 340 -15 332 -20 316
            C-26 296 -34 254 -34 208
            C-34 172 -22 150 0 150 Z"/>
          <path ${s} d="M0 150 L0 128"/>
          <path ${s} d="M-24 196 C-10 188 10 188 24 196"/>
        </g>`;
      return `${shoe(118, 1)}${shoe(292, -1)}`;
    }

    case 'heel_counter':
      return `
        <path ${s} d="M136 120
          C136 94 161 78 205 78
          C249 78 274 94 274 120
          L287 274
          C289 292 276 302 251 302
          L159 302
          C134 302 121 292 123 274 Z"/>
        <path ${s} d="M205 78 L205 290"/>
        <path ${s} d="M126 246 L284 246"/>
        <path ${s} d="M121 290 L289 290 L291 316 L119 316 Z"/>
        <path ${s} d="M155 120 C174 132 236 132 255 120"/>
        ${ground}`;

    case 'sole_flat':
      return `
        <path ${s} d="M205 44
          C257 44 283 88 285 154
          C287 196 281 240 275 284
          C269 332 243 368 205 368
          C167 368 141 332 135 284
          C129 240 123 196 125 154
          C127 88 153 44 205 44 Z"/>
        <path ${s} stroke-dasharray="3 6" d="M205 58
          C249 58 271 96 273 156
          C275 196 269 238 263 282
          C258 324 237 354 205 354
          C173 354 152 324 147 282
          C141 238 135 196 137 156
          C139 96 161 58 205 58 Z"/>
        <path ${s} d="M141 248 C169 236 241 236 269 248"/>
        <path ${s} d="M205 248 L205 368"/>`;

    case 'welt_macro':
      return `
        <path ${s} d="M26 124 C118 111 250 109 384 120"/>
        <path ${s} d="M26 162 C118 151 250 149 384 160"/>
        <path ${s} stroke-dasharray="11 13" d="M26 194 C118 184 250 182 384 193"/>
        <path ${s} d="M26 230 C118 220 250 218 384 229"/>
        <path ${s} d="M26 292 C118 283 250 281 384 292"/>
        <g ${pen(0.26)}>
          <path d="M62 162 L53 194 M110 159 L104 191 M158 157 L153 189 M206 156 L204 188
                   M254 156 L254 188 M302 158 L305 190 M350 161 L355 193"/>
        </g>`;

    case 'grain_macro': {
      /* Jittered cell network — full-grain reads as creases, not dots. */
      let seed = 0x2f6e2b1;
      const rnd = () => {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        return seed / 0x7fffffff;
      };
      const COLS = 7;
      const ROWS = 8;
      const step = 380 / COLS;
      const pt = (c: number, r: number) => {
        const x = 14 + c * step + (r % 2) * step * 0.16 + (rnd() - 0.5) * step * 0.62;
        const y = 14 + r * (392 / ROWS) + (rnd() - 0.5) * 30;
        return [x, y] as const;
      };
      const grid = Array.from({ length: ROWS + 1 }, (_, r) =>
        Array.from({ length: COLS + 2 }, (_, c) => pt(c, r)),
      );
      const cells: string[] = [];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS + 1; c++) {
          const a = grid[r][c];
          const b = grid[r][c + 1];
          const d = grid[r + 1][c + 1];
          const e = grid[r + 1][c];
          cells.push(
            `<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)} L${d[0].toFixed(1)} ${d[1].toFixed(1)} L${e[0].toFixed(1)} ${e[1].toFixed(1)} Z"/>`,
          );
        }
      }
      return `<g ${pen(0.26, 1.1)}>${cells.join('')}</g>`;
    }

    case 'on_foot':
      /* Ankle and shin above the same profile, mid-stride. */
      return `
        <path ${s} d="M198 6 C195 70 192 128 194 168 C196 196 206 210 228 216"/>
        <path ${s} d="M286 6 C289 74 292 134 296 190"/>
        <path ${s} d="M228 216 C252 210 276 206 296 204"/>
        ${sideProfile(s)}
        ${ground}`;
  }
}

export function platePlaceholder(product: Product, role: ImageRole): string {
  const square = role === 'welt_macro' || role === 'grain_macro';
  const w = square ? 1400 : 1080;
  const h = square ? 1400 : 1350;
  const tone = PLATE[DEPARTMENT_PLATE[product.department] ?? 0];

  /* Fit the drawing inside the plate with generous air, and lift it slightly
     above centre so the caption block below never crowds it. */
  const scale = Math.min(w / BOX_W, h / BOX_H) * 0.74;
  const tx = (w - BOX_W * scale) / 2;
  const ty = (h - BOX_H * scale) / 2 - h * 0.045;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${escapeXml(ROLE_CAPTION[role])} placeholder plate">
  <rect width="${w}" height="${h}" fill="${tone}"/>
  <g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${scale.toFixed(4)})">
    ${silhouette(role)}
  </g>
  <text x="${w / 2}" y="${h - 68}" text-anchor="middle"
        font-family="Inter, -apple-system, sans-serif" font-size="25" letter-spacing="3.2"
        fill="${INK_SECONDARY}">${escapeXml(ROLE_CAPTION[role])}</text>
  <text x="${w / 2}" y="${h - 30}" text-anchor="middle"
        font-family="Inter, -apple-system, sans-serif" font-size="21" letter-spacing="1.5"
        fill="${INK_SECONDARY}" opacity="0.58">Awaiting photography — ${escapeXml(product.sku)}</text>
</svg>`;
}

export function swatchPlaceholder(product: Product): string {
  const [base, deep] = PROVISIONAL_LEATHER[product.color_family] ?? PROVISIONAL_LEATHER.brown;
  const seed = product.sku;
  const cells = Array.from({ length: 26 }, (_, i) => {
    let h = 2166136261;
    for (const ch of `${seed}${i}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    const n = (h >>> 0);
    const x = n % 96;
    const y = (n >> 7) % 96;
    const r = 4 + ((n >> 14) % 9);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${deep}" opacity="0.30"/>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96" role="img" aria-label="${escapeXml(product.color_name)} leather">
  <rect width="96" height="96" fill="${base}"/>
  ${cells}
  <rect width="96" height="96" fill="none" stroke="${INK}" stroke-opacity="0.14" stroke-width="2"/>
</svg>`;
}

function escapeXml(s: string): string {
  return s.replace(/[<>&'"]/g, (c) =>
    ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!,
  );
}
