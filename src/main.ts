/**
 * main.ts
 *
 * Entry point for the simulation. Initializes SceneryStack, creates the
 * screens, and starts the main event loop.
 *
 * !! CRITICAL IMPORT ORDER !!
 * brand.js MUST be the first import. Each module imports the next, so the import nesting is
 *
 *   main → brand → splash → assert → init
 *
 * and therefore the actual EXECUTION order (deepest import runs first) is the reverse:
 *
 *   init → assert → splash → brand → main
 *
 * SceneryStack requires this exact load order. Never reorder these imports.
 */

// brand.js MUST be first; importing it runs the whole chain (init→assert→splash→brand) before main.
import "./brand.js";

import { onReadyToLaunch, PreferencesModel, Sim } from "scenerystack/sim";
import { Tandem } from "scenerystack/tandem";
import { ApproachScreen } from "./approach/ApproachScreen.js";
import { EpsilonDeltaScreen } from "./epsilon-delta/EpsilonDeltaScreen.js";
import { StringManager } from "./i18n/StringManager.js";
import { InfinityScreen } from "./infinity/InfinityScreen.js";
import LimitExplorerColors from "./LimitExplorerColors.js";
import { LimitExplorerPreferencesModel } from "./preferences/LimitExplorerPreferencesModel.js";
import { LimitExplorerPreferencesNode } from "./preferences/LimitExplorerPreferencesNode.js";

onReadyToLaunch(() => {
  const stringManager = StringManager.getInstance();

  // Simulation-specific preferences; initial values come from limitExplorerQueryParameters.
  const simPreferences = new LimitExplorerPreferencesModel(Tandem.ROOT.createTandem("preferences"));

  const screens = [
    new ApproachScreen(simPreferences, {
      name: stringManager.getScreenNames().approachStringProperty,
      tandem: Tandem.ROOT.createTandem("approachScreen"),
      backgroundColorProperty: LimitExplorerColors.backgroundColorProperty,
    }),
    new EpsilonDeltaScreen({
      name: stringManager.getScreenNames().epsilonDeltaStringProperty,
      tandem: Tandem.ROOT.createTandem("epsilonDeltaScreen"),
      backgroundColorProperty: LimitExplorerColors.backgroundColorProperty,
    }),
    new InfinityScreen(simPreferences, {
      name: stringManager.getScreenNames().infinityStringProperty,
      tandem: Tandem.ROOT.createTandem("infinityScreen"),
      backgroundColorProperty: LimitExplorerColors.backgroundColorProperty,
    }),
  ];

  const sim = new Sim(stringManager.getTitleStringProperty(), screens, {
    preferencesModel: new PreferencesModel({
      visualOptions: {
        // Adds a "Projector Mode" toggle in Preferences → Visual
        supportsProjectorMode: true,
        // Adds the Preferences → Visual toggle for mouse/touch hover highlights.
        // Keyboard focus highlights are always on. See Baton ACCESSIBILITY.md → Feature flags.
        supportsInteractiveHighlights: true,
      },
      simulationOptions: {
        customPreferences: [
          {
            createContent: (tandem: Tandem) => new LimitExplorerPreferencesNode(simPreferences, tandem),
          },
        ],
      },
      localizationOptions: {
        // Adds a language picker in Preferences → Language
        supportsDynamicLocale: true,
      },
    }),

    // Optional: fill in credits shown in Help → About
    credits: {
      leadDesign: "",
      softwareDevelopment: "",
      team: "",
      qualityAssurance: "",
    },
  });

  sim.start();
});
