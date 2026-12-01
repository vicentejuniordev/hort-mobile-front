import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

// Reuse the two vector leaves already adopted by the app's design system.
const source = await readFile('assets/brand/leaves.svg', 'utf8');
const paths = source.match(/<path\b[^>]*\/>/g).join('\n');
const browser = await chromium.launch({
  ...(process.env.HORT_E2E_CHROMIUM
    ? { executablePath: process.env.HORT_E2E_CHROMIUM }
    : {}),
});
try {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 1024 },
  });
  for (const [name, background, monochrome] of [
    ['icon', '#FFFFFD', false],
    ['foreground', null, false],
    ['monochrome', null, true],
  ]) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${background ? `<rect width="1024" height="1024" fill="${background}"/>` : ''}<g transform="translate(116 332) scale(8)">${monochrome ? paths.replaceAll('#2E7D32', '#000000') : paths}</g></svg>\n`;
    const base = `assets/distribution/${name}`;
    await writeFile(`${base}.svg`, svg);
    await page.setContent(
      `<style>html,body{margin:0;background:transparent}</style>${svg}`,
    );
    await page.screenshot({ path: `${base}.png`, omitBackground: !background });
  }
} finally {
  await browser.close();
}
