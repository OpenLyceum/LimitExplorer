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

  it("never settles for oscillation or a divergent end", () => {
    expect(infinityCounterexample("sine", "plus", 0, 0.5, 50, 100)).not.toBeNull();
    expect(infinityCounterexample("cubic", "plus", 0, 1, 50, 100)).not.toBeNull();
  });
});

describe("InfinityModel", () => {
  it("grades predictions and clears them on a new question", () => {
    const model = new InfinityModel();
    model.example.value = "exponential";
    model.prediction.value = "plusInfinity";
    model.checkPrediction();
    expect(model.predictionVerdict.value).toBe("right");

    model.direction.value = "minus";
    expect(model.prediction.value).toBeNull();
    expect(model.predictionVerdict.value).toBeNull();
    model.prediction.value = "minusInfinity";
    model.checkPrediction();
    expect(model.predictionVerdict.value).toBe("wrong");

    model.example.value = "sine";
    expect(model.predictionVerdict.value).toBeNull();
    model.dispose();
  });

  it("places the probe and N toward the chosen end", () => {
    const model = new InfinityModel();
    model.extent.value = 2;
    model.probe.value = 0.5;
    model.threshold.value = 0.3;
    expect(model.probeX).toBeCloseTo(50);
    expect(model.n).toBeCloseTo(30);
    model.direction.value = "minus";
    expect(model.probeX).toBeCloseTo(-50);
    model.reset();
    expect(model.direction.value).toBe("plus");
    model.dispose();
  });
});
