import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { connectAPI } from './support.mjs';

function syntheticCPF(base) {
  const digits = String(base).padStart(9, '0').split('').map(Number);
  for (const size of [9, 10]) {
    const rest =
      digits.reduce(
        (sum, digit, index) => sum + digit * (size + 1 - index),
        0,
      ) % 11;
    digits.push(rest < 2 ? 0 : 11 - rest);
  }
  return digits.join('');
}

test.use({ viewport: { width: 320, height: 640 } });

test('cliente se cadastra, corrige dias da contratação e cancela com confirmação real', async ({
  page,
}, testInfo) => {
  const fixture = JSON.parse(
    await readFile(process.env.HORT_E2E_MANIFEST, 'utf8'),
  );
  const writes = [];
  await connectAPI(page, writes);
  let registrations = 0;
  page.on('response', (response) => {
    if (
      response.url().endsWith('/auth/register/cliente/') &&
      response.status() === 201
    )
      registrations++;
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const input = (name) => page.getByLabel(name, { exact: true });
  await page.goto('/boas-vindas');
  await expect(page.getByRole('button', { name: /^Acesso com / })).toHaveCount(
    0,
  );
  await button('Vamos lá!').click();
  await button('Sou Cliente').click();
  const email = `journey-${Date.now()}@example.test`;
  const password = 'Synthetic-journey!42';
  await input('E-mail').fill(email);
  await input('Senha').fill(password);
  await input('Confirmar senha').fill(password);
  await button('Continuar').click();
  await input('Nome completo').fill('Cliente sintético MOB-30');
  await input('CPF').fill('123');
  await button('Continuar').click();
  await expect(input('CPF')).toBeFocused();
  await expect(input('CPF')).toHaveAccessibleDescription(
    'Informe um CPF válido.',
  );
  await input('CPF').fill(syntheticCPF(423556789));
  await button('Continuar').click();
  await input('Cidade').fill('Fortaleza');
  await input('Estado (UF)').fill('CE');
  await input('Bairro').fill('Centro');
  await input('Rua').fill('Rua do Ensaio');
  await input('Número').fill('10');
  await button('Criar conta').click();
  await expect(
    page.getByRole('heading', { name: 'Sua conta está pronta!' }),
  ).toBeVisible();
  expect(registrations).toBe(1);
  await button('Ir para o login').click();
  await expect(page.getByRole('button', { name: /^Acesso com / })).toHaveCount(
    0,
  );
  await input('E-mail').fill(email);
  await input('Senha').fill(password);
  await button('Entrar').click();
  await button('Ver todos os planos disponíveis').click();
  await page
    .getByRole('textbox', { name: 'Buscar planos', exact: true })
    .fill('Beta MOB-23: sete cestas');
  await page
    .getByRole('button', { name: /^Ver plano Beta MOB-23: sete cestas,/ })
    .click();
  await button('Assinar Plano').click();
  await expect(
    page.getByRole('radio', { name: 'Cesta 1: Segunda-feira', exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('checkout-days-320.png') });
  // Reviewing at the end of seven baskets must bring the validation into view.
  await button('Revisar contratação').click();
  const error = page
    .getByRole('alert')
    .filter({ hasText: 'Escolha um dia distinto para cada cesta do plano.' });
  await expect(error).toBeInViewport();
  expect(
    writes.filter((write) => write.path === '/api/v1/assinaturas/'),
  ).toHaveLength(0);
  await page.screenshot({
    path: testInfo.outputPath('missing-days-visible.png'),
  });
  const days = [
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
    'Sábado',
    'Domingo',
  ];
  await page
    .getByRole('radio', { name: 'Cesta 1: Segunda-feira', exact: true })
    .click();
  await expect(
    page.getByRole('radio', {
      name: 'Cesta 2: Segunda-feira, já escolhido para outra cesta',
      exact: true,
    }),
  ).toBeDisabled();
  for (let index = 1; index < 7; index++) {
    await page
      .getByRole('radio', {
        name: `Cesta ${index + 1}: ${days[index]}`,
        exact: true,
      })
      .click();
  }
  await button('Revisar contratação').click();
  await expect(
    page
      .getByText('Valor atual de referência', { exact: true })
      .filter({ visible: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath('checkout-review-320.png'),
  });
  await button('Alterar dias').click();
  await expect(
    page.getByRole('radio', { name: 'Cesta 1: Segunda-feira', exact: true }),
  ).toBeChecked();
  await button('Revisar contratação').click();
  await button('Confirmar contratação').click();
  await expect(
    page.getByRole('heading', { name: 'Contratação confirmada' }),
  ).toBeVisible();
  const purchases = writes.filter(
    (write) => write.path === '/api/v1/assinaturas/' && write.status === 201,
  );
  expect(purchases).toHaveLength(1);
  const receipt = purchases[0].body;
  expect(receipt.plano).toBe(fixture.plans.seven.id);
  expect(receipt.programacoes).toHaveLength(7);
  expect(receipt.valor_contratado).toBe('43.75');
  await button(`Ver assinatura #${receipt.id}`).click();
  await button('Cancelar assinatura').click();
  await button('Voltar').last().click();
  expect(
    writes.filter((write) => write.path.endsWith('/cancelar/')),
  ).toHaveLength(0);
  await button('Cancelar assinatura').click();
  await button('Confirmar cancelamento').click();
  await expect(
    page
      .getByText(/Cancelamento confirmado pelo servidor/)
      .filter({ visible: true }),
  ).toBeVisible();
  expect(
    writes.filter(
      (write) =>
        write.path === `/api/v1/assinaturas/${receipt.id}/cancelar/` &&
        write.status === 200,
    ),
  ).toHaveLength(1);
  await expect(
    page.getByText('Cancelada', { exact: true }).filter({ visible: true }),
  ).toBeVisible();
  await expect(
    page
      .getByText('Valor preservado da contratação', { exact: true })
      .locator('..')
      .getByText('R$ 43,75', { exact: true }),
  ).toBeVisible();
  await expect(button('Cancelar assinatura')).toHaveCount(0);
});
