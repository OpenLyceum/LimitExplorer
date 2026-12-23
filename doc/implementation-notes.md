# Limit Explorer — Implementation Notes

How the code is organised and why. The functions, ranges and defaults are in [model.md](model.md).

## Architecture

| Folder | Screen | Model | View |
|---|---|---|---|
| `src/approach/` | Approach | `ApproachModel` (= `LimitExplorerModel("approach")`) | `ApproachScreenView` → `LimitExplorerView` |
| `src/epsilon-delta/` | Epsilon–Delta | `EpsilonDeltaModel` (= `LimitExplorerModel("epsilon-delta")`) | `EpsilonDeltaScreenView` → `LimitExplorerView` |
| `src/infinity/` | At Infinity | `InfinityModel` | `InfinityScreenView` |

- `src/common/model/LimitExplorerModel.ts`: the point library (`examples`, `epsilonDeltaExamples`, `entryFor`, `limitOf`), `counterexample`, `largestDelta`, and the model: probes, zoom, \(L\), \(\varepsilon\), \(\delta\), the `custom` `Piece`, challenge and verdict, `Prediction<LimitKind>`. The model Properties carry no ranges; the view's sliders and handles clamp.
- `src/infinity/model/InfinityModel.ts`: the at-infinity library (`infinityExamples`, `infinityEntry`, `endOf`), `infinityCounterexample`, and the model (Properties with ranges, `Prediction<InfinityKind>`).
- `src/common/LimitExplorerView.ts`: both point screens — combo box, zoom, table of values, prediction buttons, band handles and sliders, challenge controls, discontinuity-aware curve drawing.
- `src/common/LessonView.ts`: the Calculus I lesson shell (`LessonView`, the vector `Plot` with its `PlotHandle`s, control helpers).

## Key design decisions

- **`LessonView.ts` is kept identical across the Calculus I sims** (LimitExplorer, MeanValueTheorem, RiemannSumBuilder, RelatedRates, SlopeFields) apart from the prefix. Change it in one and copy it to the others.
- **Exact witnesses where sampling would fail.** `sin(1/x)` attains ±1 only at isolated points and `custom` can fail by a hair at the end of a branch; sampling would miss both, so they have closed-form witnesses.
- **Farthest witness first.** `counterexample` walks distances from \(\delta\) inward so the witness it returns is the most visible one.
- **One test, two uses.** `largestDelta` bisects on `counterexample(...) === null`, so the challenge answer and the live check cannot disagree. The challenge redraws until \(\delta^* \le 0.98\) so the answer is reachable on the δ slider.
- **Setting up a challenge does not cancel it.** The model clears the challenge when the function, \(L\), \(\varepsilon\) or the piece change; `newChallenge` sets those itself, guarded by `settingUp`.
- **ε–N looks past the window.** A band can look right on screen and fail far out (e.g. a slow approach); the geometric samples to \(10^8\) catch that, and the view says whether the failure is inside or beyond the window.
- **N belongs to the claim, not to the view.** The model stores \(|N|\) in \(x\) units, so the window slider never changes the verdict. When the window is narrower than \(N\), the handle waits, faded, at the edge.
- **The graph is not gated.** Only the tables hide behind `GatedNode`; moving probes and zooming is how students gather evidence for the prediction.
- **The gate is switched off in the view, not in the shared files.** With the `predictFirst` preference off, `LimitExplorerView` and `InfinityScreenView` pass `revealed OR NOT predictFirst` to `GatedNode`, so `Prediction.ts` and `GatedNode.ts` stay identical to the other math sims.

## Query parameters and preferences

Declared and documented in `src/preferences/limitExplorerQueryParameters.ts`; both are `public`.

| Parameter | Type | Default | Effect | Live preference? |
|---|---|---|---|---|
| `predictFirst` | boolean | `true` | Approach and At Infinity hide the table of values until a prediction is made. Off shows it at once; the prediction buttons still work. | Yes: `predictFirstProperty` in Preferences → Simulation, passed to `ApproachScreenView` and `InfinityScreenView`. |
| `approachFunction` | one of `examples` | `removable` | Function the Approach screen opens on and returns to on Reset All (`new ApproachModel(initialExample)`). | No: startup preset; the play-area function list changes it live. |

Example: `?approachFunction=oscillation&predictFirst=false`.

## Rendering

- `Plot` draws with Scenery `Path`/`Line`/`Circle` nodes in a clipped layer, not a canvas; axes and ticks are rebuilt only when a key of domain, labels and locale changes.
- Curves break at `null` or non-finite samples and at jumps larger than half (point screens) or three quarters (At Infinity, 900 samples) of the visible \(y\) span, so no vertical line crosses a jump or pole. Open circles mark excluded points, filled dots \(f(a)\).
- Envelope shading on the point screens starts where \(|x - a| < \sqrt{2\,\text{halfwidth}/\text{plot width}}\), roughly one radian of \(1/x\) per pixel.

## Accessibility

| Screen | Pointer | Keyboard |
|---|---|---|
| Approach | drag on the plot moves the probe on the side where the drag starts, and stops it at \(a\); drag the probes; `custom` handles | probe handles (0.02, Shift 0.005); `custom` handles up/down (0.2, Shift 0.05); prediction buttons |
| Epsilon–Delta | drag the \(L\), \(\varepsilon\), \(\delta\) band handles (pointer only); arrow buttons for small δ steps; `custom` handles | \(L\), \(\varepsilon\), \(\delta\) sliders own the keyboard path; challenge buttons announce the prompt and verdict |
| At Infinity | drag on the plot or the probe; with the band, the \(N\), \(L\), \(\varepsilon\) handles | probe and \(N\) handles (about 0.01 of the window, Shift a quarter); \(L\), \(\varepsilon\) sliders; prediction buttons |

The tables of values are real PDOM tables (`<table>`, `<th scope="col">`), hidden with the rest of the evidence by `GatedNode` until the prediction is made. Prediction feedback, the probe's readout when a move ends, and the band verdict when it changes are announced (`createAnnouncer` in `limitText.ts`) and are also in the screen description. `spokenFormula` words exponents ("x squared") for option names and descriptions.

## Testing

- `tests/limits.test.ts`: one-sided limits against the library; which limits exist; witnesses exclude \(a\) and the band ends; the attained extremes of \(\sin(1/x)\) and the jump; the squeeze; exact `custom` witnesses; snapping and bounds of the custom parts; `largestDelta` and the challenge verdicts; exact ties; the prediction and re-arming; probe placement.
- `tests/infinity.test.ts`: every finite end numerically; envelopes; ε–N witnesses (none once \(N\) is large enough, one when too small, one beyond the window, toward \(-\infty\), always for oscillating or divergent ends, the same on every window, and in agreement with the exact answer for the monotone functions); prediction grading and re-arming; probe and \(N\) placement.
- `tests/prediction.test.ts`: the shared `Prediction`.
- `tests/preferences.test.ts`: the `approachFunction` preset survives reset; `predictFirst` defaults on, and turning it off shows the Approach and At Infinity tables live.
- `tests/text.test.ts`: number formatting by locale, spoken formulas, slider key steps.
- `tests/browser/keyboard-drag.spec.ts`: keyboard probes, dragging a probe past \(a\), announcements, prediction feedback in the description, the ε–δ sliders and δ step buttons, the At Infinity prediction and ε–N band.
