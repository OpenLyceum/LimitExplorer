/** Number formatting, spoken formulas and slider key steps. */
import { NumberProperty, StringProperty } from "scenerystack/axon";
import { localeProperty } from "scenerystack/joist";
import { HSlider } from "scenerystack/sun";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { format, slider } from "../src/common/LessonView.js";
import { finiteValue, scientific, spokenFormula } from "../src/common/limitText.js";

const originalStrings = window.phet["chipper"].strings;

// The shared setup registers only English; without the others, a language change falls back to it.
beforeAll(() => {
  window.phet["chipper"].strings = { ...originalStrings, fr: {}, es: {} };
});

afterAll(() => {
  window.phet["chipper"].strings = originalStrings;
});

afterEach(() => {
  localeProperty.value = "en";
});

describe("numbers", () => {
  it("never shows a negative zero", () => {
    expect(format(-0)).toBe("0");
    expect(format(-0.001)).toBe("0");
    expect(format(-0.01)).toBe("-0.01");
  });

  it("uses the locale's decimal separator, in scientific notation too", () => {
    expect(finiteValue(1e6)).toBe("1.000e+6");
    expect(finiteValue(0.55)).toBe("0.55");
    expect(scientific(Number.MAX_VALUE, 1)).toBe("1.8e+308");
    for (const locale of ["fr", "es"] as const) {
      localeProperty.value = locale;
      expect(finiteValue(-1.5e-7)).toBe("-1,500e-7");
      expect(finiteValue(0.55)).toBe("0,55");
    }
  });
});

describe("spokenFormula", () => {
  it("words exponents in the current language", () => {
    expect(spokenFormula("1/x<sup>2</sup>,   a = 0")).toBe("1/x squared, a = 0");
    expect(spokenFormula("3x − x<sup>3</sup>")).toBe("3x − x cubed");
    expect(spokenFormula("e<sup>x</sup>")).toBe("e to the power x");
    expect(spokenFormula("x (x &lt; 0)")).toBe("x (x < 0)");
    localeProperty.value = "fr";
    expect(spokenFormula("x<sup>2</sup>")).toBe("x au carré");
    localeProperty.value = "es";
    expect(spokenFormula("e<sup>x</sup>")).toBe("e elevado a x");
  });
});

describe("slider", () => {
  it("never moves farther with Shift than without", () => {
    const label = new StringProperty("δ");
    const steps = (options?: { arrowStep: number }) => {
      const value = new NumberProperty(0.4);
      const box = slider(label, value, 0.001, 1, 3, undefined, 0.001, undefined, undefined, options);
      const control = box.children.find((child) => child instanceof HSlider)!;
      const result = [control.shiftKeyboardStep, control.keyboardStep, control.pageKeyboardStep];
      box.dispose();
      return result;
    };
    expect(steps()).toEqual([0.001, 0.001, 0.1]);
    expect(steps({ arrowStep: 0.01 })).toEqual([0.001, 0.01, 0.1]);
  });
});
