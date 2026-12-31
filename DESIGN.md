# ELR visual system

Source: [Official public ELR Polyclinic website](https://elrpolycliniccom.vercel.app/) inspected December 31, 2026, including the homepage screenshot and published [stylesheet](https://elrpolycliniccom.vercel.app/assets/main-CWYGWEUU.css).

## Observed design tokens

| Role | Light | Dark |
| --- | --- | --- |
| Brand accent / action | #BB2118 | #FF8981 |
| Heading / ink | #160E45 | #F6F4FF |
| Body text | #504E65 | #C7C8DF |
| Surface | #FFFFFF | #1D1E39 |
| Page background | #FBFAFF (website theme-color) | #111226 |
| Border | #E2E1EA | #3B3D5C |
| Wash / subtle surfaces | #F2F2FA | #282A48 |
| Hover | #E7E6F6 | #38395B |
| Focus | #6552BB | #C0B4FF |
| Success | #12684C | #90E9C6 |

Official homepage uses DM Sans Variable, navy/red headlines, pale lavender hero background, white 24px cards and pill-shaped action buttons. Dark colors are copied from the published CSS rather than guessed. The management gradient and geometry are adapted to administrative forms and responsive layouts.

## Assets

- Official [wordmark SVG](https://elrpolycliniccom.vercel.app/assets/logo.svg), stored locally as `elr-logo.svg`.
- Official [icon SVG](https://elrpolycliniccom.vercel.app/assets/icon.svg), stored locally as `elr-icon.svg`.
- Website DM Sans variable Latin and Latin-extended WOFF2 subsets, stored locally with SIL Open Font License in `assets/fonts`. The extended subset covers ₹; other characters can use system fallback.

## Workspace adaptation

- Official wordmark on header and receipt, including downloadable PDF; original SVG is not modified. White logo plate in dark mode ensures the actual navy/red mark remains legible.
- Red primary actions, pill secondary controls, lavender background, navy/white dark-mode surfaces and accessible focus. Clinical marketing imagery and the original website are untouched.
- Dense forms, reports, workforce and receipts stay functional. Receipt paper remains white and PDF uses the logo and original red/navy colors irrespective of the workspace theme.
- Desktop sidebar, tablet icon rail, phone bottom navigation; touch-size controls, reduced-motion and no external font or asset requests.

Public sample workspace only; do not enter real patient records.
