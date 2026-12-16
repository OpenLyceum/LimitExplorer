import {
  BasicActionsKeyboardHelpSection,
  ComboBoxKeyboardHelpSection,
  MoveDraggableItemsKeyboardHelpSection,
  SliderControlsKeyboardHelpSection,
  TwoColumnKeyboardHelpContent,
} from "scenerystack/scenery-phet";
import { StringManager } from "../../i18n/StringManager.js";

export class InfinityKeyboardHelpContent extends TwoColumnKeyboardHelpContent {
  public constructor() {
    // The probe and the band start N are moved with the arrow keys.
    super(
      [
        new MoveDraggableItemsKeyboardHelpSection({
          headingStringProperty: StringManager.getInstance().getLessonStrings().moveGraphHandlesStringProperty,
        }),
        new SliderControlsKeyboardHelpSection(),
      ],
      [new ComboBoxKeyboardHelpSection(), new BasicActionsKeyboardHelpSection({ withCheckboxContent: true })],
    );
  }
}
