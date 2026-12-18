import { expect, test } from "@playwright/test";

test("inverse-square probes keep keyboard focus when the function goes off-scale", async ({ page }) => {
  await page.goto("/?ea&screens=1");
  const table = page.getByRole("table", { name: "Values close to a" });
  // The value table stays hidden until the student commits a prediction.
  await expect(table).toHaveCount(0);
  await page.getByRole("button", { name: "A number", exact: true }).press("Enter");
  await expect(table.getByRole("row")).toHaveCount(6);
  await page.getByRole("button", { name: /^Function/ }).press("Enter");
  await page.getByRole("option", { name: /1\/x2/ }).press("Enter");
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
  await expect(page.getByText(/Right probe\s+x = 1\.43\b/)).toBeAttached();
  await expect(right).toBeFocused();
});

test("a prediction is judged and described", async ({ page }) => {
  await page.goto("/?ea&screens=1");
  await page.getByRole("button", { name: "Sides differ", exact: true }).press("Enter");
  await expect(page.getByText(/Not quite\. Removable discontinuity: the limit is 2\./)).toBeAttached();
  await page.getByRole("button", { name: "A number", exact: true }).press("Enter");
  await expect(page.getByText(/Right\. Removable discontinuity: the limit is 2\./)).toBeAttached();
});

test("the ε–δ sliders drive the verdict", async ({ page }) => {
  await page.goto("/?ea&screens=2");
  // x² near 1 with L = 0 and ε = 0.5 fails; with L = 1 and a small δ it holds.
  await expect(page.getByText(/Counterexample in the input band/)).toBeAttached();
  const target = page.getByRole("slider", { name: "Target L", exact: true });
  for (let i = 0; i < 20; i++) {
    await target.press("ArrowRight");
  }
  await expect(target).toHaveAttribute("aria-valuenow", "1");
  const delta = page.getByRole("slider", { name: "Input distance δ", exact: true });
  await delta.press("Home");
  await expect(page.getByText(/The inequality holds at every input/)).toBeAttached();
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
