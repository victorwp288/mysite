# victorwp.com

Personal portfolio and public résumé for Victor Wejergang Petersen.

The site uses static HTML, CSS and JavaScript. No build or package install is required to serve it. Projects, work history, contact information and the PDF download work without JavaScript. IBM Plex Sans and IBM Plex Mono are served locally under the SIL Open Font License (see `assets/fonts/`).

## Local preview

Run this command from the project root and visit `http://127.0.0.1:3000`.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

## Pages

- `index.html` presents selected work, experience, the author profile and contact options.
- `agent-evaluation.html` walks through three checks on a public example, separate from the internal PowerPoint trial.
- `weiss-schwarz.html` documents the fixed-deck evaluation and links to the source data, benchmark and code.
- `cv.html` provides the résumé, print view and a downloadable one-page `victor-petersen-cv.pdf`.
- `resume.txt` and `resume.json` provide plain text and structured versions.

## Design and interaction

- `styles.css` provides shared typography, layout and controls. The case study uses `case.css` and the résumé uses `cv.css` for screen and A4 printing.
- `wave.js` schedules canvas frames in `wave-worker.js`. The three shapes blend automatically, holding for eight seconds and transitioning for four. Motion pauses offscreen and in background tabs. Reduced motion uses a still image. The static fallback is `assets/wave.webp`.
- `script.js` handles the menu, email copy, print button and scroll accents. Work history and project descriptions use native HTML disclosures.

## Interactive work and sources

The site has no model server or third-party map service. All demonstrations use local assets from `assets/lab/`. Serve them over HTTP for the JSON requests. The fallback pages include the research figures, project descriptions and download links.

- **Weiss Schwarz.** `studio.js` plays recorded decisions. `seats.js` displays results from the 256 pairs. In `match.json`, each step contains the acting seat and action ID. The labels use the [weiss-sim 1.2.0](https://pypi.org/project/weiss-sim/1.2.0/) decoder with human-readable one-based card and slot numbers. The 512 characters in `outcomes` alternate the selected agent's seat in each pair. The source is the [targeted evaluation against B1 NoLeague](https://github.com/victorwp288/weiss_schwarz_rl/blob/736471f0705fe14ddc0cc545331789d1d0ba3f9f/runs/main_champion_hardneg_interp_u10_repair_a015_20260517/eval/targeted_confirm256_b0_b4/matchups/00_main_interp_repair_a015__vs__02_b1_noleague_baseline/episodes.jsonl). [Replay 0091f4a7536bc656](https://github.com/victorwp288/weiss_schwarz_rl/blob/736471f0705fe14ddc0cc545331789d1d0ba3f9f/runs/main_champion_hardneg_interp_u10_repair_a015_20260517/replays/bundles/replay_0091f4a7536bc656.zip) matches episode index 318 on run ID, seed, episode key, 147 steps and 31 passes. The selected agent is seat 0 in that replay. Card backs illustrate the acting seat. No hidden game state is reconstructed.
- **Relay.** The four-step illustrated walkthrough uses local UI states and depicts two simulated households. It runs no protocol code and makes no hardware claims. The walkthrough never sends a message.
- **Skriveværksted.** Three hand-written editing samples demonstrate changes to numbers, uncertainty and responsibility. They are separate from the 18 evaluation passages in the private project. There is no model running in the portfolio.
- **More projects.** The public code links and the pixel evaluation samples are available in the expandable list. Private projects have no repository links.
- **Applied AI.** The downloadable PowerPoint is a separate three-slide example using the public evaluation above. Keep the HTML slide previews and the native PowerPoint table in sync.

## Updating

Keep career facts, contact details, project links and JSON-LD synchronized across pages and résumé formats. When changing the canonical domain, update the metadata, sitemap, robots file and linked documents. Refresh the social image after major hero changes.

To regenerate the PDF, leave the local preview running on port 3000 and run `python3 scripts/export_cv.py` in another terminal. This optional export requires Python Playwright and Chromium. Inspect the page and check links before distributing the PDF.

Check desktop and mobile layouts, keyboard navigation, disabled JavaScript, automatic transitions and reduced motion before release.

Run `python3 scripts/check_evidence.py` after updating research data or the slide deck. It checks the replay records, paired results, résumé figures and editable table using the Python standard library.

The profile has a visible project list with matching structured data. The live pages use absolute canonical URLs under https://victorwp.com/. The separate standalone preview is deliberately excluded from indexing. After changing any of the copy, run both Python checks and repeat the one-page PDF export.
