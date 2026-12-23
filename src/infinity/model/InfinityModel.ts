import { BooleanProperty, NumberProperty, StringUnionProperty } from "scenerystack/axon";
import { Range, toFixedNumber } from "scenerystack/dot";
import type { TModel } from "scenerystack/joist";
import { Prediction } from "../../common/model/Prediction.js";
import {
  BEYOND_WINDOW_LIMIT,
  INFINITY_GEOMETRIC_SAMPLES,
  INFINITY_LINEAR_SAMPLES,
  INFINITY_NEAR_SAMPLES,
  TIE_TOLERANCE,
} from "../../LimitExplorerConstants.js";

export const infinityExamples = [
  "rational",
  "reciprocal",
  "sqrtRatio",
  "arctan",
  "decaying",
  "exponential",
  "slant",
  "cubic",
  "sine",
] as const;
export type InfinityExample = (typeof infinityExamples)[number];

export const directions = ["plus", "minus"] as const;
export type Direction = (typeof directions)[number];

/** What f(x) does as x → ±∞; the student predicts one of these. */
export const infinityKinds = ["finite", "plusInfinity", "minusInfinity", "oscillates"] as const;
export type InfinityKind = (typeof infinityKinds)[number];

/** The behaviour at one end: its kind, and the limit when it is finite. */
type End = { readonly kind: InfinityKind; readonly limit: number };

/**
 * One function studied far from the origin. `plus` and `minus` describe x → +∞ and x → −∞.
 * `envelope`, for an oscillating function, bounds it at x, so the view can shade swings too
 * fast to draw on a wide window. `extrema` lists the distances |x| > n of its next peak and
 * trough, where an oscillating function strays farthest from any L.
 */
export type InfinityEntry = {
  readonly id: InfinityExample;
  readonly label: string;
  readonly f: (x: number) => number;
  readonly plus: End;
  readonly minus: End;
  readonly envelope?: (x: number) => readonly [number, number];
  readonly extrema?: (n: number) => readonly number[];
};

const finite = (limit: number): End => ({ kind: "finite", limit });
const up: End = { kind: "plusInfinity", limit: Number.POSITIVE_INFINITY };
const down: End = { kind: "minusInfinity", limit: Number.NEGATIVE_INFINITY };
const swinging: End = { kind: "oscillates", limit: Number.NaN };

/** Distances π/2 + kπ > n of the next two extremes of sin x: one peak and one trough. */
function sineExtrema(n: number): number[] {
  const k = Math.max(0, Math.floor(n / Math.PI - 0.5) + 1);
  return [k, k + 1].map((turns) => Math.PI / 2 + turns * Math.PI);
}

/**
 * The next extremes of sin x / x, where tan x = x: just inside those of sin x. The series is
 * accurate to 1e-3 at the first one and better farther out. One extra covers a shift past n.
 */
function decayingExtrema(n: number): number[] {
  const [first = 0, second = 0] = sineExtrema(n);
  return [first, second, second + Math.PI].map((q) => q - 1 / q - 2 / (3 * q ** 3));
}

const library: Readonly<Record<InfinityExample, InfinityEntry>> = {
  rational: {
    id: "rational",
    label: "f(x) = (2x<sup>2</sup> + 3) / (x<sup>2</sup> + 1)",
    f: (x) => (2 * x * x + 3) / (x * x + 1),
    plus: finite(2),
    minus: finite(2),
  },
  reciprocal: {
    id: "reciprocal",
    label: "f(x) = 1/x",
    f: (x) => 1 / x,
    plus: finite(0),
    minus: finite(0),
  },
  sqrtRatio: {
    id: "sqrtRatio",
    label: "f(x) = x / √(x<sup>2</sup> + 1)",
    // x / √(x² + 1), written so that huge |x| does not overflow x².
    f: (x) => Math.sign(x) / Math.sqrt(1 + 1 / (x * x)),
    plus: finite(1),
    minus: finite(-1),
  },
  arctan: {
    id: "arctan",
    label: "f(x) = arctan x",
    f: Math.atan,
    plus: finite(Math.PI / 2),
    minus: finite(-Math.PI / 2),
  },
  decaying: {
    id: "decaying",
    label: "f(x) = sin x / x",
    f: (x) => (x === 0 ? 1 : Math.sin(x) / x),
    plus: finite(0),
    minus: finite(0),
    envelope: (x) => [-1 / Math.abs(x), 1 / Math.abs(x)],
    extrema: decayingExtrema,
  },
  exponential: {
    id: "exponential",
    label: "f(x) = e<sup>x</sup>",
    f: Math.exp,
    plus: up,
    minus: finite(0),
  },
  slant: {
    id: "slant",
    label: "f(x) = (x<sup>2</sup> + 1) / x",
    f: (x) => x + 1 / x,
    plus: up,
    minus: down,
  },
  cubic: {
    id: "cubic",
    label: "f(x) = 3x − x<sup>3</sup>",
    f: (x) => 3 * x - x * x * x,
    plus: down,
    minus: up,
  },
  sine: {
    id: "sine",
    label: "f(x) = sin x",
    f: Math.sin,
    plus: swinging,
    minus: swinging,
    envelope: () => [-1, 1],
    extrema: sineExtrema,
  },
};

export function infinityEntry(example: InfinityExample): InfinityEntry {
  return library[example];
}

/**
 * The behaviour of an entry at the chosen end.
 * @internal Exported for unit tests (`tests/infinity.test.ts`); not part of the application API.
 */
export function endOf(entry: InfinityEntry, direction: Direction): End {
  return direction === "plus" ? entry.plus : entry.minus;
}

/**
 * An x beyond N (toward the chosen infinity) where |f(x) − L| ≥ ε, or null if none turns up.
 * The search is even across the window, then geometric back toward N, so that the verdict does
 * not depend on how wide the window is; then come the next extremes of an oscillation; and last
 * geometric steps out to BEYOND_WINDOW_LIMIT, for a band that only looks right on this window.
 * The first witness in that order is returned, which favors one visibly beyond N.
 * @internal Exported for unit tests (`tests/infinity.test.ts`); not part of the application API.
 */
export function infinityCounterexample(
  example: InfinityExample,
  direction: Direction,
  target: number,
  epsilon: number,
  n: number,
  window: number,
): number | null {
  const { f, extrema } = library[example];
  const sign = direction === "plus" ? 1 : -1;
  const start = Math.max(n, 0);
  const inside = Array.from(
    { length: INFINITY_LINEAR_SAMPLES },
    (_, i) => start + ((window - start) * (i + 1)) / INFINITY_LINEAR_SAMPLES,
  );
  const near = Array.from(
    { length: INFINITY_NEAR_SAMPLES },
    (_, i) => start + (window / INFINITY_LINEAR_SAMPLES) * 10 ** (-i / 20),
  );
  const from = Math.max(start, window);
  const ratio = (BEYOND_WINDOW_LIMIT / Math.max(from, 1)) ** (1 / INFINITY_GEOMETRIC_SAMPLES);
  const beyond = Array.from({ length: INFINITY_GEOMETRIC_SAMPLES }, (_, i) => Math.max(from, 1) * ratio ** (i + 1));
  // sin x takes the values ±1, so a tie with ε is a failure. The other functions with a limit
  // only come arbitrarily close to their bounds, so a tie is rounding, not a failure.
  const failing = epsilon + (example === "sine" ? -TIE_TOLERANCE : TIE_TOLERANCE);
  for (const distance of [...inside, ...near, ...(extrema?.(start) ?? []), ...beyond]) {
    if (distance <= start) {
      continue;
    }
    const x = sign * distance;
    const y = f(x);
    if (!Number.isFinite(y) || Math.abs(y - target) >= failing) {
      return x;
    }
  }
  return null;
}

export class InfinityModel implements TModel {
  public readonly example = new StringUnionProperty<InfinityExample>("rational", { validValues: infinityExamples });
  public readonly direction = new StringUnionProperty<Direction>("plus", { validValues: directions });
  /** The window reaches |x| = 10^extent. */
  public readonly extent = new NumberProperty(1, { range: new Range(1, 4) });
  /** The probe's distance out, as a fraction of the window. */
  public readonly probe = new NumberProperty(0.5, { range: new Range(0.01, 1) });
  /** Whether the ε–N band is shown and judged. */
  public readonly showBand = new BooleanProperty(false);
  public readonly target = new NumberProperty(2, { range: new Range(-3, 3) });
  public readonly epsilon = new NumberProperty(0.3, { range: new Range(0.02, 1) });
  /**
   * The distance |N| from 0 toward the chosen infinity: the band claims |f(x) − L| < ε for
   * every x beyond it. In x units, so widening the window does not change the claim.
   */
  public readonly threshold = new NumberProperty(3, { range: new Range(0, 1e4) });
  /** The student's prediction; the far-out table stays hidden until it is made. A new function or end asks again. */
  public readonly prediction = new Prediction<InfinityKind>(() => this.end.kind, [this.example, this.direction]);

  private readonly properties = [
    this.example,
    this.direction,
    this.extent,
    this.probe,
    this.showBand,
    this.target,
    this.epsilon,
    this.threshold,
    this.prediction,
  ] as const;

  public get entry(): InfinityEntry {
    return library[this.example.value];
  }

  public get end(): End {
    return endOf(this.entry, this.direction.value);
  }

  /** +1 toward +∞, −1 toward −∞. */
  public get sign(): 1 | -1 {
    return this.direction.value === "plus" ? 1 : -1;
  }

  /** The window's reach |x| = 10^extent. */
  public get window(): number {
    return 10 ** this.extent.value;
  }

  public get probeX(): number {
    return this.sign * this.probe.value * this.window;
  }

  /** N as an x value: negative toward −∞. */
  public get n(): number {
    return this.sign * this.threshold.value;
  }

  /** The step for moving N by hand: 0.1 on a window of 10, up to 100 on a window of 10⁴. */
  public get thresholdStep(): number {
    return 10 ** (Math.floor(this.extent.value) - 2);
  }

  /** Moves N to a distance from 0, kept on the visible window. */
  public setThreshold(distance: number): void {
    this.threshold.value = toFixedNumber(Math.max(0, Math.min(this.window, distance)), 4);
  }

  public get witness(): number | null {
    return infinityCounterexample(
      this.example.value,
      this.direction.value,
      this.target.value,
      this.epsilon.value,
      this.threshold.value,
      this.window,
    );
  }

  public reset(): void {
    for (const property of this.properties) {
      property.reset();
    }
  }

  public dispose(): void {
    for (const property of this.properties) {
      property.dispose();
    }
  }
}
