import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { test as base, expect } from '@playwright/test';
import { loadSolution } from '../module1/postgres.js';

const title = 'Каталог товаров «Чудо Обувь»';

const test = base.extend({
  catalog: [async ({}, use) => {
    const database = 'catalog_' + process.pid;
    const query = loadSolution(database);
    const solution = fileURLToPath(new URL('../../Решение/', import.meta.url));
    const server = spawn('./.venv/bin/python', ['../tests/module2/serve.py'], {
      cwd: solution,
      env: { ...process.env, DATABASE_URL: `postgresql://exam@/${database}?host=${process.env.EXAM_POSTGRES_SOCKET}` },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    const stopped = once(server, 'exit');
    try {
      const lines = createInterface({ input: server.stdout });
      const { value: url } = await lines[Symbol.asyncIterator]().next();
      if (!url) throw new Error('Django завершился до запуска страницы каталога');
      await use({ url, query });
    } finally {
      server.kill();
      await stopped;
    }
  }, { scope: 'worker' }],
});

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
    const cards = await page.getByRole('article').allTextContents();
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
    const details = cards.map(text => normalize(text.replace(/Количество:\s*(много|мало)/i, '')));
    expect(details.sort()).toEqual(expected.sort());
  });

  test('Количество по всем размерам и подсветка остатков', async ({ page }) => {
    const red = 'rgb(255, 128, 128)';
    for (const [name, quantity] of [
      ['Туфли из натуральной кожи', 3],
      ['Кроссовки детские «Гонщик» экокожа', 4],
      ['Кроссовки «Стиль и комфорт»', 6],
    ]) {
      const card = page.getByRole('article').filter({ hasText: name });
      await expect(card).toContainText(quantity > 5 ? 'много' : 'мало');
      if (quantity <= 3) {
        await expect(card).toHaveCSS('background-color', red);
      } else {
        await expect(card).not.toHaveCSS('background-color', red);
      }
    }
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
