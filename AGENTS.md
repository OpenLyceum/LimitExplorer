# AGENTS.md — Limit Explorer

Sim-specific context for AI assistants. General SceneryStack guidance: [OpenLyceum/.github/AGENTS.md](https://github.com/OpenLyceum/.github/blob/main/AGENTS.md).

## Project

Limit Explorer (`limit-explorer`) teaches limits at a point and at infinity.

- **Approach:** pick a function from the list. Each comes with its own point a. Move the probes toward a from both sides, with the handles (they take arrow keys) or by dragging on the graph. Zoom rescales both axes around a. A table lists f(a ± 10⁻ᵏ). The student predicts the kind of limit (a number, +∞, −∞, sides differ, oscillates) with one button press, and the feedback names the discontinuity.
- **Epsilon–Delta:** set L, ε and δ with sliders or by dragging the band handles, and see a counterexample whenever one exists. The "largest δ" challenge picks a function whose limit exists.
- **At Infinity:** pick a function and an end (x → +∞ or x → −∞). A log-scale slider widens the window from |x| = 10 to 10⁴, a table lists f(±10ᵏ), and a probe walks outward (arrow keys or drag). The student predicts a number, +∞, −∞ or oscillates; once checked, a finite limit is drawn as its horizontal asymptote. An optional ε–N band (L, ε and N handles, or sliders) is checked close to N, inside the window and geometrically out to |x| = 10⁸, so a band that only looks right on screen is still caught. Oscillations too fast to draw are shaded by their envelope.

The functions are x² at 1; (x² − 1)/(x − 1) at 1 (a hole); sin x / x at 0; ⌊x⌋ at 1 (jump); 1/x and 1/x² at 0 (infinite); sin(1/x) at 0 (oscillation); x sin(1/x) at 0 (squeeze); and a piecewise-linear function the student shapes at 0.

## Key files

| File | Purpose |
|---|---|
| `src/common/model/LimitExplorerModel.ts` | `LimitEntry` library (f, a, one-sided limits, kind, oscillation envelope), `counterexample`, `largestDelta`, prediction and challenge |
| `src/common/LimitExplorerView.ts` | Approach and Epsilon–Delta screens: combo box, table of values, prediction buttons, band handles, curve drawing with breaks at jumps and poles, shading for unresolved oscillation |
| `src/infinity/model/InfinityModel.ts` | `InfinityEntry` library (f, behaviour at each end, envelope), `infinityCounterexample`, window, probe, ε–N band and prediction |
| `src/infinity/view/InfinityScreenView.ts` | At Infinity screen: direction, log window, far-out table, probe and band handles, asymptote, envelope shading |
| `src/preferences/limitExplorerQueryParameters.ts` | Query parameters `predictFirst` (live preference) and `approachFunction` (Approach startup preset); table in `doc/implementation-notes.md` |
| `src/common/limitText.ts` | Function values by locale, spoken formulas ("x squared"), and `createAnnouncer` for screen-reader responses |
| `src/common/LessonView.ts` | Canonical Calculus I scaffold, kept identical with Riemann Sum Builder, Mean Value Theorem and Related Rates apart from the sim prefix. Edit it in one sim and copy it to the others. |
| `tests/limits.test.ts` | One-sided limits against the library, counterexamples, largest δ, challenge, prediction |
| `tests/text.test.ts` | Number formatting, spoken formulas, slider key steps |
| `tests/preferences.test.ts` | `approachFunction` preset and the `predictFirst` gate on both prediction screens |
| `tests/infinity.test.ts` | Ends of the at-infinity library, envelopes, ε–N counterexamples, prediction and probe placement |
| `tests/browser/keyboard-drag.spec.ts` | Keyboard and pointer probes, announcements, prediction feedback in the description, ε–δ sliders, the At Infinity prediction and ε–N band |

## Counterexamples

sin(1/x) and the student's function have exact witnesses. Every other function is sampled on each side of a: evenly over (0, δ), geometrically toward a, and just inside δ. The search returns the witness farthest from a, so it stays visible. `largestDelta` bisects on whether a witness exists, so the challenge and the check always agree.

## Predict, then reveal

Approach and At Infinity hide the table of values until the student predicts the kind of limit. A new function, end or custom shape asks again. The graph and the probes stay available, because exploring them is the observation step.
The `predictFirst` preference (Preferences → Simulation, `?predictFirst=false`) shows the tables without a prediction; it is applied in the views, so do not add it to the shared files below.

`src/common/model/Prediction.ts` (the commitment and its verdict, judged when made; listed properties re-arm it) and `src/common/GatedNode.ts` (hides the evidence, on screen and in the PDOM, behind a dashed placeholder of the same size) are shared by the math sims. Keep the copies identical apart from the Colors import, and copy a fix to every sim that has them.

## Compliance carve-outs

None. This sim follows the template, the compliance audit and the skill probes without approved deviations.

## Testing

See the shared Vitest setup (`vitest.config.ts`, `tests/setup.ts`) and `tests/memory-leak.test.ts` for disposal coverage. Add sim-specific unit tests under `tests/` as physics and UI logic land.

## Accessibility

Follow [Baton/ACCESSIBILITY.md](https://github.com/OpenLyceum/Baton/blob/main/ACCESSIBILITY.md): PDOM names, per-screen `*ScreenSummaryContent`, and keyboard-help content. Document any intentional deviations under Compliance carve-outs.
