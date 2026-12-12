import { expect, test } from '@playwright/test';

async function signIn(page, role, heading) {
  await page.goto('/app/auth/login');
  await page.getByLabel('Email', { exact: true }).fill(`${role}@example.com`);
  await page.getByLabel('Password', { exact: true }).fill('Browser-test-password');
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page.getByRole('heading', { name: heading })).toBeVisible();
}

test('owner sets weekly hours, admin approves, and a visitor finds the spot', async ({ browser, page }) => {
  const spot = 'Browser Test Cafe';
  await signIn(page, 'owner', 'Owner dashboard');
  await page.getByLabel('Business name*').fill(spot);
  await page.getByRole('button', { name: 'Create spot' }).click();
  await page.getByRole('link', { name: 'Hours & map' }).click();
  for (const day of ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']) {
    await page.getByLabel(day, { exact: true }).selectOption('all-day');
  }
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Business updated.')).toBeVisible();

  const admin = await browser.newContext({ baseURL: 'http://127.0.0.1:5055' });
  const adminPage = await admin.newPage();
  await signIn(adminPage, 'admin', 'Admin overview');
  await adminPage.goto('/app/admin/businesses');
  const row = adminPage.locator('.admin-row').filter({ hasText: spot });
  await row.getByRole('button', { name: 'Approve', exact: true }).click();
  await expect(row.getByRole('button', { name: 'Unapprove', exact: true })).toBeVisible();

  const visitor = await browser.newContext({ baseURL: 'http://127.0.0.1:5055' });
  const visitorPage = await visitor.newPage();
  await visitorPage.goto('/app/search');
  await visitorPage.getByPlaceholder('Search cafes, beaches, seafood...').fill(spot);
  await visitorPage.getByRole('checkbox', { name: 'Open now' }).check();
  const filtered = visitorPage.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname === '/api/businesses/search' && url.searchParams.get('open_now') === '1';
  });
  await visitorPage.locator('.search-filters').getByRole('button', { name: 'Search', exact: true }).click();
  expect((await filtered).ok()).toBeTruthy();
  await expect(visitorPage.getByRole('link', { name: spot })).toBeVisible();
  await visitorPage.getByRole('link', { name: spot }).click();
  await expect(visitorPage.getByRole('heading', { name: spot })).toBeVisible();
  await expect(visitorPage.getByText('Open now', { exact: true })).toBeVisible();
});
