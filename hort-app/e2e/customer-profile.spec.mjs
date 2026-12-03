import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { connectAPI } from './support.mjs';

test('perfil exibe ícones em todos os atalhos e agenda retorna ao perfil ou à home', async ({
  page,
}, testInfo) => {
  const fixture = JSON.parse(
    await readFile(process.env.HORT_E2E_MANIFEST, 'utf8'),
  );
  await connectAPI(page);
  await page.goto('/login');
  await page
    .getByLabel('E-mail', { exact: true })
    .fill(fixture.accounts.customer.email);
  await page
    .getByLabel('Senha', { exact: true })
    .fill(fixture.accounts.customer.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page
    .getByRole('button', { name: 'Abrir meu perfil', exact: true })
    .click();
  const email = page
    .getByText(fixture.accounts.customer.email, { exact: true })
    .filter({ visible: true });
  await expect(email).toBeVisible();
  for (const width of [393, 320]) {
    await page.setViewportSize({ width, height: 852 });
    for (const title of [
      'Minhas cestas',
      'Minhas assinaturas',
      'Agenda de entregas',
      'Meus endereços',
      'Redefinir senha por e-mail',
    ]) {
      const action = page.getByRole('button', { name: title, exact: true });
      await action.scrollIntoViewIfNeeded();
      await expect(action).toBeVisible();
      await expect
        .poll(() =>
          action.locator('img').evaluateAll((images) =>
            images.some((image) => {
              const bounds = image.getBoundingClientRect();
              return (
                image.complete &&
                image.naturalWidth > 0 &&
                Math.abs(bounds.width - 22.15) < 1 &&
                Math.abs(bounds.height - 22.15) < 1
              );
            }),
          ),
        )
        .toBe(true);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`profile-actions-${width}.png`),
    });
  }
  await page
    .getByRole('button', { name: 'Agenda de entregas', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Agenda semanal', exact: true }),
  ).toBeVisible();
  await page
    .getByTestId('customer-schedule-screen')
    .getByRole('button', { name: 'Voltar', exact: true })
    .click();
  await expect(page).toHaveURL(/\/perfil\/?$/);
  await expect(email).toBeVisible();
  await page
    .getByRole('button', { name: 'Meus endereços', exact: true })
    .click();
  await expect(page).toHaveURL(/\/enderecos\/?$/);
  await page
    .getByRole('button', { name: 'Voltar', exact: true })
    .filter({ visible: true })
    .click();
  await expect(email).toBeVisible();
  await page
    .getByRole('button', { name: 'Redefinir senha por e-mail', exact: true })
    .click();
  await expect(page).toHaveURL(/\/recuperar-senha\/?$/);
  await page
    .getByRole('button', { name: 'Voltar', exact: true })
    .filter({ visible: true })
    .click();
  await expect(email).toBeVisible();
  await page.getByTestId('customer-home-tab').click();
  await expect(
    page.getByRole('button', { name: 'Ver minhas assinaturas', exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Ver minha agenda de entregas', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Agenda semanal', exact: true }),
  ).toBeVisible();
  await page
    .getByTestId('customer-schedule-screen')
    .getByRole('button', { name: 'Voltar', exact: true })
    .click();
  await expect(page).toHaveURL(/\/catalogo\/?$/);
});
