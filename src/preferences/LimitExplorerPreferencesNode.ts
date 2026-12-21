/**
 * LimitExplorerPreferencesNode.ts
 *
 * Custom preferences UI shown in Preferences → Simulation. Controls are bound
 * to LimitExplorerPreferencesModel Properties (whose initial values come from
 * limitExplorerQueryParameters).
 */

import { Text, VBox } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { Checkbox } from "scenerystack/sun";
import type { Tandem } from "scenerystack/tandem";
import { StringManager } from "../i18n/StringManager.js";
import LimitExplorerColors from "../LimitExplorerColors.js";
import LimitExplorerNamespace from "../LimitExplorerNamespace.js";
import type { LimitExplorerPreferencesModel } from "./LimitExplorerPreferencesModel.js";

export class LimitExplorerPreferencesNode extends VBox {
  public constructor(preferencesModel: LimitExplorerPreferencesModel, tandem?: Tandem) {
    const prefStrings = StringManager.getInstance().getPreferences();

    // The Preferences dialog is always white, so use the dark "light control surface"
    // colors (readable on white in both default and projector profiles), not textColorProperty
    // (which is near-white in default mode and would be invisible on the white dialog).
    const header = new Text(prefStrings.titleStringProperty, {
      font: new PhetFont({ size: 18, weight: "bold" }),
      fill: LimitExplorerColors.controlSurfaceTextColorProperty,
    });

    const predictFirstCheckbox = new Checkbox(
      preferencesModel.predictFirstProperty,
      new Text(prefStrings.predictFirstStringProperty, {
        font: new PhetFont(14),
        fill: LimitExplorerColors.controlSurfaceTextColorProperty,
      }),
      {
        checkboxColor: LimitExplorerColors.controlSurfaceTextColorProperty,
        checkboxColorBackground: LimitExplorerColors.controlSurfaceColorProperty,
        spacing: 8,
        ...(tandem && { tandem: tandem.createTandem("predictFirstCheckbox") }),
      },
    );

    super({
      align: "left",
      spacing: 12,
      children: [header, predictFirstCheckbox],
    });
  }
}

LimitExplorerNamespace.register("LimitExplorerPreferencesNode", LimitExplorerPreferencesNode);
