# Prompts for the site pattern (Google Gemini)

The pattern ships as a small **SVG tile**, not as Gemini's picture. Gemini gives us a concept tile; the concept is then
redrawn as SVG (by Gemini in Prompt 3, or by Claude). Nusantara Academy went the same way: its painted art was replaced
by hand-drawn SVG tiles, because a raster pattern is heavy, blurs when scaled, and can't be recoloured.

## What the pattern is for

- **Job:** quiet structure in places that would otherwise be empty. It is texture, never content.
- **Where:** at most three places for the signature lattice (one side of the home hero, the band between Work and Lab,
  share/OG images). The folio marks can also go in the hero field, the mobile hero band, CV and OG headers, the 404 page
  and empty states, and private-project covers.
- **Never** behind text, prose, metrics or screenshots, and never in case studies. No gradient fades.
- **Colours (Kertas palette):** lines ink `#111416` on paper `#F3F3F0`. The tile itself is just two flat colours. The site
  applies it as a CSS mask tinted with `currentColor` at 5–6% on paper (5% on the dark band, 12% on private covers), so the
  tile must contain no grey, shading or texture.
- **Why SVG:** under 1 KB, sharp at every size and density, recolours through `currentColor`, and tiles exactly.

**How to use:**
1. Folio marks (Prompt 1) are the default and are already drawn below. Use the prompt only if you want variations.
2. The walasuji lattice (Prompt 2) is optional. Use it **only if you have a personal connection to Bugis-Makassar
   heritage**. If not, use the fallback prompt instead.
3. Open one new Gemini chat per pattern. Paste the prompt, pick a variation, then paste Prompt 3 **in the same chat**.
4. If something comes back wrong, paste a line from *Quick fixes* into the same chat. A new chat loses the style.

---

## Prompt 1: folio marks (the default pattern)

The four corner brackets of the AFM mark (`public/images/brand/logo-mark.svg`), read as a printer's crop and
registration marks. It is simple enough to draw by hand, and this is the reference tile (424 bytes, 240×240, stroke
1.25, `currentColor`; it has been rendered 3×3 and checked to tile seamlessly with an even rhythm across the seams):

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240" fill="none" stroke="currentColor" stroke-width="1.25"><path d="M10 22V10h12M98 10h12v12M10 98v12h12M98 110h12v-12M10 142V130h12M98 130h12v12M10 218v12h12M98 230h12v-12M130 22V10h12M218 10h12v12M130 98v12h12M218 110h12v-12M130 142V130h12M218 130h12v12M130 218v12h12M218 230h12v-12M60 44v32M44 60h32"/><circle cx="60" cy="60" r="7"/></svg>
```

Geometry: four 120 px cells, each with four 12 px L-brackets set 10 px in from its corners, and one registration
target (a circle of radius 7 with a 32 px cross) in one cell out of the four. Save it as
`public/images/patterns/folio.svg`. For variations, paste this:

```
The background is one flat, even off-white paper colour #F3F3F0, filling the whole square from edge to edge, in all four corners and along all four edges.

Create one seamless repeating pattern tile, square, 2048 by 2048 pixels, drawn as flat vector line art that I will later redraw as SVG. The idea is printer's crop marks and registration marks, as they appear in the margins of a printed proof. The square is divided into an invisible grid of 4 by 4 equal cells; no grid lines are drawn. Near each corner of every cell sits one small right-angled corner bracket, shaped like the letter L, with both arms the same short length (about one tenth of the cell width) and its corner pointing outward toward the cell's corner, set slightly in from it. In one cell out of every four, at the centre of that cell, there is a small registration target: a small open circle with a thin plus-shaped cross through it, the cross a little longer than the circle is wide. All lines have the same thin hairline stroke in flat dark ink #111416, with square ends. No fills.

The left and right edges match exactly, and so do the top and bottom edges, so the tile repeats with no visible seam. Nothing is cut off at the edges. Seen straight on and flat: no shading, gradient, texture, paper grain, glow, shadow, perspective or 3D. No border, frame, mockup or second colour. Show me 4 variations that differ only in the bracket length and the spacing of the registration targets.

There is no writing anywhere in the picture: no letters, words, labels, numbers, captions or signatures. The background is one flat, even off-white #F3F3F0 everywhere the lines do not cover.
```

---

## Prompt 2: the signature lattice (walasuji, optional)

**Use this only if you confirm a personal connection to Bugis-Makassar heritage.** Walasuji is the bamboo lattice fence
of South Sulawesi raised at weddings and rites; its rhombus cell is *sulapa' eppa'* ("four sides"). Notes so it stays
respectful:

- Keep it abstract: a woven lattice, nothing more. No Lontara letters, no motifs added on top.
- Don't call it sacred anywhere on the site, and never pair it with religious symbols.
- Credit it in one line in DESIGN.md and on the About page (what it is and where it comes from).
- Signature only: three places at most, never in case studies.

```
The background is one flat, even off-white paper colour #F3F3F0, filling the whole square from edge to edge, in all four corners and along all four edges.

Create one seamless repeating pattern tile, square, 2048 by 2048 pixels, drawn as flat vector line art that I will later redraw as SVG. The subject is an abstract woven lattice inspired by the Bugis walasuji bamboo fence and its sulapa eppa rhombus. Thin flat bamboo strips run diagonally at exactly 45 degrees in both directions, crossing each other at right angles and forming a regular grid of rhombus (diamond) cells. Exactly 6 rhombus cells fit across the width of the tile and 6 down its height. Each strip is drawn as two parallel lines close together, the gap between them about a twentieth of a cell. At every crossing one strip passes over the other: the strip underneath is interrupted by a small clean gap on both sides of the strip on top, and the over and under alternate at each crossing along a strip, like real weaving. Every third crossing may carry one tiny open square, centred on the crossing; keep it optional and very small. All lines have the same thin hairline stroke in flat dark ink #111416. No fills.

The left and right edges match exactly, and so do the top and bottom edges, so the tile repeats with no visible seam; strips that leave one edge come back in at the opposite edge in the same place. Seen straight on and flat: no shading, gradient, texture, bamboo grain, paper grain, glow, shadow, perspective or 3D. No flowers, dots, batik, script, letters, people, animals, religious symbols, border, frame, mockup or second colour. Show me 4 variations that differ only in the width of the strips and whether the tiny squares are present.

There is no writing anywhere in the picture: no letters, words, labels, numbers, captions or signatures. The background is one flat, even off-white #F3F3F0 everywhere the lines do not cover.
```

Keep the variation whose crossings sit on an even, regular grid and whose over-under is easy to follow.

---

## Fallback: a culture-neutral lattice (if heritage is not confirmed)

Same structure and the same Prompt 3 afterwards, but with no cultural source: a plain woven grid in the spirit of a
draughtsman's cross-hatch.

```
The background is one flat, even off-white paper colour #F3F3F0, filling the whole square from edge to edge, in all four corners and along all four edges.

Create one seamless repeating pattern tile, square, 2048 by 2048 pixels, drawn as flat vector line art that I will later redraw as SVG. The subject is a simple, quiet woven grid, like thin ribbons laid across each other on a drafting table. Straight ribbons run diagonally at exactly 45 degrees in both directions, crossing at right angles and forming a regular grid of diamond cells, exactly 6 cells across the width and 6 down the height. Each ribbon is drawn as two parallel lines close together. At each crossing one ribbon passes over the other, the one underneath interrupted by a small clean gap, alternating over and under along each ribbon. All lines have the same thin hairline stroke in flat dark ink #111416. No fills, no ornaments of any kind.

The left and right edges match exactly, and so do the top and bottom edges, so the tile repeats with no visible seam. Seen straight on and flat: no shading, gradient, texture, grain, glow, shadow, perspective or 3D. No flowers, dots, script, letters, symbols, border, frame, mockup or second colour. Show me 4 variations that differ only in the ribbon width and the size of the gaps.

There is no writing anywhere in the picture: no letters, words, labels, numbers, captions or signatures. The background is one flat, even off-white #F3F3F0 everywhere the lines do not cover.
```

---

## Prompt 3: redraw the chosen tile as SVG (same chat)

```
Thank you. I choose variation [number]. Now redraw its smallest repeating unit as SVG code, not as a picture. Rules:
- viewBox="0 0 64 64", with width="64" height="64". The 64 by 64 square is the smallest unit that repeats, including the alternation of over and under, so it may hold one or two diamond cells.
- Integer coordinates only.
- At most 4 path elements. Stroke only: fill="none", stroke="currentColor", stroke-width="1.2", stroke-linecap="butt".
- No transform, filter, mask, clipPath, gradient, style block, text, image, embedded raster, comment or metadata.
- The whole file is 1 KB or less.
- Seamless: every line that leaves one edge re-enters at the same position on the opposite edge, and the over-under gaps are drawn as separate line segments, not by covering lines with background shapes.
Reply with only the SVG code in one code block, then render the same SVG repeated 3 by 3 so I can check the seams.
```

If Gemini's SVG breaks a rule, don't fight it: drop the chosen PNG in the repo and ask Claude to redraw it.

---

## Checklist before handing files over

- [ ] Two flat colours only: `#111416` lines on `#F3F3F0`. No grey, shadow, grain or gradient.
- [ ] No letters, numbers, script or symbols anywhere in the tile.
- [ ] Repeated 3×3, there is no visible seam, doubled line or jump at the edges.
- [ ] The lattice (if used) is 45°, two lines per strip, over-under alternating, about 6 cells across.
- [ ] The SVG: 64×64 viewBox (240×240 for folio), integer coordinates, ≤4 paths, `currentColor`, ≤1 KB, no transforms.
- [ ] Walasuji only if heritage is confirmed; the credit line is noted for DESIGN.md and About.

## Where to drop the files

- Raw Gemini PNGs (all 4 variations, keep the chosen one's number in the name): `design/pattern/` in the repo, e.g.
  `design/pattern/walasuji-v3.png`.
- The final SVG: `public/images/patterns/<name>.svg`, e.g. `folio.svg`, `walasuji.svg` or `lattice.svg`.

Then tell Claude **"pattern files are in place"**. Claude checks the SVG, tiles it, wires it in as a CSS mask in the
allowed places, and adds the credit line if it is the walasuji lattice.

---

## Quick fixes (paste into the same chat)

- Words or numbers appeared: *"Please draw the same tile again with no writing of any kind: remove every letter, number and label. Everything else stays the same."*
- Grey, shading or grain: *"Same tile, but only two flat colours: lines #111416 on a flat #F3F3F0 background. No grey, shadow, texture or grain anywhere."*
- A border, frame or mockup: *"Same tile, edge to edge: no border, frame, margin, card or mockup. The pattern touches all four edges."*
- A seam when repeated: *"Same tile, but the left edge must match the right edge and the top must match the bottom exactly, so it repeats with no visible seam."*
- Wrong angle or uneven cells: *"Same tile, but the strips run at exactly 45 degrees and the diamond cells are all the same size, exactly 6 across."*
- Single lines instead of strips: *"Same tile, but draw each strip as two parallel lines close together."*
- No over-under: *"Same tile, but at each crossing the strip underneath has a small clean gap on both sides of the strip on top, alternating over and under along each strip."*
- Ornaments crept in (flowers, dots, batik, script): *"Same lattice with nothing added: remove every flower, dot, ornament and symbol."*
- Perspective or 3D bamboo: *"Same tile seen straight on and perfectly flat: no perspective, depth, bamboo grain or 3D."*
- SVG too big or uses transforms: *"Rewrite the SVG with integer coordinates, at most 4 paths, no transform, no style block, and under 1 KB."*
