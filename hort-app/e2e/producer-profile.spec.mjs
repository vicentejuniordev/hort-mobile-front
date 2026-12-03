import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { connectAPI } from './support.mjs';

async function openProfile(page) {
  const fixture = JSON.parse(
    await readFile(process.env.HORT_E2E_MANIFEST, 'utf8'),
  );
  await connectAPI(page);
  await page.goto('/login');
  await page
    .getByLabel('E-mail', { exact: true })
    .fill(fixture.accounts.producer.email);
  await page
    .getByLabel('Senha', { exact: true })
    .fill(fixture.accounts.producer.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.getByTestId('producer-perfil-tab').click();
  await expect(
    page.getByText('Perfil de produtor', { exact: true }),
  ).toBeVisible();
  return fixture;
}

test('perfil da horta organiza dados e ações como o cliente e mantém navegação e saída', async ({
  page,
}, testInfo) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const fixture = await openProfile(page);
  const profile = page.getByTestId('account-profile-content');
  const email = page
    .getByText(fixture.accounts.producer.email, { exact: true })
    .filter({ visible: true });
  await expect(email).toBeVisible();
  for (const width of [393, 320]) {
    await page.setViewportSize({ width, height: 852 });
    await page
      .getByText('Perfil de produtor', { exact: true })
      .scrollIntoViewIfNeeded();
    await page.screenshot({
      path: testInfo.outputPath(`producer-profile-${width}.png`),
    });
    for (const title of [
      'Editar Perfil',
      'Meus produtos',
      'Meus planos',
      'Horários de funcionamento',
      'Entregas e ganhos',
      'Repasses e conta bancária',
      'Histórico de assinaturas',
      'Meus endereços',
      'Redefinir senha por e-mail',
    ]) {
      const action = profile.getByRole('button', { name: title, exact: true });
      await action.scrollIntoViewIfNeeded();
      await expect(action).toBeInViewport();
      const bounds = await action.boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
      expect(bounds.height).toBeGreaterThanOrEqual(48);
      await expect
        .poll(() =>
          action
            .locator('img')
            .evaluateAll((images) =>
              images.some(
                (image) =>
                  image.complete &&
                  image.naturalWidth > 0 &&
                  Math.abs(image.getBoundingClientRect().width - 22.15) < 1,
              ),
            ),
        )
        .toBe(true);
    }
    await profile
      .getByRole('button', { name: 'Excluir minha conta', exact: true })
      .scrollIntoViewIfNeeded();
    await page.screenshot({
      path: testInfo.outputPath(`producer-profile-security-${width}.png`),
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  for (const title of [
    'Editar Perfil',
    'Horários de funcionamento',
    'Repasses e conta bancária',
    'Histórico de assinaturas',
  ]) {
    await profile.getByRole('button', { name: title, exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Disponibilidade', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Entendi', exact: true }).click();
  }
  for (const [title, path] of [
    ['Meus produtos', /\/produtos\/?$/],
    ['Meus planos', /\/planos\/?$/],
    ['Entregas e ganhos', /\/resumo\/entregas\/?$/],
  ]) {
    await profile.getByRole('button', { name: title, exact: true }).click();
    await expect(page).toHaveURL(path);
    await page.getByTestId('producer-perfil-tab').click();
    await expect(email).toBeVisible();
  }
  for (const [title, path] of [
    ['Meus endereços', /\/enderecos\/?$/],
    ['Redefinir senha por e-mail', /\/recuperar-senha\/?$/],
  ]) {
    await profile.getByRole('button', { name: title, exact: true }).click();
    await expect(page).toHaveURL(path);
    await page
      .getByRole('button', { name: 'Voltar', exact: true })
      .filter({ visible: true })
      .click();
    await expect(email).toBeVisible();
  }
  await profile
    .getByRole('button', { name: 'Excluir minha conta', exact: true })
    .click();
  await expect(page).toHaveURL(/\/excluir-conta\/?$/);
  await page
    .getByRole('button', { name: 'Voltar', exact: true })
    .filter({ visible: true })
    .click();
  await profile
    .getByRole('button', { name: 'Sair da conta', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Sair da conta?', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(page.getByTestId('producer-perfil-tab')).toBeVisible();
  expect(errors).toEqual([]);
});

test('perfil da horta permite recuperar a leitura dos dados sem ocultar os atalhos', async ({
  page,
}) => {
  let unavailable = false;
  const fixture = await openProfile(page);
  const profile = page.getByTestId('account-profile-content');
  await page.route('**/api/v1/auth/me/', (route) =>
    unavailable && route.request().method() === 'GET'
      ? route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ detail: 'Indisponível temporariamente' }),
        })
      : route.fallback(),
  );
  await expect(
    page.getByText(fixture.accounts.producer.email, { exact: true }),
  ).toBeVisible();
  await page.getByTestId('producer-resumo-tab').click();
  await expect(page).toHaveURL(/\/resumo\/?$/);
  unavailable = true;
  await page.getByTestId('producer-perfil-tab').click();
  await expect(profile.getByRole('alert')).toContainText(
    'Não foi possível consultar sua conta.',
  );
  await expect(
    profile.getByRole('button', { name: 'Meus produtos', exact: true }),
  ).toBeEnabled();
  unavailable = false;
  await page
    .getByRole('button', { name: 'Tentar novamente', exact: true })
    .click();
  await expect(
    page.getByText(fixture.accounts.producer.email, { exact: true }),
  ).toBeVisible();
});
