/**
 * Memory-leak regression suite (fleet standard).
 *
 * List every model/view object that links Properties, adds listeners, or owns child
 * nodes, with a factory that builds a fresh instance. The shared harness in
 * tests/helpers/memoryLeak.ts (template-owned) checks that each one is garbage
 * collected after dispose() and leaves no survivors across repeated cycles
 * (idempotentDispose: true also checks a second dispose()). Add sim-specific leak
 * tests below using forceGC().
 */

import { BooleanProperty, StringProperty } from "scenerystack/axon";
import { Rectangle } from "scenerystack/scenery";
import { describe, it } from "vitest";
import { ApproachModel } from "../src/approach/model/ApproachModel.js";
import { GatedNode } from "../src/common/GatedNode.js";
import { Plot } from "../src/common/LessonView.js";
import { LimitExplorerModel } from "../src/common/model/LimitExplorerModel.js";
import { Prediction } from "../src/common/model/Prediction.js";
import { EpsilonDeltaModel } from "../src/epsilon-delta/model/EpsilonDeltaModel.js";
import { InfinityModel } from "../src/infinity/model/InfinityModel.js";
import LimitExplorerColors from "../src/LimitExplorerColors.js";
import { describeDisposalLeaks, expectNoListenerGrowth } from "./helpers/memoryLeak.js";

/** Outlive every Prediction / GatedNode instance, as scene and localized Properties do in the sim. */
const predictionRearmProperty = new BooleanProperty(false);
const gatedRevealedProperty = new BooleanProperty(false);
const gatedMessageProperty = new StringProperty("Commit to a prediction first.");
const gatedEvidenceNode = new Rectangle(0, 0, 120, 40);

describeDisposalLeaks([
  { name: "LimitExplorerModel", create: () => new LimitExplorerModel("approach") },
  { name: "ApproachModel", create: () => new ApproachModel() },
  { name: "EpsilonDeltaModel", create: () => new EpsilonDeltaModel() },
  { name: "InfinityModel", create: () => new InfinityModel() },
  // PlotHandle is file-private in LessonView: Plot.handle() builds it (with the keyboard
  // drag path) and dispose() detaches it from the plot.
  {
    name: "PlotHandle (via Plot.handle)",
    create: () =>
      new Plot(200, 150).handle({
        drag: () => undefined,
        keyboard: { name: new StringProperty("handle"), step: () => undefined },
      }),
  },
  {
    name: "Prediction",
    create: () => new Prediction(() => "exists", [predictionRearmProperty]),
    keepAlive: () => [predictionRearmProperty],
  },
  {
    name: "GatedNode",
    create: () => new GatedNode(gatedEvidenceNode, gatedRevealedProperty, gatedMessageProperty),
    keepAlive: () => [gatedEvidenceNode, gatedRevealedProperty, gatedMessageProperty],
  },
]);

describe("GatedNode listener cleanup", () => {
  it("disposes internal placeholder, label, and border listeners on shared Properties", async () => {
    await expectNoListenerGrowth(
      [
        gatedRevealedProperty,
        gatedMessageProperty,
        LimitExplorerColors.textColorProperty,
        gatedEvidenceNode.boundsProperty,
      ],
      () => {
        const node = new GatedNode(gatedEvidenceNode, gatedRevealedProperty, gatedMessageProperty);
        node.dispose();
      },
    );
  });
});
