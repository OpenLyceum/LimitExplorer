import { describe, expect, it } from "vitest";
import {
  directions,
  endOf,
  InfinityModel,
  infinityCounterexample,
  infinityEntry,
  infinityExamples,
} from "../src/infinity/model/InfinityModel.js";

describe("limits at infinity library", () => {
  it("matches each finite end numerically far out", () => {
    for (const example of infinityExamples) {
      const entry = infinityEntry(example);
      for (const direction of directions) {
        const end = endOf(entry, direction);
        const x = (direction === "plus" ? 1 : -1) * 1e7;
        const y = entry.f(x);
        if (end.kind === "finite") {
          expect(Math.abs(y - end.limit), `${example} ${direction}`).toBeLessThan(1e-5);
        } else if (end.kind === "plusInfinity") {
          expect(y, `${example} ${direction}`).toBeGreaterThan(1e6);
        } else if (end.kind === "minusInfinity") {
          expect(y, `${example} ${direction}`).toBeLessThan(-1e6);
        }
      }
    }
  });

  it("keeps each envelope around the curve", () => {
    for (const example of infinityExamples) {
      const { envelope, f } = infinityEntry(example);
      if (!envelope) {
        continue;
      }
      for (const x of [-500.3, -12.7, 3.1, 40.2, 999.9]) {
        const [low, high] = envelope(x);
        expect(f(x)).toBeGreaterThanOrEqual(low - 1e-12);
        expect(f(x)).toBeLessThanOrEqual(high + 1e-12);
      }
    }
  });
});

describe("infinityCounterexample", () => {
  it("finds none once N is far enough for a finite limit", () => {
    // (2x² + 3)/(x² + 1) − 2 = 1/(x² + 1) < 0.1 once x > 3.
    expect(infinityCounterexample("rational", "plus", 2, 0.1, 4, 100)).toBeNull();
  });

  it("finds a witness when N is too small", () => {
    const x = infinityCounterexample("rational", "plus", 2, 0.1, 1, 100);
    expect(x).not.toBeNull();
    expect(Math.abs(infinityEntry("rational").f(x ?? 0) - 2)).toBeGreaterThanOrEqual(0.1);
  });

  it("looks beyond the window for a band that only looks right on it", () => {
    // On a window of 0.5, e^x stays within 1 of 1; just past it, it leaves the band.
    const x = infinityCounterexample("exponential", "plus", 1, 1, 0, 0.5);
    expect(x).not.toBeNull();
  });

  it("works toward −∞ with the right sign", () => {
    const x = infinityCounterexample("sqrtRatio", "minus", 1, 0.5, 0, 10);
    expect(x).not.toBeNull();
    expect(x ?? 0).toBeLessThan(0);
    expect(infinityCounterexample("sqrtRatio", "minus", -1, 0.5, 2, 10)).toBeNull();
  });

  it("gives the same verdict for N = 0 on every window", () => {
    for (const window of [10, 100, 1000, 1e4]) {
      for (const [example, direction, target] of [
        ["rational", "plus", 2],
        ["decaying", "plus", 0],
        ["sqrtRatio", "plus", 1],
        ["exponential", "minus", 0],
        ["reciprocal", "plus", 0],
        ["arctan", "plus", 1.55],
      ] as const) {
        const x = infinityCounterexample(example, direction, target, 0.3, 0, window);
        expect(x, `${example} on ${window}`).not.toBeNull();
        expect(Math.abs(infinityEntry(example).f(x ?? 0) - target)).toBeGreaterThan(0.3);
      }
    }
  });

  it("agrees with the exact answer when f only fails just past N", () => {
    // Each f is monotone beyond N, so its values fill the open interval between f(N) and the limit:
    // the band holds exactly when both ends are within ε of L.
    for (const [example, limit] of [
      ["rational", 2],
      ["sqrtRatio", 1],
      ["arctan", Math.PI / 2],
      ["reciprocal", 0],
    ] as const) {
      const { f } = infinityEntry(example);
      const check = (n: number, epsilon: number, window: number) => {
        for (const target of [limit, Math.round(limit * 100) / 100 + 0.1]) {
          const deviation = Math.max(Math.abs(f(n) - target), Math.abs(limit - target));
          if (Math.abs(deviation - epsilon) > 1e-8) {
            expect(
              infinityCounterexample(example, "plus", target, epsilon, n, window) === null,
              `${example}, L = ${target}, ε = ${epsilon}, N = ${n}, window ${window}`,
            ).toBe(deviation < epsilon);
          }
        }
      };
      for (const window of [10, 1000, 1e4]) {
        for (let i = 0; i < 1000; i++) {
          check((1 + (i % 40)) / 10, (1 + Math.floor(i / 40)) / 25, window);
        }
      }
    }
  });

  it("does not fail a band that f only approaches", () => {
    // 1/√(1 + 1/x²) < 1 always, so |f(x) − 0.95| < 0.05 for every x > 10.
    expect(infinityCounterexample("sqrtRatio", "plus", 0.95, 0.05, 10, 100)).toBeNull();
  });

  it("rejects the attained extremes of sin x", () => {
    for (const direction of ["plus", "minus"] as const) {
      for (const n of [0, 3, 50, 1e4]) {
        for (const window of [10, 1000, 1e4]) {
          for (const [target, epsilon] of [
            [0, 1],
            [0.9, 1.9],
            [-0.1, 1.1],
          ] as const) {
            const x = infinityCounterexample("sine", direction, target, epsilon, n, window) ?? 0;
            expect(Math.abs(x)).toBeGreaterThan(n);
            expect(Math.sign(x)).toBe(direction === "plus" ? 1 : -1);
            expect(Math.abs(Math.sin(x) - target)).toBeGreaterThan(epsilon - 1e-9);
          }
          expect(infinityCounterexample("sine", direction, 0, 1.02, n, window)).toBeNull();
        }
      }
    }
  });

  it("finds the next swing of sin x / x that leaves the band", () => {
    // Peaks beyond N: about 1/x high. The one near 48.7 is the last to reach 0.0205.
    expect(infinityCounterexample("decaying", "plus", 0, 0.0205, 46, 1e4)).toBeCloseTo(48.67, 1);
    expect(infinityCounterexample("decaying", "plus", 0, 0.0205, 49, 1e4)).toBeNull();
  });

  it("never settles for oscillation or a divergent end", () => {
    expect(infinityCounterexample("sine", "plus", 0, 0.5, 50, 100)).not.toBeNull();
    expect(infinityCounterexample("cubic", "plus", 0, 1, 50, 100)).not.toBeNull();
  });
});

describe("InfinityModel", () => {
  it("grades predictions and clears them on a new question", () => {
    const model = new InfinityModel();
    model.example.value = "exponential";
    model.prediction.commit("plusInfinity");
    expect(model.prediction.verdictProperty.value).toBe("right");

    model.direction.value = "minus";
    expect(model.prediction.choiceProperty.value).toBeNull();
    expect(model.prediction.verdictProperty.value).toBeNull();
    model.prediction.commit("minusInfinity");
    expect(model.prediction.verdictProperty.value).toBe("wrong");

    model.example.value = "sine";
    expect(model.prediction.verdictProperty.value).toBeNull();
    model.dispose();
  });

  it("keeps N, and so the verdict, when the window changes", () => {
    const model = new InfinityModel();
    model.showBand.value = true;
    model.epsilon.value = 0.02;
    for (const extent of [1, 2, 4, 1.5]) {
      model.extent.value = extent;
      expect(model.n).toBe(3);
      expect(model.witness).not.toBeNull();
    }
    model.dispose();
  });

  it("places the probe and N toward the chosen end", () => {
    const model = new InfinityModel();
    model.extent.value = 2;
    model.probe.value = 0.5;
    model.setThreshold(30);
    expect(model.probeX).toBeCloseTo(50);
    expect(model.n).toBeCloseTo(30);
    model.direction.value = "minus";
    expect(model.probeX).toBeCloseTo(-50);
    expect(model.n).toBeCloseTo(-30);
    model.setThreshold(500);
    expect(model.n).toBeCloseTo(-100);
    model.reset();
    expect(model.direction.value).toBe("plus");
    model.dispose();
  });
});
