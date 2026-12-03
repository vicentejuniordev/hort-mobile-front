import { readFile } from 'node:fs/promises';
import { createHmac } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { connectAPI } from './support.mjs';

async function visibility(page, visible) {
  await page.evaluate((visible) => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: visible ? 'visible' : 'hidden',
    });
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
  }, visible);
}
async function login(page) {
  const fixture = JSON.parse(
    await readFile(process.env.HORT_E2E_MANIFEST, 'utf8'),
  );
  await page.goto('/login');
  await page
    .getByLabel('E-mail', { exact: true })
    .fill(fixture.accounts.producer.email);
  await page
    .getByLabel('Senha', { exact: true })
    .fill(fixture.accounts.producer.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByTestId('producer-perfil-tab')).toBeVisible();
  return fixture;
}

test('conta retoma após access expirar com uma renovação real; rede indisponível conserva sessão', async ({
  page,
}) => {
  await connectAPI(page);
  // Only the isolated runner's random signing key is available here. Shorten a
  // real login access token, without changing the backend's normal lifetime.
  expect(process.env.SECRET_KEY).toBeTruthy();
  let expiresAt = 0;
  let refreshes = 0;
  page.on('request', (request) => {
    if (
      new URL(request.url()).pathname === '/api/v1/auth/refresh/' &&
      request.method() === 'POST'
    )
      refreshes++;
  });
  await page.route('**/api/v1/auth/login/', async (route) => {
    const response = await fetch('http://127.0.0.1:8214/api/v1/auth/login/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: route.request().postData(),
    });
    expect(response.status).toBe(200);
    const body = await response.json();
    const [header, payload] = body.access.split('.');
    expiresAt = Math.floor(Date.now() / 1000) + 12;
    const claims = {
      ...JSON.parse(Buffer.from(payload, 'base64url').toString()),
      exp: expiresAt,
    };
    const unsigned = `${header}.${Buffer.from(JSON.stringify(claims)).toString('base64url')}`;
    body.access = `${unsigned}.${createHmac('sha256', process.env.SECRET_KEY).update(unsigned).digest('base64url')}`;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify(body),
    });
  });
  const fixture = await login(page);
  const profile = page.getByTestId('account-profile-content');
  const accountError = profile.getByRole('alert');
  const email = profile.getByText(fixture.accounts.producer.email, {
    exact: true,
  });
  const initialRead = page.waitForResponse(
    (response) =>
      response.url().endsWith('/auth/me/') && response.status() === 200,
  );
  await page.getByTestId('producer-perfil-tab').click();
  await initialRead;
  await expect(email).toBeVisible();
  await visibility(page, false);
  await new Promise((resolve) =>
    setTimeout(resolve, Math.max(0, expiresAt * 1000 - Date.now() + 500)),
  );
  expect(refreshes).toBe(0);
  const rejectedAccess = page.waitForResponse(
    (response) =>
      response.url().endsWith('/auth/me/') && response.status() === 401,
  );
  const renewed = page.waitForResponse(
    (response) =>
      response.url().endsWith('/auth/refresh/') && response.status() === 200,
  );
  const restored = page.waitForResponse(
    (response) =>
      response.url().endsWith('/auth/me/') && response.status() === 200,
  );
  await visibility(page, true);
  await Promise.all([rejectedAccess, renewed, restored]);
  await expect(
    profile.getByRole('progressbar', {
      name: 'Carregando sua conta',
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(email).toBeVisible();
  await expect(accountError).toHaveCount(0);
  expect(refreshes).toBe(1);
  // A second foreground notification must not start another account read.
  let reads = 0;
  page.on('request', (request) => {
    if (request.url().endsWith('/auth/me/')) reads++;
  });
  await visibility(page, true);
  expect(reads).toBe(0);
  await visibility(page, false);
  await page.route('**/api/v1/auth/me/', (route) => route.abort('failed'));
  await visibility(page, true);
  await expect(accountError).toContainText(
    'Não foi possível consultar sua conta.',
  );
  await expect(accountError).toBeVisible();
  await expect(page.getByTestId('producer-perfil-tab')).toBeVisible();
  expect(refreshes).toBe(1);
  await visibility(page, false);
  await page.unroute('**/api/v1/auth/me/');
  const recovered = page.waitForResponse(
    (response) =>
      response.url().endsWith('/auth/me/') && response.status() === 200,
  );
  await visibility(page, true);
  await recovered;
  await expect(email).toBeVisible();
  await expect(accountError).toHaveCount(0);
  await expect(
    profile.getByRole('button', { name: 'Tentar novamente', exact: true }),
  ).toHaveCount(0);
  expect(refreshes).toBe(1);
});

test('planos reutilizam cache recente e consultam novamente ao retomar com cache vencido', async ({
  page,
}) => {
  await connectAPI(page);
  await login(page);
  let reads = 0;
  page.on('request', (request) => {
    if (
      new URL(request.url()).pathname === '/api/v1/planos/' &&
      request.method() === 'GET'
    )
      reads++;
  });
  const initialRead = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/api/v1/planos/' &&
      response.status() === 200,
  );
  await page.getByTestId('producer-planos-tab').click();
  await initialRead;
  await expect(
    page.getByRole('button', { name: /^Gerenciar / }).first(),
  ).toBeVisible();
  expect(reads).toBe(1);
  await page.getByTestId('producer-resumo-tab').click();
  await page.getByTestId('producer-planos-tab').click();
  await expect(
    page.getByRole('button', { name: /^Gerenciar / }).first(),
  ).toBeVisible();
  expect(reads).toBe(1);
  await page.clock.install();
  await visibility(page, false);
  await page.clock.fastForward(31_000);
  const revalidated = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/api/v1/planos/' &&
      response.status() === 200,
  );
  await visibility(page, true);
  await revalidated;
  expect(reads).toBe(2);
});

test('sessão revogada durante suspensão solicita novo login ao retornar', async ({
  page,
}) => {
  await connectAPI(page);
  let credentials;
  page.on('response', async (response) => {
    if (response.url().endsWith('/auth/login/') && response.status() === 200)
      credentials = await response.json();
  });
  await login(page);
  const initialRead = page.waitForResponse(
    (response) =>
      response.url().endsWith('/auth/me/') && response.status() === 200,
  );
  await page.getByTestId('producer-perfil-tab').click();
  await initialRead;
  await visibility(page, false);
  expect(credentials).toBeTruthy();
  const response = await fetch('http://127.0.0.1:8214/api/v1/auth/logout/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${credentials.access}`,
    },
    body: JSON.stringify({}),
  });
  expect(response.status).toBe(204);
  const rejectedRefresh = page.waitForResponse(
    (response) =>
      response.url().endsWith('/auth/refresh/') && response.status() === 401,
  );
  await visibility(page, true);
  await rejectedRefresh;
  await expect(
    page
      .getByText('Sua sessão expirou. Entre novamente.', { exact: true })
      .filter({ visible: true }),
  ).toBeVisible();
  await expect(page.getByTestId('producer-perfil-tab')).toHaveCount(0);
});
