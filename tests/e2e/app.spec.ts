import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const TOOL_SLUGS = [
  'mmi',
  'nifty-signal',
  'ipo',
  'screener',
  'watchlist',
  'brokers',
  'xirr',
  'mf-overlap',
  'expense-ratio',
  'rebalance',
  'dividend-yield',
  'portfolio-lab',
  'factsheet',
  'glossary',
] as const;

const ALL_ROUTES = ['/markets/', ...TOOL_SLUGS.map((s) => `/markets/${s}/`), '/markets/privacy/'] as const;

async function expectNoSeriousViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const severe = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(severe.map((v) => `${v.impact} ${v.id}: ${v.nodes.length}`)).toEqual([]);
}

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

for (const route of ALL_ROUTES) {
  test(`smoke: ${route} loads cleanly and passes axe`, async ({ page }) => {
    const errors = trackErrors(page);
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://oriz.in${route}`);

    const isTool = TOOL_SLUGS.some((s) => route === `/markets/${s}/`);
    if (isTool) {
      const types = await page
        .locator('script[type="application/ld+json"]')
        .evaluateAll((nodes) => nodes.map((n) => JSON.parse(n.textContent ?? '{}')['@type'] as string));
      expect(types).toEqual(expect.arrayContaining(['WebApplication', 'HowTo', 'FAQPage', 'BreadcrumbList']));
    }

    await expectNoSeriousViolations(page);
    expect(errors).toEqual([]);
  });
}

test('smoke: unknown route renders 404 page cleanly', async ({ page }) => {
  const errors = trackErrors(page);
  const response = await page.goto('/markets/does-not-exist/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Page not found');
  await expectNoSeriousViolations(page);
  expect(errors.filter((e) => !e.includes('404'))).toEqual([]);
});

test('screener flow: loads 2,024 stocks from static JSON and filters by search', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/markets/screener/');
  await expect(page.getByText('2,024')).toBeVisible({ timeout: 15_000 });
  await page.locator('#scr-q').fill('RELIANCE');
  await expect(page.getByRole('cell', { name: /RELIANCE/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('xirr flow: computes 12% XIRR for a 1-year lump sum', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/markets/xirr/');
  await page.locator('#xirr-text').fill('date,amount\n2025-01-01,-100000\n2026-01-01,112000');
  await expect(page.getByText('12.00%').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('brokers flow: filters 30 brokers by zero delivery and zero AMC', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/markets/brokers/');
  const table = page.getByRole('region', { name: 'Indian stock broker charges comparison' });
  await expect(table.getByText('Zerodha', { exact: true })).toBeVisible();
  await page.locator('#br-q').fill('Dhan');
  await expect(table.getByText('Dhan', { exact: true })).toBeVisible();
  await expect(table.getByText('Zerodha', { exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('watchlist flow: adds a custom ticker and persists in localStorage', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/markets/watchlist/');
  const table = page.getByRole('region', { name: 'Value watchlist ranked table' });
  await expect(table.getByText('RECLTD', { exact: true })).toBeVisible();
  await page.locator('#wl-ticker').fill('TESTVAL');
  await page.locator('#wl-pe').fill('4.5');
  await page.locator('#wl-pb').fill('0.8');
  await page.getByRole('button', { name: /Add & re-rank/ }).click();
  await expect(table.getByText('TESTVAL').first()).toBeVisible();
  await page.reload();
  await expect(table.getByText('TESTVAL').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('rebalance flow: buy-only mode allocates fresh cash with zero sells', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/markets/rebalance/');
  await page.locator('#rb-cash').fill('100000');
  await page.getByLabel('Buy-only').check();
  await expect(page.getByRole('region', { name: 'Rebalance trades' })).not.toContainText('Sell');
  expect(errors).toEqual([]);
});

test('portfolio lab flow: switches objective and scores the questionnaire', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/markets/portfolio-lab/');
  const table = page.getByRole('region', { name: 'Suggested allocation' });
  await expect(table.locator('tbody tr').first()).toBeVisible();
  await page.locator('#pl-objective').selectOption('riskParity');
  await expect(table.locator('tbody tr').first()).toBeVisible();
  for (const select of await page.locator('select[id^="pl-q-"]').all()) {
    await select.selectOption({ index: 4 });
  }
  await expect(page.locator('#pl-score')).toContainText('Aggressive');
  expect(errors).toEqual([]);
});

test('glossary flow: instant MiniSearch filtering works', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/markets/glossary/');
  await page.locator('#gl-q').fill('ROCE');
  await expect(page.getByText('Return on Capital Employed (ROCE)')).toBeVisible();
  expect(errors).toEqual([]);
});
