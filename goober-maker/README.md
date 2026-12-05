# Goober Maker

Random fuzzy goobers you can recolor, accessorize, save, and share as JSON.
Plain HTML + JavaScript (ES modules), no framework.

## Scripts

| Script | What it does |
| --- | --- |
| `npm start` | Local server at http://localhost:5173 |
| `npm run lint` | ESLint |
| `npm run format` | Prettier check (`format:fix` rewrites files) |
| `npm test` | Unit tests with Node's built-in runner |
| `npm run coverage` | Tests with an 80% line-coverage threshold |
| `npm run build` | Copies the site into `dist/` for deployment |

## Layout

- `src/model.js`: `Goober`, `Accessory`, validation (`fromJSON` never trusts input)
- `src/factory.js`, `src/rng.js`: seeded random goobers
- `src/render.js`: Goober to SVG string
- `src/main.js`: UI, localStorage cache, JSON upload/download
- `test/`: unit tests (no browser needed)

## CI/CD suggestion

CI: `npm ci`, `lint`, `format`, `coverage`, `build`. CD: deploy `dist/` on merge to main.
