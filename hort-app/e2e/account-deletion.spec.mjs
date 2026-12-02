import { test, expect } from '@playwright/test';
import { connectAPI } from './support.mjs';

const password = 'Deletion-e2e-example!42';
let sequence = 0;
function cpf(number) {
  const digits = String(number).padStart(9, '0').split('').map(Number);
  for (const size of [9, 10]) {
    const remainder =
      digits.reduce(
        (sum, digit, index) => sum + digit * (size + 1 - index),
        0,
      ) % 11;
    digits.push(remainder < 2 ? 0 : 11 - remainder);
  }
  return digits.join('');
}
async function register() {
  const suffix = `${Date.now()}-${++sequence}`;
  const email = `deletion-${suffix}@example.test`;
  const response = await fetch(
    'http://127.0.0.1:8214/api/v1/auth/register/cliente/',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: 'Conta sintética de exclusão',
        email,
        password,
        password_confirm: password,
        cpf: cpf(323445000 + sequence),
        endereco: {
          rua: 'Rua de teste, 1',
          bairro: 'Centro',
          cidade: 'Fortaleza',
          estado: 'CE',
        },
      }),
    },
  );
  expect(response.status).toBe(201);
  return { email, password };
}
async function login(page, account) {
  await connectAPI(page);
  await page.goto('/login');
  await page.getByLabel('E-mail', { exact: true }).fill(account.email);
  await page.getByLabel('Senha', { exact: true }).fill(account.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page
    .getByText('Perfil', { exact: true })
    .filter({ visible: true })
    .last()
    .click();
  await page
    .getByRole('button', { name: 'Excluir minha conta', exact: true })
    .click();
  await expect(
    page.getByText('Prazo: imediatamente após a confirmação'),
  ).toBeVisible();
}
async function review(page, value = password) {
  await page.getByLabel('Senha atual', { exact: true }).fill(value);
  await page
    .getByLabel('Digite EXCLUIR para confirmar', { exact: true })
    .fill('EXCLUIR');
  await page
    .getByRole('button', { name: 'Revisar exclusão', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Excluir definitivamente', exact: true }),
  ).toBeVisible();
}
async function loginStatus(account) {
  return (
    await fetch('http://127.0.0.1:8214/api/v1/auth/login/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(account),
    })
  ).status;
}

test('exclusão real exige confirmação, permite desistir e trata senha incorreta', async ({
  page,
}) => {
  const account = await register();
  let posts = 0;
  page.on('request', (request) => {
    if (
      request.url().endsWith('/auth/account-deletion/') &&
      request.method() === 'POST'
    )
      posts++;
  });
  await login(page, account);
  await review(page);
  await page
    .getByRole('button', { name: 'Manter minha conta', exact: true })
    .click();
  expect(posts).toBe(0);
  expect(await loginStatus(account)).toBe(200);
  await review(page, 'wrong-password');
  await page
    .getByRole('button', { name: 'Excluir definitivamente', exact: true })
    .click();
  await expect(
    page.getByLabel('Senha atual', { exact: true }),
  ).toHaveAccessibleDescription('Senha incorreta.');
  expect(posts).toBe(1);
  await review(page);
  await page
    .getByRole('button', { name: 'Excluir definitivamente', exact: true })
    .click();
  await expect(
    page.getByText(
      'Sua conta foi excluída. As sessões foram encerradas em todos os dispositivos.',
      { exact: true },
    ),
  ).toBeVisible();
  expect(posts).toBe(2);
  expect(await loginStatus(account)).toBe(401);
});

test('resposta perdida não anuncia sucesso nem repete a exclusão', async ({
  page,
}) => {
  const account = await register();
  await login(page, account);
  let posts = 0;
  await page.route('**/auth/account-deletion/', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    posts++;
    const response = await fetch(
      'http://127.0.0.1:8214/api/v1/auth/account-deletion/',
      {
        method: 'POST',
        headers: route.request().headers(),
        body: route.request().postData(),
      },
    );
    expect(response.status).toBe(204);
    await route.abort('failed');
  });
  await review(page);
  await page
    .getByRole('button', { name: 'Excluir definitivamente', exact: true })
    .click();
  await expect(
    page.getByText(
      /Não foi possível confirmar a exclusão. Ela pode ter sido concluída/,
    ),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Revisar exclusão' }),
  ).toBeDisabled();
  await expect(
    page.getByText('Sua conta foi excluída.', { exact: true }),
  ).toHaveCount(0);
  expect(posts).toBe(1);
  expect(await loginStatus(account)).toBe(401);
  await page.getByRole('button', { name: 'Verificar minha conta' }).click();
  await expect(
    page.getByText('Sua sessão expirou. Entre novamente.', { exact: true }),
  ).toBeVisible();
  expect(posts).toBe(1);
});

test('página externa exclui a conta sem instalar ou autenticar no aplicativo', async ({
  page,
}) => {
  const account = await register();
  await page.goto('http://127.0.0.1:8214/excluir-conta/');
  await page.getByLabel('E-mail:', { exact: true }).fill(account.email);
  await page.getByLabel('Senha atual:', { exact: true }).fill(account.password);
  await page
    .getByLabel('Digite EXCLUIR para confirmar:', { exact: true })
    .fill('EXCLUIR');
  await page
    .getByRole('button', { name: 'Excluir minha conta definitivamente' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Conta excluída' }),
  ).toBeVisible();
  expect(await loginStatus(account)).toBe(401);
});
