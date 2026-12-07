import { test, expect } from "@playwright/test";

test("landing page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/AI Recruitment|Recruit/i);
  await expect(page.getByRole("link", { name: /connexion|se connecter/i })).toBeVisible();
});

test("login page renders form", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByLabel(/mot de passe/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /se connecter/i })).toBeVisible();
});

test("jobs page is accessible", async ({ page }) => {
  await page.goto("/jobs");
  await expect(page.getByRole("heading", { name: /offres|emploi/i })).toBeVisible();
});
