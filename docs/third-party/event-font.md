# Suburban Event Sans

The floating damage numbers and sleep letters use a bitmap subset generated
from **Liberation Sans Bold 2.1.5**, not from OpenTTD or OpenGFX assets.
The derived bitmap font is named **Suburban Event Sans**. Liberation, Arimo,
Tinos and Cousine are reserved names of the upstream font software; they are
listed here only to identify its origin and preserve the license notice.

Digitized data copyright (c) 2010 Google Corporation.
Copyright (c) 2012 Red Hat, Inc.

The font data remains under the **SIL Open Font License 1.1**. The complete
upstream copyright notices and license are in `licenses/event-font-OFL-1.1.txt`.
The source font's embedded license metadata also specifies OFL 1.1.

## Reproduction

- Source: https://github.com/liberationfonts/liberation-fonts/releases/tag/2.1.5
- License: https://github.com/liberationfonts/liberation-fonts/blob/2.1.5/LICENSE
- Source file: `LiberationSans-Bold.ttf`, version 2.1.5.
- Source SHA-256: `788abee4c806d660e8aee46689dd8540cd4bb98da03dcc9d171ce3efd99a9173`.
- Included characters: `0123456789-.Zz`.
- Render each character independently with Pillow `ImageFont.truetype(..., 11)`
  and `ImageDraw.text((0, 0), character, fill=255)` into a grayscale image.
- Convert coverage values >= 96 to ink. Retain source rows 2–9, preserving
  a common baseline and two blank rows above lowercase z.
- Retain columns from zero to the larger of the rounded source advance or
  the rightmost ink edge. The renderer reserves one additional pixel between
  glyphs and generates a black shadow one pixel down and right.

Only the small editable bitmap subset is shipped. The TTF is not required
at runtime.
