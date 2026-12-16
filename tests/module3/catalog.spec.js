import { expect } from '@playwright/test';
import { test } from '../catalog.js';

test('Модуль 3. Поиск, категория и сортировка работают вместе', async ({ page, catalog }) => {
  await page.goto(catalog.url);
  const cards = page.getByRole('article');
  const search = page.getByRole('searchbox');
  const category = page.getByLabel('Категория', { exact: true });
  const sort = page.getByLabel('Сортировка');
  await expect(cards.first()).toBeVisible();
  const total = await cards.count();

  await search.fill('Смоленск');
  await expect(cards.filter({ hasText: 'Звёздочка' })).toHaveCount(1);
  await category.selectOption({ label: 'Женская обувь' });
  await expect(cards.filter({ hasText: 'Звёздочка' })).toHaveCount(0);

  await sort.selectOption({ label: 'Сначала дешевле' });
  await search.fill('КРОССОВКИ');
  await category.selectOption({ label: 'Детская обувь' });
  await expect(cards).toHaveCount(3);
  const prices = () => cards.evaluateAll(items => items.map(item =>
    Number(item.innerText.match(/(\d+)\s*₽/)[1])
  ));
  const ascending = (await prices()).sort((a, b) => a - b);
  expect(await prices()).toEqual(ascending);
  await sort.selectOption({ label: 'Сначала дороже' });
  expect(await prices()).toEqual(ascending.reverse());
  await category.selectOption({ label: 'Все категории' });
  await search.clear();
  await expect(cards).toHaveCount(total);
});

test('Размер обязателен, количество ограничено остатком', async ({ page, catalog }) => {
  await page.goto(catalog.url);
  const card = page.getByRole('article').filter({ hasText: 'Звёздочка' });
  await card.locator('summary').click();
  const calculate = card.getByRole('button');
  const quantity = card.getByRole('spinbutton');
  const total = card.locator('output');
  await calculate.click();
  await expect(total).toBeEmpty();
  await card.getByRole('combobox').selectOption('20');
  for (const value of ['', '0', '-1', '1.5', '21']) {
    await quantity.fill(value);
    await calculate.click();
    await expect(total).toBeEmpty();
  }
  await quantity.fill('20');
  await calculate.click();
  await expect(total).toHaveText('Стоимость: 43800 ₽');
  await quantity.fill('1');
  await expect(total).toBeEmpty();
});
