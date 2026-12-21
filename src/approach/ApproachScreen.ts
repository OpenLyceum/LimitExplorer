/**
 * ApproachScreen.ts
 *
 * The top-level Screen component. It wires together the model and view
 * factories and passes screen-level options (name, background color, tandem)
 * to the parent Screen class.
 *
 * Registered in the screens array in src/main.ts. Its home-screen and navigation-bar
 * icons come from createApproachIcon() in src/common/LimitExplorerScreenIcons.ts
 * (see doc/multi-screen.md).
 */
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import type { ScreenOptions } from "scenerystack/sim";
import { Screen } from "scenerystack/sim";
import type { Tandem } from "scenerystack/tandem";
import { createApproachIcon } from "../common/LimitExplorerScreenIcons.js";
import { examples } from "../common/model/LimitExplorerModel.js";
import LimitExplorerColors from "../LimitExplorerColors.js";
import type { LimitExplorerPreferencesModel } from "../preferences/LimitExplorerPreferencesModel.js";
import limitExplorerQueryParameters from "../preferences/limitExplorerQueryParameters.js";
import { ApproachModel } from "./model/ApproachModel.js";
import { ApproachKeyboardHelpContent } from "./view/ApproachKeyboardHelpContent.js";
import { ApproachScreenView } from "./view/ApproachScreenView.js";

// Require tandem to be explicit — accidental omission would break PhET-iO.
type ApproachScreenOptions = ScreenOptions & { tandem: Tandem };

export class ApproachScreen extends Screen<ApproachModel, ApproachScreenView> {
  public constructor(preferences: LimitExplorerPreferencesModel, options: ApproachScreenOptions) {
    super(
      // Model factory — called once when the screen is first shown
      () => new ApproachModel(examples.find((example) => example === limitExplorerQueryParameters.approachFunction)),
      // View factory — receives the model instance
      (model) => new ApproachScreenView(model, preferences),
      optionize<ApproachScreenOptions, EmptySelfOptions, ScreenOptions>()(
        {
          backgroundColorProperty: LimitExplorerColors.backgroundColorProperty,
          createKeyboardHelpNode: () => new ApproachKeyboardHelpContent(),
          homeScreenIcon: createApproachIcon(),
          navigationBarIcon: createApproachIcon(),
        },
        options,
      ),
    );
  }
}
