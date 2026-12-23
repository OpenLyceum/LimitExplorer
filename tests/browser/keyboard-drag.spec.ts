import { expect, type Page, test } from "@playwright/test";

/** Records everything written to the page's live regions; returns a reader for the log. */
async function recordAnnouncements(page: Page): Promise<() => Promise<string[]>> {
  await page.addInitScript(() => {
    const log: string[] = [];
    Object.assign(window, { announcements: log });
    new MutationObserver((records) => {
      for (const { target } of records) {
        const element = target instanceof Element ? target : target.parentElement;
        const spoken = element?.closest("[aria-live]")?.textContent;
        if (spoken) {
          log.push(spoken);
        }
      }
    }).observe(document, { childList: true, characterData: true, subtree: true });
  });
  return () => page.evaluate(() => (window as unknown as { announcements: string[] }).announcements);
}

/** At this viewport size, one layout unit is one pixel. */
const VIEWPORT = { width: 1024, height: 658 };

/** Page x of a graph x on the unzoomed Approach and Epsilon–Delta plots, which show a ± 1.06. */
function pageX(x: number, a: number): number {
  return 32 + ((x - a + 1.06) / 2.12) * 610;
}

test("inverse-square probes keep keyboard focus when the function goes off-scale", async ({ page }) => {
  await page.goto("/?ea&screens=1");
  const table = page.getByRole("table", { name: "Values close to a" });
  // The value table stays hidden until the student commits a prediction.
  await expect(table).toHaveCount(0);
  await page.getByRole("button", { name: "A number", exact: true }).press("Enter");
  await expect(table.getByRole("row")).toHaveCount(6);
  await page.getByRole("button", { name: /^Function/ }).press("Enter");
  await page.getByRole("option", { name: "f(x) = 1/x squared, a = 0" }).press("Enter");
  const left = page.getByText("Left graph probe", { exact: true });
  await left.focus();
  for (let i = 0; i < 24; i++) {
    await page.keyboard.press("ArrowRight");
  }
  await expect(left).toBeFocused();
  await expect(page.getByText(/Left probe\s+x = -0\.005\s+f\(x\) = 40,000/)).toBeAttached();
});

test("the largest-delta challenge exposes its prompt and verdict", async ({ page }) => {
  await page.goto("/?ea&screens=2");
  await page.getByRole("button", { name: "New challenge", exact: true }).press("Enter");
  await page.getByRole("button", { name: "Check", exact: true }).press("Enter");
  await expect(page.getByRole("article")).toMatchAriaSnapshot(
    `- paragraph: /find the largest δ that works/
- paragraph: /Too wide/`,
  );
});

test("the approach probes move toward a from their own side", async ({ page }) => {
  await page.goto("/?ea&screens=1");
  // The default function, (x² − 1)/(x − 1), is studied at a = 1; the probes start 0.45 away.
  const left = page.getByText("Left graph probe", { exact: true });
  const right = page.getByText("Right graph probe", { exact: true });
  await left.press("ArrowRight");
  await expect(page.getByText(/Left probe\s+x = 0\.57\b/)).toBeAttached();
  await right.press("ArrowLeft");
  await expect(page.getByText(/Right probe\s+x = 1\.43\b/).first()).toBeAttached();
  await expect(right).toBeFocused();
});

// The feedback is in the description and, for a moment, in a live region: hence first().
test("a prediction is judged and described", async ({ page }) => {
  await page.goto("/?ea&screens=1");
  await page.getByRole("button", { name: "Sides differ", exact: true }).press("Enter");
  await expect(page.getByText(/Not quite\. Removable discontinuity: the limit is 2\./).first()).toBeAttached();
  await page.getByRole("button", { name: "A number", exact: true }).press("Enter");
  await expect(page.getByText(/Right\. Removable discontinuity: the limit is 2\./).first()).toBeAttached();
});

test("the ε–δ sliders drive the verdict", async ({ page }) => {
  await page.goto("/?ea&screens=2");
  // x² near 1 with L = 0 and ε = 0.5 fails; with L = 1 and a small δ it holds.
  await expect(page.getByText(/Counterexample in the input band/).first()).toBeAttached();
  const target = page.getByRole("slider", { name: "Target L", exact: true });
  for (let i = 0; i < 20; i++) {
    await target.press("ArrowRight");
  }
  await expect(target).toHaveAttribute("aria-valuenow", "1");
  const delta = page.getByRole("slider", { name: "Input distance δ", exact: true });
  await delta.press("Home");
  await expect(page.getByText(/The inequality holds at every input/).first()).toBeAttached();
});

test("at infinity, the prediction, probe and ε–N band respond to the keyboard", async ({ page }) => {
  await page.goto("/?ea&screens=3");
  const table = page.getByRole("table", { name: "Values far out" });
  await expect(table).toHaveCount(0);
  await page.getByRole("button", { name: "A number", exact: true }).press("Enter");
  await expect(table.getByRole("row")).toHaveCount(7);
  await expect(
    page
      .getByRole("paragraph")
      .filter({ hasText: /Right\..*horizontal asymptote/ })
      .first(),
  ).toBeAttached();

  const probe = page.getByText("Graph probe", { exact: true });
  await probe.press("ArrowRight");
  await expect(probe).toBeFocused();

  await page.getByRole("checkbox", { name: "Test an ε–N band" }).press("Space");
  await expect(
    page
      .getByRole("paragraph")
      .filter({ hasText: /No x beyond N leaves the ε-band/ })
      .first(),
  ).toBeAttached();
  const threshold = page.getByText("Band start N handle", { exact: true });
  // N starts at 3; below about 1.5, 1/(x² + 1) leaves a band of ε = 0.3.
  for (let i = 0; i < 20; i++) {
    await threshold.press("ArrowLeft");
  }
  await expect(
    page
      .getByRole("paragraph")
      .filter({ hasText: /Counterexample beyond N/ })
      .first(),
  ).toBeAttached();
});

test("a probe dragged past a stops next to a and leaves the other probe alone", async ({ page }) => {
  await page.setViewportSize(VIEWPORT);
  await page.goto("/?ea&screens=1");
  const probes = (left: string, right: string) =>
    expect(page.getByText(new RegExp(`Left probe\\s+x = ${left} .*Right probe\\s+x = ${right} `))).toBeAttached();
  await probes("0.55", "1.45");

  // On the graph, well below the curve.
  await page.mouse.move(pageX(0.55, 1), 420);
  await page.mouse.down();
  await page.mouse.move(pageX(0.9, 1), 420, { steps: 5 });
  await page.mouse.move(pageX(1.3, 1), 420, { steps: 5 });
  await probes("0.995", "1.45");
  await page.mouse.up();

  // By the handle of the right probe, back over a. It rides the curve, y = x + 1.
  await page.getByText("Right graph probe", { exact: true }).focus();
  await page.mouse.move(pageX(1.45, 1), 107 + 360 * (1 - (2.45 - 0.94 + 0.2544) / (2.12 + 2 * 0.2544)));
  await page.mouse.down();
  await page.mouse.move(pageX(1.1, 1), 250, { steps: 5 });
  await page.mouse.move(pageX(0.7, 1), 250, { steps: 5 });
  await page.mouse.up();
  await probes("0.995", "1.005");
});

test("predictions, probe moves and band verdicts are announced", async ({ page }) => {
  const announcements = await recordAnnouncements(page);
  await page.goto("/?ea&screens=1");
  await page.getByRole("button", { name: "Sides differ", exact: true }).press("Enter");
  await expect
    .poll(announcements)
    .toContainEqual(
      expect.stringMatching(/Not quite\. Removable discontinuity: the limit is 2\. The table of values is now shown\./),
    );
  await page.getByText("Left graph probe", { exact: true }).press("ArrowRight");
  await expect.poll(announcements).toContainEqual(expect.stringContaining("Left probe, x = 0.57, f(x) = 1.57"));

  await page.goto("/?ea&screens=2");
  const target = page.getByRole("slider", { name: "Target L", exact: true });
  for (let i = 0; i < 20; i++) {
    await target.press("ArrowRight");
  }
  await page.getByRole("slider", { name: "Input distance δ", exact: true }).press("Home");
  await expect.poll(announcements).toContainEqual(expect.stringContaining("The inequality holds at every input"));

  await page.goto("/?ea&screens=3");
  await page.getByRole("checkbox", { name: "Test an ε–N band" }).press("Space");
  await expect.poll(announcements).toContainEqual(expect.stringContaining("No x beyond N leaves the ε-band"));
});

test("Shift+arrow and the small buttons move δ by its finest step", async ({ page }) => {
  await page.setViewportSize(VIEWPORT);
  await page.goto("/?ea&screens=2");
  const delta = page.getByRole("slider", { name: "Input distance δ", exact: true });
  await delta.press("ArrowLeft");
  await expect(delta).toHaveAttribute("aria-valuenow", "0.39");
  await delta.press("Shift+ArrowLeft");
  await expect(delta).toHaveAttribute("aria-valuenow", "0.389");
  await delta.press("PageDown");
  await expect(delta).toHaveAttribute("aria-valuenow", "0.289");
  for (let i = 0; i < 3; i++) {
    await page.mouse.click(904, 345);
  }
  await expect(delta).toHaveAttribute("aria-valuenow", "0.286");
  await page.mouse.click(942, 345);
  await expect(delta).toHaveAttribute("aria-valuenow", "0.287");
});

test("widening the window keeps N and the verdict", async ({ page }) => {
  await page.goto("/?ea&screens=3");
  await page.getByRole("checkbox", { name: "Test an ε–N band" }).press("Space");
  await page.getByRole("slider", { name: "Output tolerance ε", exact: true }).press("Home");
  const failing = page.getByText(/N = 3\. Counterexample beyond N/).first();
  await expect(failing).toBeAttached();
  await page.getByRole("slider", { name: /^Window reaches/ }).press("End");
  await expect(failing).toBeAttached();
  await page.getByRole("radio", { name: "x → +∞" }).press("ArrowRight");
  await expect(page.getByText(/N = -3\. Counterexample beyond N/).first()).toBeAttached();
});
