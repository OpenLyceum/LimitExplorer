import { DerivedProperty, Multilink } from "scenerystack/axon";
import { Bounds2, roundSymmetric, toFixedNumber } from "scenerystack/dot";
import { localeProperty } from "scenerystack/joist";
import { StringUtils } from "scenerystack/phetcommon";
import { AlignBox, HBox, type Node, VBox } from "scenerystack/scenery";
import { GatedNode } from "../../common/GatedNode.js";
import {
  button,
  type Choice,
  checkbox,
  column,
  comboBox,
  computed,
  format,
  LessonView,
  niceTicks,
  radioButtons,
  richText,
  row,
  slider,
  text,
} from "../../common/LessonView.js";
import { createAnnouncer, finiteValue, scientific, spokenFormula } from "../../common/limitText.js";
import { StringManager } from "../../i18n/StringManager.js";
import Colors from "../../LimitExplorerColors.js";
import type { LimitExplorerPreferencesModel } from "../../preferences/LimitExplorerPreferencesModel.js";
import {
  type Direction,
  directions,
  type InfinityExample,
  type InfinityModel,
  infinityEntry,
  infinityExamples,
  infinityKinds,
} from "../model/InfinityModel.js";

// Distances 10¹ … 10⁶ from the origin in the table of values.
const TABLE_POWERS = [1, 2, 3, 4, 5, 6] as const;
// How far the window shows the other side of the origin, as a fraction of its reach.
const BACK_MARGIN = 0.08;
// Arrow keys move the probe by this fraction of the window (Shift: a quarter).
const KEY_FRACTION = 0.01;
// Below this many pixels per unit, sin x is shaded as a band instead of drawn.
const RESOLVABLE_PIXELS_PER_UNIT = 4;
const CURVE_SAMPLES = 900;
// The y-window never reaches past ±Y_CAP: e^x on a window of 10⁴ would otherwise span 10³⁰⁰.
const Y_CAP = 1e12;

/**
 * A function value for tables and readouts: plain when moderate, scientific when huge or tiny.
 * Doubles cannot hold e^1000, so an overflow is shown as a bound rather than as ∞.
 */
function value(y: number): string {
  // An overflow is a huge number, not ∞: e^1000 is finite, just past what a double holds.
  if (y === Number.POSITIVE_INFINITY || y === Number.NEGATIVE_INFINITY) {
    const largest = scientific(Number.MAX_VALUE, 1);
    return y < 0 ? `< −${largest}` : `> ${largest}`;
  }
  if (!Number.isFinite(y)) {
    return "—";
  }
  return finiteValue(y);
}

/** Enough decimals to tell neighboring ticks `step` apart. */
function digitsFor(step: number): number {
  return Math.max(0, Math.min(8, Math.ceil(-Math.log10(step) + 1e-9)));
}

const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));

export class InfinityScreenView extends LessonView {
  private readonly placeHandles: (low: number, high: number) => void;

  public constructor(model: InfinityModel, preferences: LimitExplorerPreferencesModel) {
    const manager = StringManager.getInstance();
    const lesson = manager.getLessonStrings();
    const strings = manager.getInfinityStrings();
    const infinityA11y = manager.getInfinityA11yStrings();
    const summary = infinityA11y.screenSummary;
    const dependencies = [
      model.example,
      model.direction,
      model.extent,
      model.probe,
      model.showBand,
      model.target,
      model.epsilon,
      model.threshold,
    ] as const;
    const f = (x: number) => model.entry.f(x);
    const probeLine = computed(
      [...dependencies, strings.probeStringProperty],
      () => `${strings.probeStringProperty.value}   x = ${value(model.probeX)}    f(x) = ${value(f(model.probeX))}`,
    );
    const verdict = computed(
      [...dependencies, strings.passStringProperty, strings.failStringProperty, strings.failBeyondStringProperty],
      () => {
        if (!model.showBand.value) {
          return "";
        }
        const x = model.witness;
        if (x === null) {
          return strings.passStringProperty.value;
        }
        const label =
          Math.abs(x) > model.window ? strings.failBeyondStringProperty.value : strings.failStringProperty.value;
        return `${label}  ·  x = ${value(x)}    f(x) = ${value(f(x))}`;
      },
    );
    const feedback = computed([model.prediction.verdictProperty, model.example, model.direction], () => {
      const judged = model.prediction.verdictProperty.value;
      if (judged === null) {
        return "";
      }
      const end = model.end;
      const limit = format(end.limit, 4);
      const answer = StringUtils.fillIn(strings[`${end.kind}AnswerStringProperty`].value, { value: limit });
      return `${judged === "right" ? lesson.predictRightStringProperty.value : lesson.predictWrongStringProperty.value} ${answer}`;
    });
    const common = manager.getCommonA11yStrings();
    const formulaWords = Object.values(common.formula);
    super({
      title: manager.getScreenNames().infinityStringProperty,
      hint: summary.interactionHintStringProperty,
      playDescription: summary.playAreaStringProperty,
      controlDescription: summary.controlAreaStringProperty,
      details: computed(
        [
          ...dependencies,
          ...formulaWords,
          probeLine,
          verdict,
          feedback,
          strings.plusStringProperty,
          strings.minusStringProperty,
        ],
        () =>
          [
            spokenFormula(model.entry.label),
            strings[`${model.direction.value}StringProperty`].value,
            probeLine.value,
            model.showBand.value
              ? `L = ${format(model.target.value)}, ε = ${format(model.epsilon.value)}, N = ${value(model.n)}. ${verdict.value}`
              : "",
            feedback.value,
          ]
            .filter(Boolean)
            .map((part) => part.replace(/\.\s*$/, ""))
            .join(". ")
            .concat("."),
      ),
    });

    const choices: Choice<InfinityExample>[] = infinityExamples.map((example) => ({
      value: example,
      label: infinityEntry(example).label,
      name: computed(formulaWords, () => spokenFormula(infinityEntry(example).label)),
    }));
    const functionBox = comboBox(
      model.example,
      choices,
      this.listParent,
      lesson.functionStringProperty,
      292,
      infinityA11y.helpText.functionStringProperty,
    );
    const directionButtons = radioButtons(
      model.direction,
      directions.map((direction: Direction) => ({
        value: direction,
        label: strings[`${direction}StringProperty`],
      })),
      strings.directionStringProperty,
      { width: 110, accessibleHelpText: infinityA11y.helpText.directionStringProperty },
    );
    const windowSlider = slider(
      strings.windowStringProperty,
      model.extent,
      1,
      4,
      0,
      (x) => 10 ** x,
      0.25,
      undefined,
      infinityA11y.helpText.windowStringProperty,
    );
    const targetSlider = slider(
      lesson.targetStringProperty,
      model.target,
      -3,
      3,
      2,
      undefined,
      // Fine enough to put L within the smallest ε of π/2, the limit of arctan x.
      0.01,
      undefined,
      infinityA11y.helpText.targetStringProperty,
      { arrowStep: 0.05 },
    );
    const epsilonSlider = slider(
      lesson.epsilonStringProperty,
      model.epsilon,
      0.02,
      1,
      2,
      undefined,
      0.02,
      undefined,
      infinityA11y.helpText.epsilonStringProperty,
    );
    model.showBand.link((shown) => {
      targetSlider.visible = shown;
      epsilonSlider.visible = shown;
    });
    const tableShownProperty = DerivedProperty.or([
      model.prediction.revealedProperty,
      DerivedProperty.not(preferences.predictFirstProperty),
    ]);
    const announceVerdict = createAnnouncer(this);
    const announceMove = createAnnouncer(this);
    const controls = column(
      functionBox,
      directionButtons,
      windowSlider,
      new GatedNode(this.valueTable(model), tableShownProperty, lesson.gateTableStringProperty),
      checkbox(model.showBand, strings.showBandStringProperty, 280, infinityA11y.helpText.showBandStringProperty),
      targetSlider,
      epsilonSlider,
    );
    const predictionButtons = infinityKinds.map((kind) =>
      button(kind === "finite" ? strings.finiteStringProperty : lesson[`${kind}StringProperty`], () => {
        const alreadyShown = tableShownProperty.value;
        model.prediction.commit(kind);
        announceVerdict(alreadyShown ? feedback.value : `${feedback.value} ${common.tableShownStringProperty.value}`);
      }),
    );
    const bandNote = computed(
      [
        model.showBand,
        model.direction,
        model.threshold,
        strings.bandNotePlusStringProperty,
        strings.bandNoteMinusStringProperty,
      ],
      () => {
        if (!model.showBand.value) {
          return "";
        }
        const note = model.sign > 0 ? strings.bandNotePlusStringProperty : strings.bandNoteMinusStringProperty;
        return StringUtils.fillIn(note.value, { n: value(model.n) });
      },
    );
    // Spoken when the band appears, and whenever it starts or stops working.
    const holdsProperty = new DerivedProperty([...dependencies], () =>
      model.showBand.value ? model.witness === null : null,
    );
    holdsProperty.lazyLink(() => announceVerdict(verdict.value));
    const notes = column(
      row(text(lesson.predictionStringProperty, 14, 110, true), ...predictionButtons),
      richText(feedback, 14, this.notesWidth, true, true),
      text(probeLine, 15, this.notesWidth),
      text(verdict, 15, this.notesWidth, true),
      text(bandNote, 14, this.notesWidth),
    );
    this.finish(controls, notes, () => model.reset());

    const plot = this.plot;
    // Distance from the origin toward the chosen infinity.
    const outward = (x: number) => model.sign * plot.modelX(x);
    const announceProbe = () => announceMove(probeLine.value);
    plot.onDrag((x) => {
      model.probe.value = clamp((model.sign * x) / model.window, 0.01, 1);
    }, announceProbe);
    const probeHandle = plot.handle({
      fill: Colors.tertiaryColorProperty,
      cursor: "ew-resize",
      drag: (x) => {
        model.probe.value = clamp(outward(x) / model.window, 0.01, 1);
      },
      end: announceProbe,
      keyboard: {
        name: strings.probeHandleStringProperty,
        helpText: infinityA11y.helpText.probeStringProperty,
        direction: "leftRight",
        step: (dx) => {
          model.probe.value = clamp(toFixedNumber(model.probe.value + model.sign * dx * KEY_FRACTION, 4), 0.01, 1);
        },
      },
      readout: () => `x = ${value(model.probeX)},  f(x) = ${value(f(model.probeX))}`,
    });
    const thresholdReadout = () => `N = ${value(model.n)}`;
    const thresholdHandle = plot.handle({
      fill: Colors.secondaryColorProperty,
      cursor: "ew-resize",
      drag: (x) => {
        model.setThreshold(roundSymmetric(outward(x) / model.thresholdStep) * model.thresholdStep);
      },
      end: () => announceMove(thresholdReadout()),
      keyboard: {
        name: strings.thresholdHandleStringProperty,
        helpText: infinityA11y.helpText.thresholdStringProperty,
        direction: "leftRight",
        step: (dx) => {
          model.setThreshold(model.threshold.value + model.sign * dx * model.thresholdStep);
        },
      },
      readout: thresholdReadout,
    });
    // L and ε have sliders, so their grips are pointer-only.
    const targetHandle = plot.handle({
      cursor: "ns-resize",
      drag: (_x, y) => {
        model.target.value = clamp(roundSymmetric(plot.modelY(y) * 100) / 100, -3, 3);
      },
      readout: () => `L = ${format(model.target.value)}`,
    });
    const epsilonHandle = plot.handle({
      fill: Colors.secondaryColorProperty,
      cursor: "ns-resize",
      drag: (_x, y) => {
        model.epsilon.value = clamp(roundSymmetric(Math.abs(plot.modelY(y) - model.target.value) * 50) / 50, 0.02, 1);
      },
      readout: () => `ε = ${format(model.epsilon.value)}`,
    });
    this.placeHandles = (low, high) => {
      const x = model.probeX;
      probeHandle.place(plot.plotX(x), plot.plotY(clamp(f(x), low, high)));
      const band = model.showBand.value;
      const edge = model.sign * 0.85 * model.window;
      // Keep N reachable when the window is narrower than N; moving it brings it back on the graph.
      const inWindow = model.threshold.value <= model.window;
      thresholdHandle.opacity = inWindow ? 1 : 0.55;
      thresholdHandle.place(
        plot.plotX(inWindow ? model.n : model.sign * model.window),
        plot.plotY(low + 0.08 * (high - low)),
      );
      targetHandle.place(plot.plotX(edge), plot.plotY(model.target.value));
      epsilonHandle.place(
        plot.plotX(edge - model.sign * 0.12 * model.window),
        plot.plotY(model.target.value + model.epsilon.value),
      );
      for (const handle of [thresholdHandle, targetHandle, epsilonHandle]) {
        handle.visible &&= band;
      }
    };

    Multilink.multilink([localeProperty, model.prediction.verdictProperty, ...dependencies], () => this.draw(model));
  }

  /** f at ±10ᵏ: the numbers settle (or not) as x heads out. */
  private valueTable(model: InfinityModel): Node {
    const strings = StringManager.getInstance().getInfinityStrings();
    const cell = (source: () => string, heading = false) => {
      const content = computed([model.example, model.direction], source);
      const label = text(content, 13, 110, heading);
      label.tagName = heading ? "th" : "td";
      label.innerContent = content;
      if (heading) {
        label.setPDOMAttribute("scope", "col");
      }
      return new AlignBox(label, { alignBounds: new Bounds2(0, 0, 110, label.height), xAlign: "left" });
    };
    const makeRow = (children: readonly Node[]) => new HBox({ tagName: "tr", spacing: 12, children: [...children] });
    const rowAt = (k: number) =>
      makeRow([
        cell(() => `${model.sign < 0 ? "−" : ""}10${"⁰¹²³⁴⁵⁶"[k]}`),
        cell(() => value(model.entry.f(model.sign * 10 ** k))),
      ]);
    return column(
      text(strings.tableStringProperty, 14, 292, true),
      new VBox({
        tagName: "table",
        accessibleName: strings.tableStringProperty,
        accessibleNameBehavior: (_node, options, name) => ({ ...options, ariaLabel: name }),
        spacing: 2,
        children: [makeRow([cell(() => "x", true), cell(() => "f(x)", true)]), ...TABLE_POWERS.map(rowAt)],
      }),
    );
  }

  /**
   * The visible y-range: robust quantiles of f across the window (so a pole near the origin or
   * explosive growth does not flatten everything), the limit when finite, and the ε-band.
   */
  private window(model: InfinityModel, xs: readonly number[], ys: readonly number[]): [number, number] {
    // Only the side heading toward the chosen infinity sets the scale, not the back margin.
    const finite = ys.filter((y, i) => Number.isFinite(y) && model.sign * (xs[i] ?? 0) >= 0).sort((p, q) => p - q);
    const quantile = (q: number) => finite[Math.floor(q * (finite.length - 1))] ?? 0;
    let low = quantile(0.04);
    let high = quantile(0.96);
    const { limit } = model.end;
    if (Number.isFinite(limit)) {
      low = Math.min(low, limit);
      high = Math.max(high, limit);
    }
    if (model.showBand.value) {
      low = Math.min(low, model.target.value - model.epsilon.value);
      high = Math.max(high, model.target.value + model.epsilon.value);
    }
    low = Math.max(low, -Y_CAP);
    high = Math.min(high, Y_CAP);
    const pad = Math.max((high - low) * 0.12, 0.1);
    return [low - pad, high + pad];
  }

  private draw(model: InfinityModel): void {
    const plot = this.plot;
    const entry = model.entry;
    const reach = model.window;
    const [xmin, xmax] = model.sign > 0 ? [-BACK_MARGIN * reach, reach] : [-reach, BACK_MARGIN * reach];
    const xs = Array.from({ length: CURVE_SAMPLES + 1 }, (_, i) => xmin + ((xmax - xmin) * i) / CURVE_SAMPLES);
    const ys = xs.map((x) => entry.f(x));
    const [low, high] = this.window(model, xs, ys);
    const xTicks = niceTicks(xmin, xmax, 5);
    const yTicks = niceTicks(low, high, 5);
    const yDigits = digitsFor((yTicks[1] ?? 1) - (yTicks[0] ?? 0));
    plot.setDomain([xmin, xmax, low, high], "x", "f(x)", xTicks, yTicks, {
      x: (x) => format(x, 0),
      y: (y) => (Math.abs(y) >= 1e6 ? value(y) : format(y, yDigits)),
    });
    plot.clear();

    if (model.showBand.value) {
      const edge = model.sign > 0 ? xmax : xmin;
      const start = clamp(model.n, xmin, xmax);
      // Shade only the ε-tube beyond N, so the tick labels below stay readable.
      const [bottom, top] = [model.target.value - model.epsilon.value, model.target.value + model.epsilon.value];
      plot.region(
        [
          [start, bottom],
          [edge, bottom],
          [edge, top],
          [start, top],
        ],
        Colors.positiveFillColorProperty,
      );
      if (start === model.n) {
        plot.line(
          [
            [start, low],
            [start, high],
          ],
          Colors.secondaryColorProperty,
          1.5,
          [5, 4],
        );
      }
      plot.line(
        [
          [xmin, model.target.value],
          [xmax, model.target.value],
        ],
        Colors.accentColorProperty,
        1,
        [2, 4],
      );
      for (const y of [model.target.value - model.epsilon.value, model.target.value + model.epsilon.value]) {
        plot.line(
          [
            [xmin, y],
            [xmax, y],
          ],
          Colors.secondaryColorProperty,
          1.5,
          [5, 4],
        );
      }
    }

    // Once the prediction is checked, a finite limit is drawn as its horizontal asymptote.
    const { limit } = model.end;
    if (model.prediction.verdictProperty.value !== null && Number.isFinite(limit)) {
      plot.line(
        [
          [xmin, limit],
          [xmax, limit],
        ],
        Colors.textColorProperty,
        1.5,
        [8, 5],
      );
    }

    const pixelsPerUnit = plot.widthInPixels / (xmax - xmin);
    if (entry.envelope && pixelsPerUnit < RESOLVABLE_PIXELS_PER_UNIT) {
      // Too many swings to draw: shade the envelope they fill instead.
      const envelope = entry.envelope;
      // Near the origin sin x / x is still slow enough to draw; only the far part is shaded.
      const far = xs.filter((x) => Math.abs(x) > 1);
      this.drawCurve(
        xs.filter((x) => Math.abs(x) <= 1),
        xs.filter((x) => Math.abs(x) <= 1).map((x) => entry.f(x)),
        low,
        high,
      );
      for (const side of [far.filter((x) => x < 0), far.filter((x) => x > 0)]) {
        if (side.length > 1) {
          const upper = side.map((x): [number, number] => [x, envelope(x)[1]]);
          const lower = side.map((x): [number, number] => [x, envelope(x)[0]]).reverse();
          plot.region([...upper, ...lower], Colors.negativeFillColorProperty, Colors.accentColorProperty);
        }
      }
    } else {
      this.drawCurve(xs, ys, low, high);
    }

    const probe = model.probeX;
    plot.line(
      [
        [probe, clamp(0, low, high)],
        [probe, entry.f(probe)],
      ],
      Colors.tertiaryColorProperty,
      1.5,
      [4, 4],
    );
    plot.point(probe, entry.f(probe), Colors.tertiaryColorProperty);
    if (model.showBand.value) {
      const witness = model.witness;
      if (witness !== null && Math.abs(witness) <= model.window) {
        plot.point(witness, clamp(entry.f(witness), low, high), Colors.secondaryColorProperty);
      }
    }
    this.placeHandles(low, high);
  }

  /** The curve from samples, broken at gaps, poles and large jumps. */
  private drawCurve(xs: readonly number[], ys: readonly number[], low: number, high: number): void {
    const jump = (high - low) * 0.75;
    let segment: [number, number][] = [];
    const flush = () => {
      if (segment.length > 1) {
        this.plot.line(segment);
      }
      segment = [];
    };
    xs.forEach((x, i) => {
      const y = ys[i] ?? Number.NaN;
      if (!Number.isFinite(y)) {
        flush();
        return;
      }
      const previous = segment[segment.length - 1];
      if (previous && Math.abs(y - previous[1]) > jump && Math.sign(x) !== Math.sign(previous[0])) {
        flush();
      }
      segment.push([x, y]);
    });
    flush();
  }
}
