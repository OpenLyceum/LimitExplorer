/**
 * By-hand headless soak: npm run test:soak:headless (never in CI).
 *
 * List the screens exactly as main.ts builds them. The harness in
 * tests/helpers/headlessSoak.ts (template-owned) presses every control, sets every slider,
 * steps, switches screens, flips the color profile and locale, presses Reset All, and
 * fails when listener counts, node counts or retained heap rise after every round.
 *
 * Add `actions` for what only this sim can do (record/clear, add/remove objects) and
 * `exclude` for controls that must not be pressed headless.
 */

import { StringProperty } from "scenerystack/axon";
import { Tandem } from "scenerystack/tandem";
import { ApproachScreen } from "../../src/approach/ApproachScreen.js";
import { EpsilonDeltaScreen } from "../../src/epsilon-delta/EpsilonDeltaScreen.js";
import { InfinityScreen } from "../../src/infinity/InfinityScreen.js";
import LimitExplorerColors from "../../src/LimitExplorerColors.js";
import { LimitExplorerPreferencesModel } from "../../src/preferences/LimitExplorerPreferencesModel.js";
import { describeHeadlessSoak } from "../helpers/headlessSoak.js";

describeHeadlessSoak({
  screens: () => {
    const preferences = new LimitExplorerPreferencesModel();
    return [
      new ApproachScreen(preferences, { name: new StringProperty("Approach"), tandem: Tandem.OPT_OUT }),
      new EpsilonDeltaScreen({ name: new StringProperty("Epsilon–Delta"), tandem: Tandem.OPT_OUT }),
      new InfinityScreen(preferences, { name: new StringProperty("Infinity"), tandem: Tandem.OPT_OUT }),
    ];
  },
  tracked: () => ({ LimitExplorerColors }),
});
