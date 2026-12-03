import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { connectAPI } from './support.mjs';

test('home do produtor mostra planos ativos sem duplicar cestas e permite criar rascunho', async ({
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
  const plansResponse = await request.get(
    'http://127.0.0.1:8214/api/v1/planos/?is_ativo=true&page_size=2&ordering=id',
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  expect(plansResponse.ok()).toBe(true);
  const plans = await plansResponse.json();
  expect(plans.results.length).toBe(2);
  expect(plans.results.every((plan) => plan.is_ativo)).toBe(true);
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
    for (const [route, label] of Object.entries({
      resumo: 'Início',
      produtos: 'Produtos',
      planos: 'Planos',
      perfil: 'Perfil',
    })) {
      const tab = page.getByTestId(`producer-${route}-tab`);
      await expect(tab.getByText(label, { exact: true })).toBeVisible();
      const bounds = await tab.boundingBox();
      expect(bounds.height).toBeGreaterThanOrEqual(48);
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
    }
    await expect(page.getByTestId('producer-resumo-indicator')).toBeVisible();
    const cards = page.getByRole('button', { name: /^Gerenciar plano / });
    await expect(cards).toHaveCount(plans.results.length);
    for (const plan of plans.results) {
      await expect(
        page.getByRole('button', {
          name: `Gerenciar plano ${plan.nome}`,
          exact: true,
        }),
      ).toBeVisible();
    }
    await expect(
      page.getByRole('button', { name: /^Gerenciar cesta / }),
    ).toHaveCount(0);
    if (plans.count > plans.results.length) {
      await expect(
        page.getByText(
          `Exibindo ${plans.results.length} de ${plans.count} planos ativos. Consulte os demais em Ver planos.`,
          { exact: true },
        ),
      ).toBeVisible();
    }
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
    .getByRole('button', {
      name: `Gerenciar plano ${plans.results[0].nome}`,
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(new RegExp(`/planos/${plans.results[0].id}/?$`));
  await page.getByTestId('producer-resumo-tab').click();
  await page
    .getByRole('button', { name: 'Adicionar novo plano', exact: true })
    .click();
  await expect(page).toHaveURL(/\/planos\/novo\/?$/);
  await page
    .getByLabel('Nome do Plano', { exact: true })
    .fill('Plano da home do produtor');
  await page.getByLabel('Categoria', { exact: true }).fill('Hortaliças');
  await page
    .getByRole('button', { name: 'Cadastrar Rascunho', exact: true })
    .click();
  await expect(
    page.getByRole('heading', {
      name: 'Plano da home do produtor',
      exact: true,
    }),
  ).toBeVisible();
  expect(
    writes.filter(
      (write) => write.path === '/api/v1/planos/' && write.status === 201,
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
    page.getByRole('heading', { name: 'Planos ativos', exact: true }),
  ).toBeVisible();
});

for (const state of ['empty', 'error']) {
  test(`planos ativos trata lista ${state} e mantém o resumo disponível`, async ({
    page,
  }) => {
    const fixture = JSON.parse(
      await readFile(process.env.HORT_E2E_MANIFEST, 'utf8'),
    );
    await connectAPI(page);
    let simulated = true;
    await page.route('**/api/v1/planos/?is_ativo=true*', (route) => {
      if (route.request().method() !== 'GET' || !simulated)
        return route.fallback();
      return route.fulfill({
        status: state === 'empty' ? 200 : 503,
        contentType: 'application/json',
        body: JSON.stringify(
          state === 'empty'
            ? { count: 0, next: null, previous: null, results: [] }
            : { detail: 'Indisponível temporariamente' },
        ),
      });
    });
    await page.goto('/login');
    await page
      .getByLabel('E-mail', { exact: true })
      .fill(fixture.accounts.producer.email);
    await page
      .getByLabel('Senha', { exact: true })
      .fill(fixture.accounts.producer.password);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(
      page.getByRole('button', { name: /^Ver ganhos de hoje:/ }),
    ).toBeEnabled();
    if (state === 'empty') {
      await expect(
        page.getByText('Seu próximo plano começa aqui', { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Adicionar novo plano', exact: true }),
      ).toBeEnabled();
      await expect(
        page.getByRole('button', { name: /^Gerenciar plano / }),
      ).toHaveCount(0);
    } else {
      await expect(
        page.getByText('Não foi possível carregar seus planos ativos.', {
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        page.getByText('Seu próximo plano começa aqui', { exact: true }),
      ).toHaveCount(0);
      simulated = false;
      await page
        .getByRole('button', { name: 'Tentar carregar planos', exact: true })
        .click();
      await expect(
        page.getByRole('button', { name: /^Gerenciar plano / }),
      ).toHaveCount(2);
    }
  });
}
