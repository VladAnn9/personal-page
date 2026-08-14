# vlad ovsiienko — calling card

One screen, no scroll. Next.js (App Router, TypeScript), zero runtime dependencies beyond React.
See `BRIEF.md` for the decision record (the one-effect rule was superseded 2026-08-13 by a
cursor-reactive system).

Everything reacts to the cursor, nothing else moves: `components/Background.tsx` (dot-net that
drifts and bends away from the pointer, accent on the bent parts; clicks send a pulse wave through
it), `components/Portrait.tsx` (face-only crop, depth-parallax head that turns to follow the
pointer — raw WebGL + a baked pseudo-depth map whose green channel is an eye mask so the gaze
leads the turn), `components/Cursor.tsx` (dot-to-ring cursor with magnetic links),
`components/ScrambleName.tsx` (the name resolves from glyph noise on load and on hover),
`components/Signature.tsx` (console easter egg), and the `E` key copies the email
(`components/EmailLink.tsx`). Touch devices get ambient drift and an idle head wander;
`prefers-reduced-motion` gets a fully static page.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build (deploys as-is on Vercel)
```

**Regenerate the portrait asset** (Vision cutout + face landmarks → warm-mono grade → face-only
crop, neck fades to black → composite on `#0a0a0a`; also bakes the depth map with the eye mask):
`swift tools/treat.swift <photo.heic> public/assets/portrait.jpg` (macOS 14+). Keep the ground at
exactly `#0a0a0a` or the portrait rectangle becomes visible against the page. If the output
dimensions change, update the `aspect-ratio` in `app/globals.css` and the `<img>` width/height in
`components/Portrait.tsx`.

**Regenerate the OG card** (`public/og.png`, used by `openGraph.images`): see the bake command in
the comment at the top of `tools/og.html`.

## Still open

- **Domain** — set `metadataBase` in `app/layout.tsx` once chosen so the `og:image` URL is absolute.
