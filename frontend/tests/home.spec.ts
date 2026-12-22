import { expect, test } from '@playwright/test';

test('Learnova home opens and links to both portals', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Make progress you can feel.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Student portal' })).toHaveAttribute('href', '/student');
  await expect(page.getByRole('link', { name: 'Admin portal' })).toHaveAttribute('href', '/admin');
});

test('course catalogue route renders', async ({ page }) => {
  await page.goto('/courses');
  await expect(page.getByRole('heading', { name: 'Find your next skill.' })).toBeVisible();
});
