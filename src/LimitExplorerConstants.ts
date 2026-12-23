/**
 * LimitExplorerConstants.ts
 *
 * Central repository for every named numeric constant used across the
 * simulation. Bare numbers that carry semantic meaning (sizes, margins,
 * physics defaults, ranges) belong here rather than inline in model or view
 * code, so they are named, documented, and changed in one place.
 *
 * Conventions
 * ───────────
 *  - Model / math values note their unit in a comment on each value.
 *  - Layout / chrome values are in screen pixels.
 *  - Colour strings live in LimitExplorerColors.ts, not here.
 *  - Computed expressions (e.g. `2 * Math.PI`) may stay inline.
 *
 * LAYOUT matches the other Calculus I sims (Mean Value Theorem, Riemann Sum
 * Builder, Related Rates) — keep those copies in sync.
 */

import LimitExplorerNamespace from "./LimitExplorerNamespace.js";

// ── Layout / chrome (screen pixels) ───────────────────────────────────────────

/** Margin between the screen edge and edge-anchored controls (e.g. Reset All). */
export const SCREEN_VIEW_MARGIN = 20;

/**
 * Corner radius shared by control panels and dialogs.
 * @public
 */
export const PANEL_CORNER_RADIUS = 6;

/**
 * Shared lesson scaffold: plot left, panel right, notes under the plot.
 * Keys stay camelCase to match LessonView usage across the Calculus I fleet.
 */
export const LAYOUT = {
  inset: 32,
  gap: 24,
  plotWidth: 610,
  plotHeight: 360,
  panelWidth: 320,
  panelHeight: 430,
  top: 107,
  notesGap: 14,
};

// ── Model / numerics ──────────────────────────────────────────────────────────

/** Even samples of (0, δ) when searching for an ε–δ counterexample. */
export const LINEAR_SAMPLES = 400;

/** Geometric samples toward 0 when searching for an ε–δ counterexample. */
export const GEOMETRIC_SAMPLES = 160;

/**
 * Slack when |f(x) − L| is compared with ε, so that an exact tie such as |0.9 − 1| = 0.1
 * is not decided by floating-point rounding.
 */
export const TIE_TOLERANCE = 1e-12;

/** Even samples between N and the window's edge when searching for an ε–N counterexample. */
export const INFINITY_LINEAR_SAMPLES = 400;

/** Geometric samples closing in on N from one even step beyond it, 20 per decade. */
export const INFINITY_NEAR_SAMPLES = 160;

/** Geometric samples beyond the window's edge when searching for an ε–N counterexample. */
export const INFINITY_GEOMETRIC_SAMPLES = 200;

/** How far out (|x|) the ε–N search looks past the window. */
export const BEYOND_WINDOW_LIMIT = 1e8;

LimitExplorerNamespace.register("LimitExplorerConstants", {
  SCREEN_VIEW_MARGIN,
  PANEL_CORNER_RADIUS,
  LAYOUT,
  LINEAR_SAMPLES,
  GEOMETRIC_SAMPLES,
  TIE_TOLERANCE,
  INFINITY_LINEAR_SAMPLES,
  INFINITY_NEAR_SAMPLES,
  INFINITY_GEOMETRIC_SAMPLES,
  BEYOND_WINDOW_LIMIT,
});
