# Portfolio intake

How a project's facts get from its own repository onto this site.

```
project repo                           afmstudio
────────────                           ─────────
paste EXPORT_PROMPT.md  ──writes──▶  content/projects/<slug>/PORTFOLIO_CONTEXT.md
                                              │
                                  npm run check:context -- <slug>   (validates, blocks secrets)
                                              │
                                  /portfolio-intake <slug>          (.claude/skills/portfolio-intake)
                                              │
                                  meta.json · en.mdx · id.mdx        (VOICE.md rules, lint:voice)
                                              │
                                  one commit per project
```

| File | Role |
| --- | --- |
| `EXPORT_PROMPT.md` | The prompt to paste in each project repo. Also the spec of schema `portfolio-context/v3` (v2 still validates). |
| `EXAMPLE.md` | A valid v2 context (v3 adds topics, repos and the screens table) (Pola Hujan), for reference and for testing the validator. |
| `../../scripts/check-context.mjs` | Validates a context: frontmatter, sections, outcome sources, secrets. `--pending` lists contexts not yet taken in. |
| `../../scripts/check-intake.mjs` | Cross-checks the written case study against the fact sheet: unsourced numbers, next steps outside section 6, launch dates, status words, hostnames. |
| `../../.claude/skills/portfolio-intake/SKILL.md` | The receptor: step-by-step mapping from context to site files, checks, and commit. |
| `../../VOICE.md` | How the copy reads. |
| `template/` | A v2 `meta.json` and VOICE.md-shaped `en.mdx`/`id.mdx` skeleton for a new project. |
| `../../scripts/media.mjs` | `npm run media -- <slug>`: turns `_incoming/` captures into screens, thumbs, icon, clip and `og-hero.jpg`. Local only. |
| `../../scripts/check-content.mjs` | Runs before every build: manifest v2 values, captions, thumbs, repos, topics, privacy sign-off, `showcase.json`. |

## Commands

- `npm run check:context -- <slug>` — validate one context.
- `node scripts/check-context.mjs --pending` — list contexts newer than their last intake.
- `node scripts/check-context.mjs --file <path>` — validate any file.
- `npm run check:intake -- <slug>` — cross-check the case study against its fact sheet (run before committing an intake).
- In Claude Code: `/portfolio-intake <slug>`, or `/portfolio-intake` for all pending.

## Changing the format

Edit `EXPORT_PROMPT.md`, `check-context.mjs` and the skill together, and bump
the schema version in all three. Old contexts then fail validation with a
"re-export" message instead of being misread.

## What the owner hands over for a new project

See `docs/redesign/OWNER-INPUTS.md`, part B. In short: `PORTFOLIO_CONTEXT.md`
(v3, passing `npm run check:context -- <slug>`), 4–8 desktop PNGs at 2560×1600
and, for phone-first products, 2–4 mobile PNGs at 780×1688, named
`NN-what-it-shows.png`, in `content/projects/<slug>/_incoming/`; optionally an
icon (≥ 256 px) and a 6–10 s clip. Then `/portfolio-intake <slug>`.

## Asset sizes

| File | Size | Budget |
| --- | --- | --- |
| `icon.webp` | 128×128 | 12 KB |
| `thumb.webp` / `thumb-sm.webp` / `thumb-lg.webp` | 800×450 / 240×135 / 960×540 | 48 / 12 / 60 KB |
| `screens/<name>.webp` | desktop ≤ 1600 wide; mobile 780×≤ 1800 | 180 / 120 KB |
| `screens/<name>.thumb.webp` | 800×450 / 360×780 | 48 / 30 KB |
| `preview.mp4` + `preview.poster.webp` | 960×540, ≤ 10 s, no audio | 800 / 60 KB |
| `content/projects/<slug>/og-hero.jpg` | 960×540 | 90 KB |

`scripts/check-assets.mjs` fails the build on any of these.
