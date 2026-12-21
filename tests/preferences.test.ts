/**
 * Query parameters and preferences: the ?approachFunction startup preset and the
 * live "predictFirst" preference that gates the table of values.
 */
import type { Node } from "scenerystack/scenery";
import { describe, expect, it } from "vitest";
import { ApproachModel } from "../src/approach/model/ApproachModel.js";
import { ApproachScreenView } from "../src/approach/view/ApproachScreenView.js";
import { GatedNode } from "../src/common/GatedNode.js";
import { InfinityModel } from "../src/infinity/model/InfinityModel.js";
import { InfinityScreenView } from "../src/infinity/view/InfinityScreenView.js";
import { LimitExplorerPreferencesModel } from "../src/preferences/LimitExplorerPreferencesModel.js";

function findGatedNode(root: Node): GatedNode {
  const stack: Node[] = [root];
  while (stack.length > 0) {
    const node = stack.pop()!;
    if (node instanceof GatedNode) {
      return node;
    }
    stack.push(...node.children);
  }
  throw new Error("no GatedNode in the view");
}

/** The evidence is the GatedNode's first child; the placeholder is the second. */
function tableVisible(gate: GatedNode): boolean {
  return gate.children[0]!.visible;
}

describe("approachFunction startup preset", () => {
  it("starts on, and resets to, the requested function", () => {
    const model = new ApproachModel("oscillation");
    expect(model.example.value).toBe("oscillation");
    model.example.value = "jump";
    model.reset();
    expect(model.example.value).toBe("oscillation");
    model.dispose();
  });

  it("keeps the removable-discontinuity default without a preset", () => {
    const model = new ApproachModel();
    expect(model.example.value).toBe("removable");
    model.dispose();
  });
});

describe("predictFirst preference", () => {
  it("defaults on and resets", () => {
    const preferences = new LimitExplorerPreferencesModel();
    expect(preferences.predictFirstProperty.value).toBe(true);
    preferences.predictFirstProperty.value = false;
    preferences.reset();
    expect(preferences.predictFirstProperty.value).toBe(true);
  });

  it("shows the Approach table of values live when turned off", () => {
    const preferences = new LimitExplorerPreferencesModel();
    const model = new ApproachModel();
    const gate = findGatedNode(new ApproachScreenView(model, preferences));
    expect(tableVisible(gate)).toBe(false);
    preferences.predictFirstProperty.value = false;
    expect(tableVisible(gate)).toBe(true);
    preferences.predictFirstProperty.value = true;
    expect(tableVisible(gate)).toBe(false);
    model.prediction.commit("finite");
    expect(tableVisible(gate)).toBe(true);
  });

  it("shows the At Infinity table of values live when turned off", () => {
    const preferences = new LimitExplorerPreferencesModel();
    const gate = findGatedNode(new InfinityScreenView(new InfinityModel(), preferences));
    expect(tableVisible(gate)).toBe(false);
    preferences.predictFirstProperty.value = false;
    expect(tableVisible(gate)).toBe(true);
  });
});
