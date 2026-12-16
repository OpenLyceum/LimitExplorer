# Implementation Notes — Limit Explorer

## Architecture & File Map

The simulation follows the standard SceneryStack bootstrap chain (`src/main.ts` imports `src/brand.ts` → `src/splash.ts` → `src/assert.ts` → `src/init.ts` first) and registers three screens:

| Screen package | Model | View | Keyboard help |
|---|---|---|---|
| `src/approach/` | `ApproachModel.ts` | `ApproachScreenView.ts` | `ApproachKeyboardHelpContent.ts` |
| `src/epsilon-delta/` | `EpsilonDeltaModel.ts` | `EpsilonDeltaScreenView.ts` | `EpsilonDeltaKeyboardHelpContent.ts` |
| `src/infinity/` | `InfinityModel.ts` | `InfinityScreenView.ts` | `InfinityKeyboardHelpContent.ts` |

Each screen directory also contains its `*Screen.ts` entry point (`ApproachScreen.ts`, `EpsilonDeltaScreen.ts`, `InfinityScreen.ts`). `ApproachModel` and `EpsilonDeltaModel` are thin subclasses of `LimitExplorerModel` (`mode: "approach"` vs `"epsilon-delta"`), and `ApproachScreenView` / `EpsilonDeltaScreenView` wrap `LimitExplorerView`.

### Core & Shared Modules

- `src/LimitExplorerConstants.ts`: Hoisted layout constants (`SCREEN_VIEW_MARGIN`, `PANEL_CORNER_RADIUS`, `LAYOUT` kept in sync with the other Calculus I `LessonView` sims) and counterexample sampling constants (`LINEAR_SAMPLES = 400`, `GEOMETRIC_SAMPLES = 160`, `INFINITY_LINEAR_SAMPLES = 400`, `INFINITY_GEOMETRIC_SAMPLES = 200`, `BEYOND_WINDOW_LIMIT = 1e8`).
- `src/LimitExplorerColors.ts`: `ProfileColorProperty` color definitions supporting default and Projector Mode profiles.
- `src/LimitExplorerNamespace.ts`: Simulation namespace registration.
- `src/common/model/LimitExplorerModel.ts`: Finite-point function library (`examples`, `epsilonDeltaExamples`, `entryFor`, `limitOf`), exact/sampled `counterexample`, bisection `largestDelta`, `LimitExplorerModel`, custom `Piece` shaping, prediction checking, and "largest \(\delta\)" challenge logic.
- `src/common/LimitExplorerView.ts`: Shared `LessonView` subclass rendering both Approach and Epsilon–Delta screens—function combo box, zoom slider, `f(a ± 10⁻ᵏ)` accessible HTML table, prediction buttons, `ε–δ` band and challenge controls, discontinuity-aware curve drawing (`drawFunction`), unresolved oscillation envelope shading, and plot handles.
- `src/infinity/model/InfinityModel.ts`: At-Infinity function library (`infinityExamples`, `infinityEntry`, `endOf`), in-window + beyond-window `infinityCounterexample`, and `InfinityModel`.
- `src/infinity/view/InfinityScreenView.ts`: `LessonView` subclass for At Infinity—direction radio buttons, log window slider, `f(±10ᵏ)` table, horizontal asymptote reveal after prediction, envelope shading when `pixelsPerUnit < 4`, and probe + `ε–N` band handles.
- `src/common/LessonView.ts`: Canonical Calculus I lesson scaffold kept identical (apart from sim prefix imports) across `LimitExplorer`, `MeanValueTheorem`, `RiemannSumBuilder`, `RelatedRates`, and `SlopeFields`. Provides `LessonView`, `Plot` (vector Scenery `Path`/`Line`/`Circle` graph with domain caching, clipped drawing layers, and persistent file-private `PlotHandle` children), `comboBox`, `radioButtons`, `checkbox`, `slider`, `button`, `text`, `richText`, `row`, `column`, `niceTicks`, `computed`, and `format`.
- `src/common/LimitExplorerScreenSummaryContent.ts`: Shared `ScreenSummaryContent` subclass used by `LessonView`.
- `src/common/LimitExplorerButtonOptions.ts`, `src/common/LimitExplorerPanel.ts`, `src/common/LimitExplorerScreenIcons.ts`: Shared control styling, panel wrapper, and screen icons.

## Rendering & Graph Details

- **Vector plotting (`Plot`):** Unlike the `CanvasNode`-based multivariable labs, `LessonView`'s `Plot` draws with Scenery `Path`, `Line`, and `Circle` nodes inside a clipped `layers` container (`610 × 360` px). `setDomain` memoizes axes/ticks via a serialized key (`axesKey`) so grid lines and tick labels are only rebuilt when domain, labels, or locale change.
- **Discontinuities & poles:** Both `LimitExplorerView.drawFunction` and `InfinityScreenView.drawCurve` break polylines at `null`/non-finite samples and large adjacent jumps (`0.5` or `0.75` of the visible \(y\)-span), preventing vertical connecting lines across jump discontinuities or poles. Open circles mark excluded limits while filled dots mark defined values \(f(a)\).
- **Accessible value tables:** Both Approach (`10⁻¹`–`10⁻⁵`) and At Infinity (`10¹`–`10⁶`) build semantic PDOM `<table>`/`<tr>`/`<th>`/`<td>` structures using Scenery `HBox`/`VBox` with `scope="col"` on headers.

## Interactive Handles & Keyboard Navigation

| Screen | Direct pointer interaction | Keyboard interaction |
|---|---|---|
| **Approach** | Drag anywhere on the plot (`plot.onDrag`) to move the nearer side’s probe; drag left/right probe `PlotHandle`s; in `custom`, drag the 3 vertical branch/point handles | Tab to left/right probe `PlotHandle`s (`leftRight`, `0.02` step / Shift `0.005`) and, in `custom`, to the 3 piece handles (`upDown`, `0.2` step / Shift `0.05`); use combo box, zoom slider, and prediction buttons |
| **Epsilon–Delta** | Drag pointer-only `L`, `ε`, and `δ` band `PlotHandle`s (with hover readouts); in `custom`, drag the 3 piece handles | Use `L`, `ε`, and `δ` sliders (which own the keyboard path for band values), `custom` piece keyboard handles, and challenge buttons (`addAccessibleResponse` announces prompt & verdict) |
| **At Infinity** | Drag on the plot or drag the probe `PlotHandle`; when `showBand` is checked, drag `N` (`thresholdHandle`) and pointer-only `L`, `ε` handles | Tab to probe and `N` `PlotHandle`s (`leftRight`, `KEY_FRACTION = 0.01` / Shift `0.0025`); use direction radio buttons, log window slider, `L`/`ε` sliders, and prediction buttons |

## Accessibility, Localization & Preferences

- **PDOM order:** `LessonView.finish()` adds an ordering wrapper `new Node({ pdomOrder: [this.plot, controls, notes, resetButton] })` rather than setting `pdomOrder` directly on `ScreenView`.
- **Summaries & keyboard help:** Live descriptions flow through `LimitExplorerScreenSummaryContent`; each screen provides its own `*KeyboardHelpContent.ts`.
- **Localization:** Dynamic locale switching via `src/i18n/StringManager.ts` and `src/i18n/strings_en.json`, `src/i18n/strings_es.json`, and `src/i18n/strings_fr.json`.
- **Preferences & query parameters:** `src/main.ts` enables Projector Mode, Interactive Highlights, and Dynamic Locale. Simulation-specific scaffolding lives in `src/preferences/LimitExplorerPreferencesModel.ts`, `src/preferences/LimitExplorerPreferencesNode.ts`, and `src/preferences/limitExplorerQueryParameters.ts` (currently no custom preferences or public query parameters).

## Disposal & Memory Management

- `LimitExplorerModel` (and subclasses `ApproachModel`, `EpsilonDeltaModel`) and `InfinityModel` dispose all Axon properties in `dispose()`.
- `Plot.clear()` removes and disposes every child node on redraw; `PlotHandle.dispose()` removes and disposes its `DragListener` and optional `KeyboardDragListener`. (Note compliance carve-out in `AGENTS.md`: `PlotHandle` is file-private inside `LessonView.ts` rather than exported to `describeDisposalLeaks`.)

## Tooling & Testing

- **Runtime & stack:** Node `>=26`, TypeScript 7, Biome, Vite 8, SceneryStack 3, Knip (`npm run check:unused`), and dependency-cruiser (`npm run check:architecture`).
- **Unit & model tests (Vitest + happy-dom):**
  - `tests/setup.ts`: test environment setup.
  - `tests/limits.test.ts`: verifies one-sided limits across all finite-point examples, exact and sampled counterexamples, strict `ε` boundary behavior, `largestDelta`, prediction checking, and challenge flow.
  - `tests/infinity.test.ts`: verifies all 9 at-infinity entries at both ends, oscillation envelopes, in-window and beyond-window `ε–N` counterexamples, predictions, and probe placement.
  - `tests/memory-leak.test.ts` (with `tests/helpers/memoryLeak.ts`): verifies GC reclamation and disposal idempotency for `LimitExplorerModel`, `ApproachModel`, `EpsilonDeltaModel`, and `InfinityModel`.
- **Policy & architecture tests:** `tests/architecture.node-test.ts` and `tests/biome-plugins.node-test.ts` (`npm run test:architecture`).
- **Browser, soak & fuzz tests (Playwright / Vitest):**
  - `tests/browser/keyboard-drag.spec.ts` (`npm run test:browser`): Playwright tests covering keyboard probes, prediction feedback in PDOM descriptions, `ε–δ` sliders, and At Infinity predictions + `ε–N` bands.
  - `tests/soak/headless.soak.ts` (with `tests/helpers/headlessSoak.ts`) and `tests/soak/browser.spec.ts` (`npm run test:soak`).
  - `tests/fuzz/fuzz.spec.ts` (`npm run test:fuzz`, `test:fuzz:quick`, `test:fuzz:long`).
