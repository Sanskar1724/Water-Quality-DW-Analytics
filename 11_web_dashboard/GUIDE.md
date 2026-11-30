# Guide: `11_web_dashboard/` (AquaStream website)

## What this folder does, in plain words
It is the **shop window** of the project. All the hard work (cleaning, warehouses, mining) lives in the other folders; this folder turns the results into one good-looking web page that anyone can open on a phone or laptop, with no Python, Docker or database needed.

Think of it like a museum: the other folders are the workshop, this is the gallery where the finished pieces are displayed.

## What's inside
| File / folder | What it is |
|---|---|
| `scripts/build_data.py` | Reads the project's result tables and the analytical mart, writes small JSON files to `public/data/` |
| `public/data/*.json` | The numbers the website shows (≈ 0.9 MB total) |
| `src/App.jsx` | The page: puts all sections in order |
| `src/components/` | One file per section (Hero, Problem, Pipeline, Explorer, Map, Warehouses, Cleaning, Mining) plus shared pieces (`ui.jsx`) and the animated water background |
| `src/styles.css` | Colours, layout, water theme |
| `vercel.json` | Tells Vercel how to build and publish the site |

## Terms used, explained simply
| Term | Everyday example | How it is used here |
|---|---|---|
| **React** | Lego blocks: build a page from small reusable pieces | Each section is one React "component" |
| **Vite** | A fast oven that bakes the raw code into a finished page | `npm run build` makes the `dist/` folder |
| **Static JSON** | A printed price list instead of calling the shop each time | The site reads fixed result files, so it needs no server or database |
| **Vercel** | Free shelf space on the internet | Hosts the built site and gives it a public link |
| **Replay / simulation** | Watching a recorded match instead of the live one | The "live" stream replays real December 2025 events in the browser |
| **Count-up, gauges, map** | A car dashboard's dials | Make the results easy to understand at a glance |

## How it is used
1. `npm install` once, then `npm run dev` to view it locally.
2. Re-run `scripts/build_data.py` only if the project results change.
3. Deploy on Vercel with Root Directory `11_web_dashboard` (steps in `README.md`).

## Impact
Examiners and non-technical viewers can see the problem, the method and the answers in about 3 minutes, and click through every result themselves.
