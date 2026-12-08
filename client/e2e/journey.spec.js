import { test, expect } from '@playwright/test';

test('register, generate, publish, browse, like, comment, logout', async ({ page }) => {
  const email = `e2e${Date.now()}@example.com`;
  await page.goto('/register');
  await page.getByLabel('Name').fill('E2E Student');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Password@123');
  await page.getByRole('button', { name: 'Create account' }).click();

  await page.getByRole('link', { name: 'Studio', exact: true }).click();
  await page.getByLabel('Prompt').fill('a neon fox in the rain');
  await page.getByRole('button', { name: 'Generate' }).click();
  await expect(page.getByRole('img', { name: /neon fox/i }).first()).toBeVisible();

  await page.getByLabel('Title').fill('Neon fox');
  await page.getByRole('button', { name: 'Publish' }).click();
  await expect(page).toHaveURL(/\/artwork\//);

  await page.getByRole('link', { name: 'Explore', exact: true }).click();
  await expect(page.getByText('Neon fox').first()).toBeVisible();
  await page.getByText('Neon fox').first().click();

  await page.getByRole('button', { name: /^Like/ }).click();
  await expect(page.getByRole('button', { name: /^Liked/ })).toBeVisible();
  await page.getByLabel('Add a comment').fill('Great glow!');
  await page.getByRole('button', { name: 'Post comment' }).click();
  await expect(page.getByText('Great glow!')).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
});
