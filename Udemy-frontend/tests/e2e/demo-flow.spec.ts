import { expect, test, type Page } from "@playwright/test";

/**
 * The demo flow, in the mock backend (see playwright.config.ts): Bakong is replaced by the
 * "Simulate payment" button and no video is played. The tests share one server, and one test
 * builds on the one before it, so they run in order.
 */
test.describe.configure({ mode: "serial" });

async function logInAs(page: Page, account: "Learner" | "Instructor" | "Admin") {
  await page.goto("/login");
  await page.getByRole("button", { name: account, exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

test("a learner buys a paid course and opens it", async ({ page }) => {
  await logInAs(page, "Learner");

  // Open a paid course and add it to the cart.
  await page.goto("/course/brand-storytelling");
  await expect(page.getByRole("heading", { level: 1, name: "Brand Storytelling" })).toBeVisible();
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  await page.getByRole("link", { name: "Go to cart" }).first().click();

  // Cart and checkout.
  await expect(page).toHaveURL(/\/cart/);
  await expect(page.getByText("Brand Storytelling")).toBeVisible();
  await page.getByRole("link", { name: "Checkout" }).first().click();
  await expect(page).toHaveURL(/\/checkout/);
  await page.getByRole("button", { name: "Pay with Bakong KHQR" }).click();

  // Payment page: pay with the test button instead of a real banking app.
  await expect(page).toHaveURL(/\/payment\//);
  await page.getByRole("button", { name: "Simulate payment" }).click();

  // The course is now in My learning, and it opens.
  await expect(page).toHaveURL(/\/my-learning/);
  await expect(page.getByText("Brand Storytelling").first()).toBeVisible();
  await page
    .getByRole("link", { name: /Start course|Continue/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/learn\//);
});

test("a learner enrolls in a free course without paying", async ({ page }) => {
  await logInAs(page, "Learner");

  await page.goto("/course/presenting-your-idea-clearly");
  await page.getByRole("button", { name: "Enroll now" }).first().click();

  await page.goto("/my-learning");
  await expect(page.getByText("Presenting Your Idea Clearly").first()).toBeVisible();
});

test("an admin sees the orders", async ({ page }) => {
  await logInAs(page, "Admin");

  await page.goto("/admin/orders");
  await expect(page.getByRole("heading", { name: "Orders" })).toBeVisible();
  await expect(page.getByText("Lina Learner").first()).toBeVisible();
});
