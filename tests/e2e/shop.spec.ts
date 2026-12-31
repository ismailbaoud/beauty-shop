import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const PRODUCT = '/en/p/velvet-matte-lipstick';
const LANGS = ['fr', 'ar', 'en'] as const;

/** Prices use non-breaking spaces, and Arabic lines start with an invisible direction mark. */
const plain = (text: string): string => text.replaceAll('\u00a0', ' ').replaceAll('\u200f', '');

const addFromCard = (page: Page, name: string) => page.getByRole('button', { name: `Add ${name} to your bag` }).click();
const openBag = (page: Page) => page.locator('[data-open-bag]:visible').last().click();
const bagDialog = (page: Page) => page.locator('#bag');

async function orderText(page: Page): Promise<string> {
  const href = await bagDialog(page).locator('.button--whatsapp').getAttribute('href');
  return plain(new URL(href!).searchParams.get('text')!);
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Buttons and fields smaller than 44px. Links inside sentences are exempt. */
const smallTargets = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, a, summary, label:has(input), input:not(label input), select, textarea')]
      .filter((el) => el.checkVisibility({ visibilityProperty: true }) && !el.closest('p, [inert], [aria-hidden="true"]'))
      .filter((el) => !el.matches('.skip-link, .line__text a'))
      .map((el) => ({ el, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0 && (box.width < 43.5 || box.height < 43.5))
      .map(({ el, box }) => `${el.className || el.tagName} ${Math.round(box.width)}x${Math.round(box.height)}`),
  );

test.beforeEach(async ({ context }) => {
  // Tests never contact WhatsApp.
  await context.route('https://wa.me/**', (route) => route.fulfill({ contentType: 'text/html', body: 'WhatsApp' }));
});

for (const lang of LANGS) {
  for (const [name, path] of [
    ['home', ''],
    ['product', '/p/velvet-matte-lipstick'],
    ['not found', '/p/nothing-here'],
  ] as const) {
    test(`${name} page in ${lang} fits, is tappable and accessible`, async ({ page }) => {
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(error.message));
      await page.emulateMedia({ reducedMotion: 'reduce' }); // Everything in its final place at once.
      await page.goto(`/${lang}${path}`);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
      expect(await overflow(page)).toBeLessThanOrEqual(0);
      expect(await smallTargets(page)).toEqual([]);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
      expect(problems).toEqual([]);
    });
  }
}

test('opens in the visitor\'s language, and remembers another choice', async ({ browser, baseURL }, { project }) => {
  const context = await browser.newContext({ viewport: project.use.viewport, locale: 'ar-MA', baseURL });
  const page = await context.newPage();
  await page.goto('/?category=bags');
  await expect(page).toHaveURL(/\/ar\?category=bags$/);
  await expect(page.getByRole('heading', { name: 'حقائب' })).toBeVisible();

  await page.getByRole('link', { name: 'مكياج', exact: true }).click();
  await page.getByRole('button', { name: 'اللغة: العربية' }).click();
  await page.getByRole('link', { name: 'Français' }).click();
  await expect(page).toHaveURL(/\/fr\?category=makeup$/);
  await expect(page.getByRole('heading', { name: 'Maquillage' })).toBeVisible();

  await page.goto('/');
  await expect(page).toHaveURL(/\/fr$/);
  await context.close();
});

test('the language menu closes with Escape and stays on the screen', async ({ page }) => {
  for (const lang of ['ar', 'fr'] as const) {
    await page.goto(`/${lang}/p/mini-chain-bag`);
    await page.locator('.language-button').click();
    const menu = page.locator('.languages');
    await expect(menu).toBeVisible();
    await page.waitForTimeout(350);
    const box = (await menu.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await expect(menu.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/en/p/mini-chain-bag');
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  }
});

test('a bag filled in one language is ordered in another', async ({ page }) => {
  await page.goto('/fr');
  await page.getByRole('button', { name: 'Ajouter Mini sac à chaîne au panier' }).click();
  await page.locator('#choose').getByRole('button', { name: 'Noir' }).click();
  await openBag(page);
  expect(await orderText(page)).toBe('Bonjour ! Je voudrais commander :\n\n- 1 × Mini sac à chaîne (Noir) : 349,50 DH\n\nTotal : 349,50 DH');

  await page.goto('/ar');
  await openBag(page);
  const bag = bagDialog(page);
  await expect(bag.getByRole('heading', { name: 'سلتك' })).toBeVisible();
  await expect(bag.getByRole('link', { name: 'حقيبة صغيرة بسلسلة' })).toBeVisible();
  await bag.getByText('أضيفي اسمك أو عنوانك أو ملاحظة').click();
  await bag.getByLabel('الاسم').fill('سارة');
  await page.waitForTimeout(600);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  expect(await smallTargets(page)).toEqual([]);
  const { violations } = await new AxeBuilder({ page }).include('#bag').analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
  expect(await orderText(page)).toBe(
    'مرحبًا! أود أن أطلب:\n\n- 1 × حقيبة صغيرة بسلسلة (أسود): 349,50 درهم\n\nالمجموع: 349,50 درهم\n\nالاسم: سارة',
  );
});

test('without a WhatsApp number the bag says orders open soon', async ({ page }) => {
  await page.route('**/en', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace('"whatsappNumber":"212612345678"', '"whatsappNumber":""');
    await route.fulfill({ response, body });
  });
  await page.goto('/en');
  await addFromCard(page, 'Lift mascara');
  await openBag(page);
  await expect(bagDialog(page).getByText('Orders open soon.')).toBeVisible();
  await expect(bagDialog(page).locator('.button--whatsapp')).toHaveCount(0);
});

test('orders from the grid to a WhatsApp message', async ({ page }) => {
  await page.goto('/en');
  await addFromCard(page, 'Birthday gift box');
  await addFromCard(page, 'Mini chain bag');
  await page.locator('#choose').getByRole('button', { name: 'Black' }).click();
  await openBag(page);

  const bag = bagDialog(page);
  await bag.getByRole('group', { name: 'Quantity of Birthday gift box' }).getByRole('button', { name: 'One more' }).click();
  await bag.getByText('Add your name, address or a note').click();
  await bag.getByLabel('Name').fill('Zoé & Lina');
  await bag.getByLabel('Note').fill('Gift wrap #2, please');
  await page.waitForTimeout(600);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  expect(await smallTargets(page)).toEqual([]);
  const { violations } = await new AxeBuilder({ page }).include('#bag').analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);

  expect(await orderText(page)).toBe(
    "Hello! I'd like to order:\n\n- 2 × Birthday gift box: 780 DH\n- 1 × Mini chain bag (Black): 349.50 DH\n\nTotal: 1,129.50 DH\n\nName: Zoé & Lina\nNote: Gift wrap #2, please",
  );
  const popup = page.waitForEvent('popup');
  await bag.getByRole('link', { name: 'Order on WhatsApp' }).click();
  expect((await popup).url()).toContain('https://wa.me/');

  await bag.getByRole('button', { name: 'I sent it, empty my bag' }).click();
  await expect(bag).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('bag'))).toBe('[]');
});

test('orders from a product page, and the bag survives a reload', async ({ page }) => {
  await page.goto(PRODUCT);
  await page.getByRole('radio', { name: 'Terracotta' }).check();
  await page.getByRole('button', { name: 'One more' }).click();
  await page.getByRole('button', { name: 'Add to bag' }).click();
  await expect(page.locator('[data-bag-count]')).toHaveText('2');
  await page.reload();
  await openBag(page);
  await expect(bagDialog(page).getByRole('link', { name: 'Order on WhatsApp' })).toBeVisible();
  expect(await orderText(page)).toContain('- 2 × Velvet matte lipstick (Terracotta): 240 DH');
});

test('an old bag is corrected and the customer is told', async ({ page }) => {
  const name = (en: string) => ({ fr: '', ar: '', en });
  const line = { option: '', optionName: null, quantity: 1, photo: '', priceCents: 100 };
  await page.addInitScript((lines) => localStorage.setItem('bag', JSON.stringify(lines)), [
    { ...line, productId: 'birthday-gift-box', name: name('Birthday gift box') },
    { ...line, productId: 'satin-evening-clutch', name: name('Satin evening clutch'), option: 'gold', optionName: name('Gold') },
    { ...line, productId: 'long-gone', name: name('Old perfume') },
  ]);
  await page.goto('/en');
  await openBag(page);
  const notes = bagDialog(page).locator('.notice');
  await expect(notes).toContainText('Birthday gift box now costs 390\u00a0DH.');
  await expect(notes).toContainText('Satin evening clutch is sold out');
  await expect(notes).toContainText('Old perfume is no longer available');
  expect(await orderText(page)).toContain('Total: 390 DH');
});

test('works with junk in storage, and with storage switched off', async ({ page, context }) => {
  await page.addInitScript(() => localStorage.setItem('bag', '{junk'));
  await page.goto('/en');
  await addFromCard(page, 'Lift mascara');
  await expect(page.locator('[data-has-bag]')).toBeAttached();

  const blocked = await context.newPage();
  await blocked.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('Blocked', 'SecurityError'); } }),
  );
  await blocked.goto('/en');
  await addFromCard(blocked, 'Lift mascara');
  await openBag(blocked);
  expect(await orderText(blocked)).toContain('- 1 × Lift mascara: 109.50 DH');
});

test('filters by category, and Back undoes it', async ({ page }) => {
  await page.goto('/en');
  const all = await page.locator('[data-grid] [data-card]').count(); // The admin tests may add some.
  await page.getByRole('link', { name: 'Bags', exact: true }).click();
  await expect(page.locator('[data-card]:visible')).toHaveCount(3);
  await expect(page.getByRole('heading', { name: 'Bags' })).toBeVisible();
  await page.goBack();
  await expect(page.locator('[data-card]:visible')).toHaveCount(all);
  await page.goto('/en?category=gift-packs');
  await expect(page.locator('[data-card]:visible')).toHaveCount(2);
});

test('the page takes the chosen shade and keeps it', async ({ page }) => {
  await page.goto('/en');
  await page.getByRole('radio', { name: 'Plum' }).check();
  await expect(page.getByRole('link', { name: 'See the products' })).toHaveCSS('background-color', 'rgb(91, 31, 82)');
  await page.goto(PRODUCT);
  await expect(page.getByRole('button', { name: 'Add to bag' })).toHaveCSS('background-color', 'rgb(91, 31, 82)');
});

test('keyboard: Escape closes a panel and focus returns', async ({ page }) => {
  await page.goto('/en');
  const add = page.getByRole('button', { name: 'Add Glass lip gloss to your bag' });
  await add.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#choose')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#choose')).toBeHidden();
  await expect(add).toBeFocused();
});

test('reduced motion: nothing moves and everything is in place', async ({ browser, baseURL }, { project }) => {
  const context = await browser.newContext({ viewport: project.use.viewport, reducedMotion: 'reduce', baseURL });
  const page = await context.newPage();
  await page.goto('/en');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  expect(await page.locator('.smear--top path').first().evaluate((el) => getComputedStyle(el).strokeDashoffset)).toBe('0px');
  await addFromCard(page, 'Lift mascara');
  await expect(page.locator('.flying')).toHaveCount(0);
  await context.close();
});

test('without JavaScript the products can still be read', async ({ browser, baseURL }, { project }) => {
  const context = await browser.newContext({ viewport: project.use.viewport, javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('/en?category=bags');
  await expect(page.locator('[data-card]:visible')).toHaveCount(3);
  await page.getByRole('link', { name: 'Mini chain bag' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Mini chain bag' })).toBeVisible();
  await context.close();
});

test('text at double size still fits', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const path of ['/fr', '/ar', PRODUCT]) {
    await page.goto(path);
    await page.addStyleTag({ content: 'html { font-size: 200%; }' });
    await page.waitForTimeout(300);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  }
});
