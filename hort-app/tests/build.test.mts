import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdir, readFile } from 'node:fs/promises';
import { validateBuildEnvironment } from '../scripts/validate-build.mjs';

test('development permite Metro local sem exigir uma API de homologação', () => {
  assert.doesNotThrow(() => validateBuildEnvironment('development', undefined));
});
test('preview e produção recusam builds sem API HTTPS configurada', () => {
  for (const profile of ['preview', 'production']) {
    for (const value of [
      undefined,
      '',
      'http://192.168.1.2:8000/api/v1/',
      'https://localhost/api/v1/',
      'https://api.example.invalid/api/v1/',
      'https://api.example.test/',
      'https://usuario:senha@api.example.test/api/v1/',
      'https://api.example.test/api/v1/?token=example',
    ]) {
      assert.throws(() => validateBuildEnvironment(profile, value));
    }
    assert.doesNotThrow(() =>
      validateBuildEnvironment(
        profile,
        'https://api.hort.example.test/api/v1/',
      ),
    );
  }
});

test('imagens locais PNG e JPEG possuem conteúdo compatível com a extensão Android', async () => {
  async function check(directory: URL) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        await check(new URL(`${entry.name}/`, directory));
        continue;
      }
      const extension = entry.name.split('.').pop()?.toLowerCase();
      const signature =
        extension === 'png'
          ? Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
          : extension === 'jpg' || extension === 'jpeg'
            ? Buffer.from([0xff, 0xd8, 0xff])
            : null;
      if (!signature) continue;
      const path = new URL(entry.name, directory);
      const bytes = await readFile(path);
      assert.ok(
        bytes.subarray(0, signature.length).equals(signature),
        `${path.pathname}: o formato real deve corresponder à extensão .${extension} para a compilação Android.`,
      );
    }
  }
  await check(new URL('../assets/', import.meta.url));
});
