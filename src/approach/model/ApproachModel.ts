import { type Example, LimitExplorerModel } from "../../common/model/LimitExplorerModel.js";

export class ApproachModel extends LimitExplorerModel {
  public constructor(initialExample?: Example) {
    super("approach", initialExample);
  }
}
