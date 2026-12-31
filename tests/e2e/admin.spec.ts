import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { TEST_SETTINGS } from './prepare';

const password = parseEnv(readFileSync('.dev.vars', 'utf8')).ADMIN_PASSWORD!;

/** Each test signs in from its own made-up address, so lockouts do not mix. */
const madeUpIp = () => `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 255)).join('.')}`;

test.use({ extraHTTPHeaders: async ({}, use) => use({ 'cf-connecting-ip': madeUpIp() }) });

const added: string[] = [];

async function signIn(page: Page): Promise<void> {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
}

const checkA11y = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
};

/** A big photo, like one straight from a phone. */
const bigPhoto = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 3000, height: 4000 });
    const context = canvas.getContext('2d')!;
    for (let i = 0; i < 400; i++) {
      context.fillStyle = `hsl(${i * 7} 70% ${40 + (i % 40)}%)`;
      context.fillRect((i * 137) % 3000, (i * 311) % 4000, 500, 500);
    }
    return canvas.toDataURL('image/jpeg', 0.95).split(',')[1]!;
  });

/** Removes what a test added, also when it stopped halfway. */
test.afterEach(async ({ page, baseURL }) => {
  for (const id of added.splice(0)) await page.request.delete(`/api/admin/products/${id}`, { headers: { Origin: baseURL! } });
});

test('adds a product with a photo, sells it out, edits it and deletes it', async ({ page, request }, { project }) => {
  test.setTimeout(90_000);
  const name = `Test perfume ${project.name} ${Date.now()}`;
  await signIn(page);
  await checkA11y(page);

  await page.getByRole('button', { name: 'Add a product' }).click();
  await checkA11y(page);
  await page.getByRole('button', { name: 'Save product' }).click();
  await expect(page.getByText('Enter a price such as 180 or 349.50.')).toBeVisible();
  await expect(page.getByLabel('Name in French')).toBeFocused();

  await page.locator('input[type=file]').setInputFiles({
    name: 'phone.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from(await bigPhoto(page), 'base64'),
  });
  await expect(page.getByAltText('Photo 1')).toBeVisible();
  await page.getByLabel('Name in French').fill(name);
  await page.getByRole('radio', { name: /العربية/ }).check();
  await page.getByLabel('Name in Arabic').fill(`عطر ${name}`);
  await page.getByLabel(/^Price/).fill('185,50');
  await page.getByLabel('Category').selectOption('accessories');
  await page.getByRole('button', { name: 'Add a shade' }).click();
  await page.getByLabel('Name of shade 1').fill('Amber');
  const saving = page.waitForResponse('**/api/admin/products');
  await page.getByRole('button', { name: 'Save product' }).click();
  added.push((await (await saving).json()).id);
  await expect(page.getByRole('status')).toContainText('is saved and live in the shop.');

  await page.goto('/ar?category=accessories');
  await expect(page.locator('[data-card]', { hasText: `عطر ${name}` })).toContainText('185,50\u00a0درهم');
  // There is no English name, so English visitors see the French one.
  await page.goto('/en?category=accessories');
  const card = page.locator('[data-card]', { hasText: name });
  await expect(card.locator('.card__name')).toHaveText(name);
  await expect(card).toContainText('185.50\u00a0DH');
  const photo = (await card.locator('img').getAttribute('src'))!;
  const served = await request.get(photo);
  expect(served.headers()['content-type']).toMatch(/^image\/(webp|jpeg)$/);
  expect((await served.body()).length).toBeLessThan(700_000);
  const address = (await card.getByRole('link').getAttribute('href'))!;

  await page.goto('/admin');
  await page.getByRole('switch', { name: `${name} in stock` }).click();
  await expect(page.getByRole('status')).toContainText('is now sold out.');
  await page.goto(address);
  await expect(page.getByText('Sold out for now.')).toBeVisible();

  await page.goto('/admin');
  await page.getByRole('button', { name: new RegExp(name) }).click();
  await page.getByLabel(/^Price/).fill('200');
  await page.getByRole('button', { name: 'Save product' }).click();
  await expect(page.locator('.item', { hasText: name })).toContainText('200\u00a0DH');

  await page.getByRole('button', { name: new RegExp(name) }).click();
  await page.getByRole('button', { name: 'Delete this product' }).click();
  await page.getByRole('button', { name: 'Yes, delete it' }).click();
  await expect(page.getByRole('status')).toContainText('is deleted.');
  expect((await request.get(address)).status()).toBe(404);
  expect((await request.get(`${photo}?again`)).status()).toBe(404);
});

test('refuses strangers, other websites and files that are not photos', async ({ page, request, baseURL }) => {
  const headers = { Origin: baseURL! };
  expect((await request.get('/api/admin/products')).status()).toBe(401);
  expect((await request.get('/api/admin/settings')).status()).toBe(401);
  expect((await request.put('/api/admin/settings', { headers, data: TEST_SETTINGS })).status()).toBe(401);
  expect((await request.delete('/api/admin/products/lift-mascara', { headers })).status()).toBe(401);
  expect((await request.post('/api/admin/photos', { headers, data: 'x' })).status()).toBe(401);
  // Other spellings of the same address stay locked too.
  for (const path of ['/api/%61dmin/products', '/api/%2561dmin/products', '/api//admin/products', '/api/admin/products/', '/API/admin/products'])
    expect((await request.get(path)).status(), path).not.toBe(200);

  await signIn(page);
  const signedIn = page.request;
  expect((await signedIn.post('/api/admin/logout', { headers: { Origin: 'https://example.com' } })).status()).toBe(403);
  const fake = { headers: { ...headers, 'Content-Type': 'image/png' }, data: '<svg onload="alert(1)"></svg>' };
  expect((await signedIn.post('/api/admin/photos', fake)).status()).toBe(415);
  const huge = { headers, data: Buffer.alloc(3 * 1024 * 1024 + 1, 0xff) };
  expect((await signedIn.post('/api/admin/photos', huge)).status()).toBe(413);

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect((await signedIn.get('/api/admin/products')).status()).toBe(401);
});

test('locks out after five wrong passwords', async ({ page }) => {
  await page.goto('/admin/login');
  await checkA11y(page);
  for (const [attempt, message] of [...Array(5).fill('That password is not right.'), 'Too many wrong passwords.'].entries()) {
    await page.getByLabel('Password').fill(`wrong-${attempt}`);
    const answer = page.waitForResponse('**/api/admin/login');
    await page.getByRole('button', { name: 'Sign in' }).click();
    expect((await answer).status()).toBe(attempt < 5 ? 401 : 429);
    await expect(page.getByRole('alert')).toContainText(message);
  }
});

/** How the shop answers a wrong password sent from each of these addresses at the same moment. */
const guessFrom = async (request: APIRequestContext, baseURL: string, ips: readonly string[]): Promise<number[]> => {
  const answers = await Promise.all(
    ips.map((ip, i) =>
      request.post('/api/admin/login', { headers: { Origin: baseURL, 'cf-connecting-ip': ip }, data: { password: `guess-${i}` } }),
    ),
  );
  return answers.map((answer) => answer.status()).sort();
};
const FIVE_TRIES = [...Array(5).fill(401), ...Array(15).fill(429)];

test('twenty guesses at the same moment still get only five tries', async ({ request, baseURL }) => {
  expect(await guessFrom(request, baseURL!, Array(20).fill(madeUpIp()))).toEqual(FIVE_TRIES);
});

test('changing address inside one home or phone connection gives no extra tries', async ({ request, baseURL }) => {
  const network = `2001:db8:${Math.floor(Math.random() * 65535).toString(16)}:${Math.floor(Math.random() * 65535).toString(16)}`;
  const ips = Array.from({ length: 20 }, (_, i) => `${network}:${(i + 1).toString(16)}::${i + 1}`);
  expect(await guessFrom(request, baseURL!, ips)).toEqual(FIVE_TRIES);
});

test('two products with the same name get their own pages', async ({ page, baseURL }) => {
  await signIn(page);
  const headers = { Origin: baseURL! };
  const data = { name: { ar: `أحمر ${Date.now()}` }, description: {}, category: 'makeup', price: '9', shade: '#F6C3CD', options: [], photos: [], soldOut: false };
  const ids: string[] = [];
  for (let i = 0; i < 2; i++) {
    const response = await page.request.post('/api/admin/products', { headers, data });
    expect(response.status()).toBe(201);
    ids.push((await response.json()).id);
  }
  added.push(...ids);
  expect(new Set(ids).size).toBe(2);
  for (const id of ids) expect((await page.request.get(`/ar/p/${id}`)).status()).toBe(200);
});

test('settings: name, number and categories go live, and mistakes are explained', async ({ page, baseURL }, { project }) => {
  test.skip(project.name !== 'laptop', 'It changes the whole shop, so it runs once.');
  await signIn(page);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await checkA11y(page);

  await page.getByLabel('WhatsApp number').fill('06 12');
  await page.getByRole('button', { name: 'Save settings' }).click();
  await expect(page.getByText('Enter the full number')).toBeVisible();
  await expect(page.getByLabel('WhatsApp number')).toBeFocused();

  await page.getByRole('button', { name: 'Remove category Makeup' }).click();
  await page.getByLabel('WhatsApp number').fill('07 98 76 54 32');
  await page.getByRole('button', { name: 'Save settings' }).click();
  await expect(page.getByText('"Makeup" still has products.')).toBeVisible();

  try {
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Back to products' }).click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByLabel('Shop name').fill('Dar <Zina> & Co');
    await page.getByLabel('WhatsApp number').fill('07 98 76 54 32');
    await page.getByRole('button', { name: 'Add a category' }).click();
    await page.getByLabel('Category 5', { exact: true }).fill('Parfums');
    await page.getByRole('button', { name: 'Save settings' }).click();
    await expect(page.getByRole('status')).toContainText('Your settings are saved');

    await page.goto('/ar');
    await expect(page.locator('.header__name')).toHaveText('Dar <Zina> & Co');
    await expect(page.locator('.footer__link')).toHaveAttribute('href', 'https://wa.me/212798765432');
    await page.locator('.chips').getByRole('link', { name: 'Parfums' }).click();
    await expect(page.locator('[data-empty]')).toBeVisible();
  } finally {
    const restored = await page.request.put('/api/admin/settings', { headers: { Origin: baseURL! }, data: TEST_SETTINGS });
    expect(restored.status()).toBe(200);
  }
});
