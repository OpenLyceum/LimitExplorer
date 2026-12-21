/**
 * InfinityScreen.ts
 *
 * The top-level Screen component. It wires together the model and view
 * factories and passes screen-level options (name, background color, tandem)
 * to the parent Screen class.
 *
 * Registered in the screens array in src/main.ts. Its home-screen and navigation-bar
 * icons come from createInfinityIcon() in src/common/LimitExplorerScreenIcons.ts
 * (see doc/multi-screen.md).
 */
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import type { ScreenOptions } from "scenerystack/sim";
import { Screen } from "scenerystack/sim";
import type { Tandem } from "scenerystack/tandem";
import { createInfinityIcon } from "../common/LimitExplorerScreenIcons.js";
import LimitExplorerColors from "../LimitExplorerColors.js";
import type { LimitExplorerPreferencesModel } from "../preferences/LimitExplorerPreferencesModel.js";
import { InfinityModel } from "./model/InfinityModel.js";
import { InfinityKeyboardHelpContent } from "./view/InfinityKeyboardHelpContent.js";
import { InfinityScreenView } from "./view/InfinityScreenView.js";

// Require tandem to be explicit — accidental omission would break PhET-iO.
type InfinityScreenOptions = ScreenOptions & { tandem: Tandem };

export class InfinityScreen extends Screen<InfinityModel, InfinityScreenView> {
  public constructor(preferences: LimitExplorerPreferencesModel, options: InfinityScreenOptions) {
    super(
      // Model factory — called once when the screen is first shown
      () => new InfinityModel(),
      // View factory — receives the model instance
      (model) => new InfinityScreenView(model, preferences),
      optionize<InfinityScreenOptions, EmptySelfOptions, ScreenOptions>()(
        {
          backgroundColorProperty: LimitExplorerColors.backgroundColorProperty,
          createKeyboardHelpNode: () => new InfinityKeyboardHelpContent(),
          homeScreenIcon: createInfinityIcon(),
          navigationBarIcon: createInfinityIcon(),
        },
        options,
      ),
    );
  }
}
