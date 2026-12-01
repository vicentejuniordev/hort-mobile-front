import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { connectAPI } from './support.mjs';

test.use({ viewport: { width: 320, height: 640 } });

test('gestão associa erros, foca campos e mantém seletores e ações alcançáveis', async ({
  page,
}, testInfo) => {
  const fixture = JSON.parse(
    await readFile(process.env.HORT_E2E_MANIFEST, 'utf8'),
  );
  const writes = [];
  await connectAPI(page, writes);
  await page.goto('/login');
  await page
    .getByLabel('E-mail', { exact: true })
    .fill(fixture.accounts.producer.email);
  await page
    .getByLabel('Senha', { exact: true })
    .fill(fixture.accounts.producer.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.getByTestId('producer-produtos-tab').click();
  await page
    .getByRole('button', { name: 'Adicionar produto', exact: true })
    .click();
  const name = page.getByRole('textbox', {
    name: 'Nome da Hortaliça',
    exact: true,
  });
  const category = page.getByRole('button', {
    name: 'Categoria: Selecione a categoria',
    exact: true,
  });
  await page
    .getByRole('button', { name: 'Cadastrar Hortaliça', exact: true })
    .click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription(/nome/i);
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(category).toHaveAccessibleDescription(/categoria/i);
  await name.fill('Produto acessível MOB-28');
  await page
    .getByRole('textbox', { name: 'Preço de Venda (R$)', exact: true })
    .fill('5,00');
  await page
    .getByRole('textbox', { name: 'Estoque Atual', exact: true })
    .fill('10');
  await page
    .getByRole('button', { name: 'Cadastrar Hortaliça', exact: true })
    .click();
  await expect(category).toBeFocused();
  await category.press('Enter');
  // A short landscape viewport forces the options to scroll.
  await page.setViewportSize({ width: 640, height: 320 });
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(category).toBeFocused();
  await page.setViewportSize({ width: 320, height: 640 });
  await category.press('Enter');
  await page.getByRole('radio', { name: 'Hortaliça', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Categoria: Hortaliça', exact: true }),
  ).toHaveAccessibleDescription('');
  await expect(name).toHaveAccessibleDescription('');
  await page
    .getByRole('button', { name: 'Cadastrar Hortaliça', exact: true })
    .click();
  await expect(
    page
      .getByText('Produto cadastrado.', { exact: true })
      .filter({ visible: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Ver meus produtos', exact: true })
    .click();
  // Browser text enlargement is a web regression check, not native Dynamic Type.
  await page.addStyleTag({
    content:
      '[dir="auto"], input { font-size: 28px !important; line-height: 1.5 !important; }',
  });
  await page
    .getByRole('textbox', { name: 'Buscar produtos', exact: true })
    .fill('Produto acessível MOB-28');
  const edit = page.getByRole('button', {
    name: 'Editar Produto acessível MOB-28',
    exact: true,
  });
  await expect(edit).toBeVisible();
  await edit.scrollIntoViewIfNeeded();
  const card = edit.locator('..').locator('..');
  const bounds = await card.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
  const remove = page.getByRole('button', {
    name: 'Excluir Produto acessível MOB-28',
    exact: true,
  });
  await expect(remove).toBeVisible();
  const actionBounds = await remove.boundingBox();
  expect(actionBounds.height).toBeGreaterThanOrEqual(48);
  expect(actionBounds.x + actionBounds.width).toBeLessThanOrEqual(320);
  await page.screenshot({
    path: testInfo.outputPath('producer-large-text.png'),
  });
  expect(
    writes.filter((w) => w.path === '/api/v1/products/' && w.status === 201),
  ).toHaveLength(1);
  await page.getByTestId('producer-planos-tab').click();
  await page.getByRole('button', { name: 'Novo Plano', exact: true }).click();
  await page
    .getByRole('button', { name: 'Cadastrar Rascunho', exact: true })
    .click();
  const planName = page.getByRole('textbox', {
    name: 'Nome do Plano',
    exact: true,
  });
  await expect(planName).toBeFocused();
  await expect(planName).toHaveAccessibleDescription('Informe o nome.');
  await expect(
    page.getByRole('textbox', { name: 'Categoria', exact: true }),
  ).toHaveAccessibleDescription('Informe a categoria.');
  expect(
    writes.filter((w) => w.path === '/api/v1/planos/' && w.status === 201),
  ).toHaveLength(0);
  await planName.fill('Plano acessível MOB-28');
  await page
    .getByRole('textbox', { name: 'Categoria', exact: true })
    .fill('Hortaliças');
  await page
    .getByRole('button', { name: 'Cadastrar Rascunho', exact: true })
    .click();
  await page.getByRole('button', { name: 'Nova Cesta', exact: true }).click();
  await page
    .getByRole('button', { name: 'Cadastrar Cesta', exact: true })
    .click();
  const basketName = page.getByRole('textbox', {
    name: 'Nome da Cesta',
    exact: true,
  });
  await expect(basketName).toBeFocused();
  await expect(basketName).toHaveAccessibleDescription(
    'Informe o nome da cesta.',
  );
  await basketName.fill('Cesta acessível MOB-28');
  await page
    .getByRole('button', { name: 'Cadastrar Cesta', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Adicionar produto à cesta', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Escolha o produto', exact: true })
    .click();
  await page
    .getByRole('button', {
      name: 'Selecionar Produto acessível MOB-28',
      exact: true,
    })
    .click();
  await page
    .getByRole('button', { name: 'Adicionar à Cesta', exact: true })
    .click();
  const quantity = page.getByRole('textbox', {
    name: 'Quantidade (Kg)',
    exact: true,
  });
  await expect(quantity).toBeFocused();
  await expect(quantity).toHaveAccessibleDescription(/até três casas decimais/);
  await quantity.fill('1');
  await page
    .getByRole('button', { name: 'Adicionar à Cesta', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Editar quantidade', exact: true }),
  ).toBeVisible();
});
