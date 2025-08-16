# PixiBook-in-App (Alias Edition)

This version uses Vite `resolve.alias` and TS `paths` so stories import host app code via `@app/...`.
That removes fragile `../../../` relative paths and fixes import resolution on Windows.

## Scripts
```bash
npm i
npm run pixibook   # opens PixiBook page
npm run dev        # opens Host app page
```

## Aliases
- `@app/*` -> `src/app/*`
- `@pixibook/*` -> `pixibook/src/*`

Example in stories:
```ts
import { TYPES } from '@app/di.types';
import type { RNG } from '@app/services/rng';
```