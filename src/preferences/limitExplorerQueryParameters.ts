/**
 * limitExplorerQueryParameters.ts
 *
 * Sim-specific startup query parameters. This is the single place where every
 * sim-specific query parameter is declared and documented. Public-facing
 * parameters (intended for end users / sharing links) must set `public: true`.
 *
 * ── How to add a query parameter ──────────────────────────────────────────────
 * 1. Add an entry below with a `type`, `defaultValue`, and (if user-facing)
 *    `public: true`. Add `isValidValue` to bound numeric ranges.
 * 2. If it should also be user-editable at runtime, surface it as a preference
 *    in LimitExplorerPreferencesModel (initialize that Property from this query parameter).
 *
 * Usage: append e.g. `?approachFunction=oscillation&predictFirst=false` to the sim URL.
 */

import { logGlobal } from "scenerystack/phet-core";
import { QueryStringMachine } from "scenerystack/query-string-machine";
import { examples } from "../common/model/LimitExplorerModel.js";
import LimitExplorerNamespace from "../LimitExplorerNamespace.js";

const limitExplorerQueryParameters = QueryStringMachine.getAll({
  /**
   * Whether the Approach and At Infinity screens hide the table of values until
   * the student predicts the kind of limit. On by default: committing to a
   * prediction before seeing the numbers is the point of the lesson. Turn it
   * off for a teacher-led demonstration or a review session where the table
   * should be visible from the start; the prediction buttons still work.
   */
  predictFirst: {
    type: "boolean",
    defaultValue: true,
    public: true,
  },

  /**
   * Function the Approach screen opens on (and returns to on Reset All):
   * `continuous` (x² at 1), `removable` ((x² − 1)/(x − 1) at 1, the default),
   * `sinc` (sin x / x at 0), `jump` (⌊x⌋ at 1), `reciprocal` (1/x at 0),
   * `inverseSquare` (1/x² at 0), `oscillation` (sin(1/x) at 0), `squeeze`
   * (x sin(1/x) at 0) or `custom` (the piecewise function the student shapes).
   * Lets a worksheet link straight to the discontinuity it is about.
   */
  approachFunction: {
    type: "string",
    defaultValue: "removable",
    validValues: [...examples],
    public: true,
  },
});

LimitExplorerNamespace.register("limitExplorerQueryParameters", limitExplorerQueryParameters);

// Log query parameters (for the console / PhET-iO).
logGlobal("phet.chipper.queryParameters");

export default limitExplorerQueryParameters;
