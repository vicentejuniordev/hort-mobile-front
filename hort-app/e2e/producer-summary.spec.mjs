import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { connectAPI } from './support.mjs';

test('home do produtor usa resumo privado, gerencia cestas e escolhe plano para nova cesta', async ({
  page,
  request,
}, testInfo) => {
  const fixture = JSON.parse(
    await readFile(process.env.HORT_E2E_MANIFEST, 'utf8'),
  );
  const auth = await request.post('http://127.0.0.1:8214/api/v1/auth/login/', {
    data: fixture.accounts.producer,
  });
  expect(auth.ok()).toBe(true);
  const token = (await auth.json()).access;
  const summaryResponse = await request.get(
    'http://127.0.0.1:8214/api/v1/produtor/resumo/',
    { headers: { Authorization: `Bearer ${token}` } },
  );
  expect(summaryResponse.ok()).toBe(true);
  const summary = await summaryResponse.json();
  expect(summary.cestas_ativas_total).toBe(9);
  expect(summary.ganhos_hoje).toMatch(/^\d+\.\d{2}$/);
  expect(summary.entregas_concluidas_hoje).toBeGreaterThanOrEqual(0);
  expect(summary.programacao_semanal.map((day) => day.dia_semana)).toEqual([
    1, 2, 3, 4, 5, 6, 7,
  ]);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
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
  await expect(
    page.getByRole('heading', {
      name: `Olá, ${summary.nome_produtor}`,
      exact: true,
    }),
  ).toBeVisible();
  for (const width of [393, 320]) {
    await page.setViewportSize({ width, height: 852 });
    const basket = summary.cestas_ativas[0];
    const manage = page.getByRole('button', {
      name: `Gerenciar cesta ${basket.nome} do plano ${basket.plano_nome}`,
      exact: true,
    });
    await expect(manage).toBeVisible();
    await expect(
      page.getByText(
        `Exibindo 2 de 9 cestas. Consulte as demais em Ver planos.`,
        { exact: true },
      ),
    ).toBeVisible();
    await expect
      .poll(() =>
        page
          .locator('img')
          .evaluateAll((images) =>
            images
              .filter((image) => image.getBoundingClientRect().width > 0)
              .every((image) => image.complete && image.naturalWidth > 0),
          ),
      )
      .toBe(true);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`producer-summary-${width}.png`),
      fullPage: true,
    });
  }
  await page
    .getByText('Semana atual, por data prevista de entrega.', { exact: true })
    .scrollIntoViewIfNeeded();
  await page.screenshot({
    path: testInfo.outputPath('producer-summary-report-320.png'),
  });
  await page
    .getByRole('button', { name: /^Gerenciar cesta/ })
    .first()
    .click();
  await expect(page).toHaveURL(
    new RegExp(
      `/planos/${summary.cestas_ativas[0].plano}/cestas/${summary.cestas_ativas[0].id}/?$`,
    ),
  );
  await page.getByTestId('producer-resumo-tab').click();
  await page
    .getByRole('button', { name: 'Adicionar nova cesta', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Adicionar nova cesta', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', {
      name: 'Adicionar cesta em Beta MOB-23: rascunho vazio',
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(
    new RegExp(`/planos/${fixture.plans.empty.id}/cestas/nova/?$`),
  );
  await page
    .getByLabel('Nome da Cesta', { exact: true })
    .fill('Cesta da home do produtor');
  await page
    .getByRole('button', { name: 'Cadastrar Cesta', exact: true })
    .click();
  await expect(
    page.getByRole('heading', {
      name: 'Cesta da home do produtor',
      exact: true,
    }),
  ).toBeVisible();
  expect(
    writes.filter(
      (write) => write.path === '/api/v1/cestas/' && write.status === 201,
    ),
  ).toHaveLength(1);
  await page.getByTestId('producer-resumo-tab').click();
  await page
    .getByRole('button', {
      name: 'Sobre os indicadores do produtor',
      exact: true,
    })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Indicadores do produtor', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Entendi', exact: true }).click();
  await page.getByRole('button', { name: 'Ver produtos', exact: true }).click();
  await expect(page).toHaveURL(/\/produtos\/?$/);
  expect(errors).toEqual([]);
});

test('home do produtor permite tentar novamente quando o resumo falha', async ({
  page,
}) => {
  const fixture = JSON.parse(
    await readFile(process.env.HORT_E2E_MANIFEST, 'utf8'),
  );
  await connectAPI(page);
  let unavailable = true;
  await page.route('**/api/v1/produtor/resumo/', (route) =>
    unavailable
      ? route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ detail: 'Indisponível temporariamente' }),
        })
      : route.fallback(),
  );
  await page.goto('/login');
  await page
    .getByLabel('E-mail', { exact: true })
    .fill(fixture.accounts.producer.email);
  await page
    .getByLabel('Senha', { exact: true })
    .fill(fixture.accounts.producer.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(
    page.getByText('Não foi possível carregar o resumo da sua produção.', {
      exact: true,
    }),
  ).toBeVisible();
  unavailable = false;
  await page
    .getByRole('button', { name: 'Tentar novamente', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Suas cestas ativas', exact: true }),
  ).toBeVisible();
});
