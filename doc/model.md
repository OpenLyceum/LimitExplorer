# Model — Limit Explorer

Limit Explorer models single-variable limits across three interactive screens: **Approach** (numerical and graphical approach to a finite point \(a\)), **Epsilon–Delta** (the formal \(\varepsilon\text{–}\delta\) definition at \(a\)), and **At Infinity** (end behavior as \(x \to \pm\infty\) and the \(\varepsilon\text{–}N\) definition).

---

## 1. Finite-Point Function Library (`Approach` & `Epsilon–Delta`)

Each entry pairs a function \(f(x)\) with a target point \(a\), exact one-sided limits \(L^-, L^+\), and a limit classification (`finite`, `plusInfinity`, `minusInfinity`, `sidesDiffer`, or `oscillates`):

| Key | Formula \(f(x)\) | Point \(a\) | One-sided limits \((L^-, L^+)\) | Classification | Offered on \(\varepsilon\text{–}\delta\) |
|---|---|---|---|---|---|
| `continuous` | \(x^2\) | \(1\) | \((1, 1)\) | `finite` | Yes (default) |
| `removable` | \((x^2 - 1)/(x - 1)\) (hole at \(1\)) | \(1\) | \((2, 2)\) | `finite` | Yes |
| `sinc` | \(\sin x / x\) (hole at \(0\)) | \(0\) | \((1, 1)\) | `finite` | Yes |
| `jump` | \(\lfloor x \rfloor\) | \(1\) | \((0, 1)\) | `sidesDiffer` | Yes |
| `reciprocal` | \(1/x\) | \(0\) | \((-\infty, +\infty)\) | `sidesDiffer` | No |
| `inverseSquare` | \(1/x^2\) | \(0\) | \((+\infty, +\infty)\) | `plusInfinity` | No |
| `oscillation` | \(\sin(1/x)\) | \(0\) | none / none (envelope \(\pm 1\)) | `oscillates` | Yes |
| `squeeze` | \(x\sin(1/x)\) | \(0\) | \((0, 0)\) (envelope \(\pm|x|\)) | `finite` | Yes |
| `custom` | \(L^- + x\;(x<0),\; f(0)=p,\; L^+ + x\;(x>0)\) | \(0\) | \((L^-, L^+)\) | `finite` if \(L^- = L^+\), else `sidesDiffer` | Yes |

For `custom`, the three parameters \((L^-, L^+, p)\) default to \((-0.5, 1, 0.5)\) and can be shaped independently over \([-2, 2]\) in steps of \(0.05\) (`pieceRange = 2`).

### Approach Screen

- **Zoom:** Controlled by exponent \(z \in [0, 3]\) (displayed as magnification \(10^z\) from \(1\times\) to \(1000\times\)). The horizontal half-span is \(\text{span} = 10^{-z}\) (drawn over \([a - 1.06\,\text{span},\, a + 1.06\,\text{span}]\)), and vertical limits rescale automatically around the visible samples, one-sided limits, and \(f(a)\) (using 10th–90th percentile quantiles near vertical poles so asymptotes do not flatten the view).
- **Probes:** Normalized distances \(d_-, d_+ \in [0.005, 1]\) (default \(0.45\)) place probes at \(x_- = a - d_-\,\text{span}\) and \(x_+ = a + d_+\,\text{span}\).
- **Value table:** Evaluates \(f(a - 10^{-k})\) and \(f(a + 10^{-k})\) for \(k = 1, 2, 3, 4, 5\).
- **Prediction:** Five one-click buttons let the student predict the limit category (`finite`, `plusInfinity`, `minusInfinity`, `sidesDiffer`, `oscillates`) and receive immediate feedback naming the discontinuity type and exact limit behavior.

### Epsilon–Delta Screen

Tests the formal criterion: for given \(L\), \(\varepsilon > 0\), and \(\delta > 0\), does every \(x\) satisfying \(0 < |x - a| < \delta\) also satisfy \(|f(x) - L| < \varepsilon\)?

- **Counterexample finder (`counterexample`):** Searches for a witness \(x\) with \(0 < |x - a| < \delta\) and \(|f(x) - L| \ge \varepsilon\):
  - `custom`: exact analytic check at the ends of each linear branch on \((-\delta, 0)\) and \((0, \delta)\) (with a \(2\epsilon_{\text{mach}}\) floating-point tolerance), returning an interior witness between the violating endpoint and the \(\pm\varepsilon\) crossing.
  - `oscillation`: exact analytic witness \(x = \pm 1 / (\tfrac{\pi}{2} + 2\pi k)\) inside \((-\delta, \delta)\) attaining \(\sin(1/x) = \pm 1\) on the side farther from \(L\).
  - All other functions: samples both sides of \(a\) at \(\delta(1 - 10^{-9})\), \(399\) evenly spaced points descending from \(\delta\) toward \(0\) (`LINEAR_SAMPLES = 400`), and \(160\) geometrically spaced points \(\delta \cdot 10^{-(i+1)/20}\) (`GEOMETRIC_SAMPLES = 160`), returning the witness farthest from \(a\) so it remains visible on the plot.
- **Largest-\(\delta\) challenge:** Picks a random function with a finite limit (`continuous`, `removable`, `sinc`, `squeeze`, or a continuous-limit `custom` function), sets \(L\) to the true limit, chooses \(\varepsilon \in \{0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8\}\) such that the largest valid \(\delta\) lies below \(0.98\), and resets \(\delta = 1, z = 0\). `largestDelta` finds the optimal \(\delta^*\) by \(40\)-step bisection on `counterexample === null`. Checking the student’s \(\delta\) reports `tooWide` (a counterexample exists), `correct` (valid and within one slider step \(0.001\) of \(\delta^*\)), or `tooSmall`.

---

## 2. At Infinity (`x → +∞` and `x → −∞`)

Explores end behavior and horizontal asymptotes across nine functions in either direction (`plus` for \(x \to +\infty\), default; `minus` for \(x \to -\infty\)):

| Key | Formula \(f(x)\) | Behavior as \(x \to +\infty\) | Behavior as \(x \to -\infty\) |
|---|---|---|---|
| `rational` (default) | \((2x^2 + 3)/(x^2 + 1)\) | \(2\) | \(2\) |
| `reciprocal` | \(1/x\) | \(0\) | \(0\) |
| `sqrtRatio` | \(x / \sqrt{x^2 + 1}\) | \(1\) | \(-1\) |
| `arctan` | \(\arctan x\) | \(\pi/2\) | \(-\pi/2\) |
| `decaying` | \(\sin x / x\) (envelope \(\pm 1/|x|\)) | \(0\) | \(0\) |
| `exponential` | \(e^x\) | \(+\infty\) | \(0\) |
| `slant` | \((x^2 + 1)/x\) | \(+\infty\) | \(-\infty\) |
| `cubic` | \(3x - x^3\) | \(-\infty\) | \(+\infty\) |
| `sine` | \(\sin x\) (envelope \(\pm 1\)) | `oscillates` | `oscillates` |

- **Window & table:** Log-scale window exponent \(e \in [1, 4]\) (default \(1\), step \(0.25\)) sets the plotted reach to \(W = 10^e\) (from \(10\) to \(10^4\)), plus an \(8\%\) back margin past \(x = 0\). A value table lists \(f(\pm 10^k)\) for \(k = 1, \dots, 6\).
- **Probe:** Positioned at \(x = \pm p\,W\) with normalized fraction \(p \in [0.01, 1]\) (default \(0.5\)).
- **Prediction & asymptote:** Four prediction buttons (`finite`, `plusInfinity`, `minusInfinity`, `oscillates`); once checked, any finite limit is drawn as a horizontal dashed asymptote \(y = L\).
- **Optional \(\varepsilon\text{–}N\) band (`showBand`):** Tests whether \(|f(x) - L| < \varepsilon\) for all \(x\) beyond \(\pm N\) (where \(N = \text{threshold} \cdot W\)). `infinityCounterexample` checks \(400\) even samples across \((N, W]\) (`INFINITY_LINEAR_SAMPLES`) followed by \(200\) geometric samples beyond the visible window up to \(|x| = 10^8\) (`INFINITY_GEOMETRIC_SAMPLES`, `BEYOND_WINDOW_LIMIT = 1e8`), returning the nearest witness and explicitly distinguishing whether the band fails inside or beyond the current window.

---

## Controls, Ranges & Defaults

| Control | Screen(s) | Range | Default | Step |
|---|---|---|---|---|
| Function | Approach / \(\varepsilon\text{–}\delta\) | 9 / 7 functions | `removable` / `continuous` | — |
| Zoom exponent \(z\) | Approach, \(\varepsilon\text{–}\delta\) | \([0, 3]\) (\(1\times\)–\(1000\times\)) | \(0\) | \(0.1\) |
| Left / right probe fraction | Approach | \([0.005, 1]\) | \(0.45\) | \(0.02\) (Shift: \(0.005\)) |
| Target limit \(L\) | \(\varepsilon\text{–}\delta\) | \([-3, 3]\) | \(0\) | \(0.05\) |
| Tolerance \(\varepsilon\) | \(\varepsilon\text{–}\delta\) | \([0.05, 2]\) | \(0.5\) | \(0.05\) |
| Input half-width \(\delta\) | \(\varepsilon\text{–}\delta\) | \([0.001, 1]\) | \(0.4\) | \(0.001\) |
| Function (At Infinity) | At Infinity | 9 functions | `rational` | — |
| Direction | At Infinity | `plus` (\(+\infty\)), `minus` (\(-\infty\)) | `plus` | — |
| Window exponent \(e\) | At Infinity | \([1, 4]\) (\(|x| = 10\)–\(10^4\)) | \(1\) | \(0.25\) |
| Probe fraction \(p\) | At Infinity | \([0.01, 1]\) | \(0.5\) | \(0.01\) (Shift: \(0.0025\)) |
| Show \(\varepsilon\text{–}N\) band | At Infinity | boolean | `false` | — |
| Band target \(L\) | At Infinity | \([-3, 3]\) | \(2\) | \(0.05\) |
| Band tolerance \(\varepsilon\) | At Infinity | \([0.02, 1]\) | \(0.3\) | \(0.02\) |
| Threshold fraction \(N / W\) | At Infinity | \([0, 1]\) | \(0.3\) | \(0.01\) (Shift: \(0.0025\)) |

---

## Numerical Safeguards & Simplifications

- **Floating-point overflow vs. infinity:** On the At Infinity screen, finite values that overflow IEEE-754 double precision (such as \(e^{1000}\)) are formatted as `> 1.8e+308` or `< −1.8e+308` rather than \(\pm\infty\), and vertical plot bounds are capped at \(\pm 10^{12}\) (`Y_CAP = 1e12`).
- **Overflow-safe evaluation:** `sqrtRatio` evaluates \(x / \sqrt{x^2 + 1}\) as \(\operatorname{sign}(x) / \sqrt{1 + x^{-2}}\) so large \(|x|\) never overflows \(x^2\).
- **Unresolved oscillation shading:** When \(\sin(1/x)\) or \(x\sin(1/x)\) oscillates faster than roughly one radian per pixel (\(|x - a| < \sqrt{2 \cdot \text{horizontal} / \text{plotWidth}}\)), or when \(\sin x\) / \(\sin x / x\) has fewer than \(4\) pixels per unit on At Infinity (`RESOLVABLE_PIXELS_PER_UNIT = 4`), the graph shades the exact oscillation envelope rather than showing aliased jagged segments.
- **Sampling limits:** Outside `custom` and `oscillation`, counterexample checks are numerical; the dense linear-plus-geometric grids accurately catch every violation across the library functions, and `largestDelta` bisects on the same predicate so challenge verdicts always agree with the live readout.
