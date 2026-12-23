# Limit Explorer — Model

The mathematics behind Limit Explorer: limits at a point, the ε–δ definition, and limits at infinity with the ε–N definition. How the code is organised is in [implementation-notes.md](implementation-notes.md).

## Overview

- **Approach:** pick a function, each with its own point \(a\). Move probes toward \(a\) from both sides, zoom in around \(a\), and read a table of \(f(a \pm 10^{-k})\). Students first predict the kind of limit; the feedback names the behaviour (hole, jump, infinite, oscillation, …), and says which of continuous, removable and jump the student's own function is.
- **Epsilon–Delta:** set \(L\), \(\varepsilon\) and \(\delta\) and see a counterexample whenever one exists; a "largest δ" challenge asks for the best \(\delta\) for a given \(\varepsilon\).
- **At Infinity:** pick a function and an end (\(x \to +\infty\) or \(-\infty\)), widen a logarithmic window, read \(f(\pm 10^k)\), predict, and optionally test an ε–N band.

## Functions at a point

Each entry carries \(a\), the exact one-sided limits \(L^-\), \(L^+\) and a kind (`src/common/model/LimitExplorerModel.ts`):

| Key | \(f(x)\) | \(a\) | \((L^-, L^+)\) | Kind | On Epsilon–Delta |
|---|---|---|---|---|---|
| `continuous` | \(x^2\) | 1 | \((1, 1)\) | number | yes (default) |
| `removable` | \((x^2 - 1)/(x - 1)\), undefined at 1 | 1 | \((2, 2)\) | number | yes |
| `sinc` | \(\sin x / x\), undefined at 0 | 0 | \((1, 1)\) | number | yes |
| `jump` | \(\lfloor x \rfloor\) | 1 | \((0, 1)\) | sides differ | yes |
| `reciprocal` | \(1/x\) | 0 | \((-\infty, +\infty)\) | sides differ | no |
| `inverseSquare` | \(1/x^2\) | 0 | \((+\infty, +\infty)\) | \(+\infty\) | no |
| `oscillation` | \(\sin(1/x)\) | 0 | none (between ±1) | oscillates | yes |
| `squeeze` | \(x\sin(1/x)\) | 0 | \((0, 0)\), squeezed by \(\pm|x|\) | number | yes |
| `custom` | \(L^- + x\) for \(x < 0\); \(p\) at 0; \(L^+ + x\) for \(x > 0\) | 0 | \((L^-, L^+)\) | number if \(L^- = L^+\), else sides differ | yes |

The student shapes `custom` by dragging three handles: \(L^-\), \(L^+\) and \(p\) each in \([-2, 2]\), snapped to 0.05, default \((-0.5, 1, 0.5)\).

## Approach

- **Zoom** \(z \in [0, 3]\) (shown as \(10^z\), 1× to 1000×): the half-width is \(\text{span} = 10^{-z}\), drawn over \(a \pm 1.06\,\text{span}\). The vertical range fits the visible curve, the one-sided limits and \(f(a)\); near a pole it uses the 10th–90th percentiles so the asymptote does not flatten everything else.
- **Probes** at \(x_\mp = a \mp d_\mp\,\text{span}\), \(d_\mp \in [0.005, 1]\), default 0.45.
- **Table** of \(f(a - 10^{-k})\) and \(f(a + 10^{-k})\), \(k = 1, \dots, 5\).
- **Predict, then reveal:** the table stays hidden until the student presses one of five answers: a number, \(+\infty\), \(-\infty\), sides differ, oscillates. The answer is judged when pressed; a new function or a reshaped `custom` function asks again. The graph and probes stay available, because exploring them is the observation step.

## Epsilon–Delta

The question: does every \(x\) with \(0 < |x - a| < \delta\) satisfy \(|f(x) - L| < \varepsilon\)? The sim looks for a witness \(x\) with \(0 < |x - a| < \delta\) and \(|f(x) - L| \ge \varepsilon\):

- `custom`: exact. On each side the branch is linear, so its largest deviation from \(L\) is at an end of \((0, \delta)\); if that exceeds \(\varepsilon\) (allowing for rounding) the witness is a point between the \(\pm\varepsilon\) crossing and that end.
- `oscillation`: exact. \(\sin(1/x) = \pm 1\) at \(x = \pm 1/(\pi/2 + 2\pi k)\); the sim takes the value farther from \(L\), with \(k\) the smallest integer that puts \(x\) inside \(\delta\).
- A tie, \(|f(x) - L| = \varepsilon\), counts as a failure where \(f\) takes the extreme value (`oscillation`, `jump`). Comparisons allow \(10^{-12}\) so rounding never decides one.
- Every other function: sampled on both sides at \(\delta(1 - 10^{-9})\), at 399 evenly spaced distances \(\delta\,j/400\), and at 160 geometric distances \(\delta \cdot 10^{-i/20}\), \(i = 1, \dots, 160\). The witness farthest from \(a\) is returned, so it is visible on the plot.

**Largest-δ challenge:** picks a function with a limit (`continuous`, `removable`, `sinc`, `squeeze`, or `custom` with equal sides at −1, −0.5, 0, 0.5 or 1 and \(p = \pm 1.5\)), sets \(L\) to the limit and \(\varepsilon\) to one of 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, redrawing until the best \(\delta^*\) is at most 0.98. \(\delta^*\) is found by 40 bisection steps on "no witness". The student's \(\delta\) is *too wide* if a witness exists, *correct* if within 0.001 of \(\delta^*\), otherwise *too small*. Changing the function, \(L\) or \(\varepsilon\) ends the challenge; changing \(\delta\) clears the verdict.

## At Infinity

| Key | \(f(x)\) | \(x \to +\infty\) | \(x \to -\infty\) |
|---|---|---|---|
| `rational` (default) | \((2x^2 + 3)/(x^2 + 1)\) | 2 | 2 |
| `reciprocal` | \(1/x\) | 0 | 0 |
| `sqrtRatio` | \(x/\sqrt{x^2 + 1}\) | 1 | −1 |
| `arctan` | \(\arctan x\) | \(\pi/2\) | \(-\pi/2\) |
| `decaying` | \(\sin x / x\), envelope \(\pm 1/|x|\) | 0 | 0 |
| `exponential` | \(e^x\) | \(+\infty\) | 0 |
| `slant` | \((x^2 + 1)/x\) | \(+\infty\) | \(-\infty\) |
| `cubic` | \(3x - x^3\) | \(-\infty\) | \(+\infty\) |
| `sine` | \(\sin x\), envelope ±1 | oscillates | oscillates |

- **Window:** exponent \(e \in [1, 4]\) sets the reach \(W = 10^e\) (10 to 10⁴), with 8 % of \(W\) shown on the other side of 0. The vertical range uses the 4th–96th percentiles of \(f\) in the window.
- **Probe** at \(x = \pm p\,W\), \(p \in [0.01, 1]\), default 0.5. **Table** of \(f(\pm 10^k)\), \(k = 1, \dots, 6\).
- **Predict, then reveal:** four answers (number, \(+\infty\), \(-\infty\), oscillates) unlock the table; once answered, a finite limit is drawn as the asymptote \(y = L\). A new function or end asks again.
- **ε–N band** (optional): does \(|f(x) - L| < \varepsilon\) hold for every \(x > N\) (toward \(-\infty\), \(x < N\) with \(N \le 0\))? \(N\) is in \(x\) units, so widening the window does not change the claim. The check takes, in order, 400 evenly spaced points in \((N, W]\); 160 points closing in on \(N\) at distances \((W/400) \cdot 10^{-i/20}\), so the verdict does not depend on the window; the next extremes of `sine` (\(\pi/2 + k\pi\)) and `decaying` (\(\tan x = x\)); and 200 geometric points from \(W\) out to \(|x| = 10^8\). It returns the first failure, so a band that only looks right on screen is still caught and reported as failing beyond the window. For `sine`, which takes the values ±1, a tie with \(\varepsilon\) is a failure. A non-finite value counts as a failure.

## Controls, ranges and defaults

| Control | Screen | Range | Default | Step |
|---|---|---|---|---|
| Function | Approach / Epsilon–Delta | 9 / 7 | `removable` / `continuous` | — |
| Zoom \(z\) | Approach, Epsilon–Delta | \([0, 3]\) | 0 | 0.1 |
| Probe distances \(d_\mp\) | Approach | \([0.005, 1]\) | 0.45 | 0.02 (Shift 0.005) |
| \(L\) | Epsilon–Delta | \([-3, 3]\) | 0 | 0.05 |
| \(\varepsilon\) | Epsilon–Delta | \([0.05, 2]\) | 0.5 | 0.05 |
| \(\delta\) | Epsilon–Delta | \([0.001, 1]\) | 0.4 | 0.01 (Shift or arrow buttons 0.001) |
| Function, end | At Infinity | 9; \(+\infty\), \(-\infty\) | `rational`, \(+\infty\) | — |
| Window exponent \(e\) | At Infinity | \([1, 4]\) | 1 | 0.25 |
| Probe \(p\) | At Infinity | \([0.01, 1]\) | 0.5 | 0.01 (Shift 0.0025) |
| Band \(L\) | At Infinity | \([-3, 3]\) | 2 | 0.05 (Shift or drag 0.01) |
| Band \(\varepsilon\) | At Infinity | \([0.02, 1]\) | 0.3 | 0.02 |
| \(|N|\) | At Infinity | \([0, 10^4]\), moved within the window | 3 | \(10^{\lfloor e \rfloor - 2}\) (Shift a quarter) |

## Simplifications and assumptions

- Apart from `custom` and `oscillation`, counterexamples are found by sampling. The grids are dense enough for every function in the library, and `largestDelta` bisects on the same test, so the challenge and the live check always agree, but the search is not a proof for arbitrary functions.
- The ε–N check stops at \(|x| = 10^8\).
- Values that overflow a double (e.g. \(e^{1000}\)) are shown as "> 1.8e+308" rather than ∞, and the plotted range is capped at \(\pm 10^{12}\). `sqrtRatio` is evaluated as \(\operatorname{sign}(x)/\sqrt{1 + x^{-2}}\) so \(x^2\) never overflows.
- Where \(\sin(1/x)\) or \(x\sin(1/x)\) oscillates faster than the screen can draw (near \(a\)), or \(\sin x\) and \(\sin x / x\) have fewer than 4 pixels per unit on At Infinity, the graph shades the exact envelope instead of drawing an aliased curve.

## References

- No external data. Limits, the ε–δ definition and limits at infinity as taught in a first calculus course, e.g. OpenStax *Calculus Volume 1*, chapter *Limits*, and the section on limits at infinity in *Applications of Derivatives*.
