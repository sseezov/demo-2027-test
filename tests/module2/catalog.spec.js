import { expect } from '@playwright/test';
import { test } from '../catalog.js';

const title = 'Каталог товаров «Чудо Обувь»';

test.describe('Модуль 2. Главная страница каталога', () => {
  test.beforeEach(async ({ page, catalog }) => {
    const response = await page.goto(catalog.url);
    expect(response.status()).toBe(200);
  });

  test('Название вкладки', async ({ page }) => {
    await expect(page).toHaveTitle(title);
  });

  test('Заголовок в шапке', async ({ page }) => {
    await expect(page.getByRole('banner').getByText(title, { exact: true })).toBeVisible();
  });

  test('Категории обуви', async ({ page }) => {
    const cards = page.getByRole('article');
    for (const category of ['Детская обувь', 'Женская обувь', 'Мужская обувь']) {
      await expect(cards.getByText(category, { exact: true }).first()).toBeVisible();
    }
  });

  test('Все товары и их цены из базы', async ({ page, catalog }) => {
    const products = JSON.parse(catalog.query('SELECT json_agg(p) FROM products p'));
    await expect(page.getByRole('article')).toHaveCount(products.length);
    const cards = await page.getByRole('article').evaluateAll(cards => cards.map(card =>
      card.innerText.split('Выбрать размер и количество')[0]
    ));
    const normalize = text => text.trim().replace(/\s+/g, ' ');
    // Находим поля по контрольному товару: имена столбцов в дампах могут различаться.
    const reference = ['Кроссовки детские «Звёздочка» экокожа', 'Детская обувь', 'Кроссовки',
      'Малыш-Спорт', 'Верх — экокожа (полиуретан на хлопковой основе), подкладка — хлопок 100%, подошва — ПВХ', '2190'];
    const sample = products.find(product => Object.values(product).includes(reference[0]));
    expect(sample, 'В базе отсутствует контрольный товар').toBeDefined();
    const columns = reference.map(value =>
      Object.keys(sample).find(key => String(sample[key]).trim() === value)
    );
    expect(columns).not.toContain(undefined);
    const expected = products.map(product => {
      const [name, category, subcategory, production, materials, price] =
        columns.map(key => product[key] ?? '—');
      return normalize(`${production} | ${name} Категория: ${category} Подкатегория: ${subcategory} Состав: ${materials} ${price} ₽`);
    });
    expect(cards.map(normalize).sort()).toEqual(expected.sort());
  });

  test('Шрифт и цвета каталога', async ({ page }) => {
    const header = page.getByRole('banner');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(page.getByRole('article').first()).toHaveCSS('font-family', /^["']?Calibri\b/i);
    await expect(header).toHaveCSS('background-color', 'rgb(210, 246, 231)');
    await expect(header).toHaveCSS('border-bottom-color', 'rgb(112, 178, 175)');
  });

  test('Логотип и иконка приложения', async ({ page }) => {
    const logo = page.getByRole('banner').getByRole('img');
    await expect(logo).toBeVisible();
    const proportions = await logo.evaluate(img => [img.naturalWidth / img.naturalHeight, img.width / img.height]);
    expect(proportions[1]).toBeCloseTo(proportions[0], 1);
    const icon = await page.locator('link[rel~="icon"]').getAttribute('href');
    expect(icon).toBeTruthy();
    const response = await page.request.get(new URL(icon, page.url()).href);
    expect(response.ok()).toBeTruthy();
    expect(response.headers()['content-type']).toMatch(/^image\//);
  });
});
