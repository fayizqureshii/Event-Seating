## Event Seating App

This project delivers the take-home assignment by pairing a Next.js 16 front end with the provided Express-style API logic. The UI renders an SVG seating map sourced from `public/venue.json`; seats are memoised into lightweight metadata objects that feed a `SeatComponent` designed for fast paints even when the dataset scales to tens of thousands of nodes. Selection state is handled via the `useSeatingMap` hook, which enforces an eight-seat cap, exposes pricing subtotals, and persists choices with `localStorage`. Keyboard interaction, descriptive `aria` copies, and focus styling were prioritised so the experience is usable without a mouse.

Stretch features (heat map, pinch-zoom, adjacent-seat finder, real-time updates) are intentionally left out to keep the scope within the requested three-hour core. The API layer already includes the required caching, rate limiting, and async queue primitives; wiring it to a live database or telemetry system would be the next logical extension. Additional UX polish (animations, stage diagram) and automated UI tests are noted TODOs.

No automated test suite ships with the submission. Manual verification covered seat selection, keyboard toggling, persistence reloads, and cache endpoints via `curl`. Should you add Playwright later, wire it up behind a `pnpm test:e2e` script (command not yet defined).

### Running the app

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000 to interact with the seating map. The API routes are exposed under http://localhost:3000/api.
