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
