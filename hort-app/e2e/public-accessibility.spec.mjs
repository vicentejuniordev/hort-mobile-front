import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 320, height: 640 } });

test('login associa erros aos campos e permite corrigir pelo teclado', async ({
  page,
}) => {
  let loginRequests = 0;
  page.on('request', (request) => {
    if (request.url().includes('/auth/login/')) loginRequests++;
  });
  await page.goto('/login');
  const email = page.getByRole('textbox', { name: 'E-mail', exact: true });
  const password = page.getByLabel('Senha', { exact: true });
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAccessibleDescription('Informe um e-mail válido.');
  await email.fill('acessibilidade@example.test');
  await expect(email).toHaveAttribute('aria-invalid', 'false');
  await expect(email).toHaveAccessibleDescription('');
  await email.press('Enter');
  await expect(password).toBeFocused();
  await password.press('Enter');
  await expect(password).toBeFocused();
  await expect(password).toHaveAccessibleDescription('Informe sua senha.');
  await expect(
    page.getByRole('button', { name: 'Mostrar senha' }),
  ).toBeEnabled();
  // Native Web's on-drag mode also dismisses on programmatic scrolling.
  // Error focus can itself scroll this small viewport; keep the field focused.
  await password.evaluate(async (input) => {
    let scroller = input.parentElement;
    while (scroller && scroller.scrollHeight <= scroller.clientHeight)
      scroller = scroller.parentElement;
    if (!scroller) throw new Error('Esperada uma tela rolável.');
    await new Promise((resolve) => {
      scroller.addEventListener(
        'scroll',
        () => requestAnimationFrame(() => requestAnimationFrame(resolve)),
        { once: true },
      );
      scroller.scrollTop = scroller.scrollTop > 0 ? 0 : scroller.scrollHeight;
    });
  });
  await expect(password).toBeFocused();
  expect(loginRequests).toBe(0);
});

test('recuperação mantém foco no e-mail inválido e anuncia a correção necessária', async ({
  page,
}) => {
  await page.goto('/recuperar-senha');
  const email = page.getByRole('textbox', { name: 'E-mail', exact: true });
  await page
    .getByRole('button', { name: 'Enviar link de recuperação' })
    .click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAccessibleDescription(/e-mail/i);
  await expect(page.getByRole('alert')).toContainText(/e-mail/i);
  await email.fill('acessibilidade@example.test');
  await expect(email).toHaveAccessibleDescription('');
});

test('cadastro identifica separadamente os erros das duas senhas e o primeiro campo inválido', async ({
  page,
}) => {
  await page.goto('/cadastro?perfil=cliente');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  const email = page.getByRole('textbox', { name: 'E-mail', exact: true });
  const password = page.getByLabel('Senha', { exact: true });
  const confirmation = page.getByLabel('Confirmar senha', { exact: true });
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(password).toHaveAttribute('aria-invalid', 'true');
  await expect(confirmation).toHaveAttribute('aria-invalid', 'true');
  const descriptions = await Promise.all(
    [email, password, confirmation].map((field) =>
      field.getAttribute('aria-describedby'),
    ),
  );
  expect(new Set(descriptions).size).toBe(3);
  for (const field of [email, password, confirmation]) {
    await expect(field).toHaveAccessibleDescription(/.+/);
  }
});
