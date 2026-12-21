/**
 * LimitExplorerPreferencesModel.ts
 *
 * Model for the simulation-specific preferences shown in Preferences →
 * Simulation. Each preference Property takes its initial value from the
 * corresponding query parameter in limitExplorerQueryParameters.
 *
 * The sim's one preference is whether the table of values stays hidden until
 * the student predicts the kind of limit.
 */

import { BooleanProperty } from "scenerystack/axon";
import type { Tandem } from "scenerystack/tandem";
import LimitExplorerNamespace from "../LimitExplorerNamespace.js";
import limitExplorerQueryParameters from "./limitExplorerQueryParameters.js";

export class LimitExplorerPreferencesModel {
  /** Whether the Approach and At Infinity tables of values wait for a prediction. */
  public readonly predictFirstProperty: BooleanProperty;

  public constructor(tandem?: Tandem) {
    this.predictFirstProperty = new BooleanProperty(
      limitExplorerQueryParameters.predictFirst,
      tandem ? { tandem: tandem.createTandem("predictFirstProperty") } : undefined,
    );
  }

  public reset(): void {
    this.predictFirstProperty.reset();
  }
}

LimitExplorerNamespace.register("LimitExplorerPreferencesModel", LimitExplorerPreferencesModel);
