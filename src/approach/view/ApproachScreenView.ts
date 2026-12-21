import { LimitExplorerView } from "../../common/LimitExplorerView.js";
import type { LimitExplorerPreferencesModel } from "../../preferences/LimitExplorerPreferencesModel.js";
import type { ApproachModel } from "../model/ApproachModel.js";

export class ApproachScreenView extends LimitExplorerView {
  public constructor(model: ApproachModel, preferences: LimitExplorerPreferencesModel) {
    super(model, preferences.predictFirstProperty);
  }
}
