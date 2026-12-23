/**
 * limitText.ts
 *
 * Text shared by the three screens: function values, and formulas and announcements
 * worded for a screen reader. LessonView holds the helpers common to all Calculus sims;
 * these belong to this sim only.
 */

import { localeProperty } from "scenerystack/joist";
import { StringUtils } from "scenerystack/phetcommon";
import type { Node } from "scenerystack/scenery";
import { Utterance } from "scenerystack/utterance-queue";
import { StringManager } from "../i18n/StringManager.js";
import { format } from "./LessonView.js";

/** Scientific notation such as "1.000e+6", with the locale's decimal separator. */
export function scientific(y: number, digits = 3): string {
  const [mantissa, exponent] = y.toExponential(digits).split("e");
  const formatted = new Intl.NumberFormat(localeProperty.value, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(mantissa));
  return `${formatted}e${exponent}`;
}

/** A finite function value for tables and readouts: plain when moderate, scientific when huge or tiny. */
export function finiteValue(y: number): string {
  return Math.abs(y) >= 1e6 || (y !== 0 && Math.abs(y) < 1e-4) ? scientific(y) : format(y, 6);
}

/**
 * A formula with `<sup>` markup, worded for a screen reader: "x<sup>2</sup>" becomes
 * "x squared" in the current language, not "x2".
 */
export function spokenFormula(markup: string): string {
  const strings = StringManager.getInstance().getCommonA11yStrings().formula;
  return markup
    .replace(/<sup>(.*?)<\/sup>/g, (_match, exponent: string) => {
      const words =
        exponent === "2"
          ? strings.squaredStringProperty.value
          : exponent === "3"
            ? strings.cubedStringProperty.value
            : StringUtils.fillIn(strings.powerStringProperty.value, { exponent });
      return ` ${words}`;
    })
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/ {2,}/g, " ");
}

/**
 * Returns a function that announces a readout through `node`. Announcements from one
 * announcer replace each other while they wait, so a burst of key presses is spoken once.
 */
export function createAnnouncer(node: Node): (readout: string) => void {
  const utterance = new Utterance();
  return (readout) => {
    // On screen, parts of a readout are set apart by wide gaps; speech needs a pause instead.
    utterance.alert = readout.replace(/\s{2,}(?:·\s+)?/g, ", ");
    node.addAccessibleResponse(utterance);
  };
}
