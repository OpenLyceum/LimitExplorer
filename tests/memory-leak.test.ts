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

import { StringProperty } from "scenerystack/axon";
import { ApproachModel } from "../src/approach/model/ApproachModel.js";
import { Plot } from "../src/common/LessonView.js";
import { LimitExplorerModel } from "../src/common/model/LimitExplorerModel.js";
import { EpsilonDeltaModel } from "../src/epsilon-delta/model/EpsilonDeltaModel.js";
import { InfinityModel } from "../src/infinity/model/InfinityModel.js";
import { describeDisposalLeaks } from "./helpers/memoryLeak.js";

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
]);
