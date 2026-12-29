import { expect, type Page } from "@playwright/test";
export async function enterWorkbench(page: Page) {
  const choose = page.getByRole("button", {
    name: "Рабочий стол",
    exact: true,
  });
  await expect(
    choose.or(page.getByRole("button", { name: "Мастер", exact: true })),
  ).toBeVisible();
  if (await choose.isVisible()) await choose.click();
}
