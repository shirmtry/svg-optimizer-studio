const { Buffer } = require('node:buffer');
const { test, expect } = require('@playwright/test');
const { unzipSync, strFromU8 } = require('fflate');

const sample =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><title>Tiếng Việt</title><metadata>Unnecessary metadata for testing compression.</metadata><rect x="0" y="0" width="24" height="24" fill="#ff0000" /></svg>';
async function downloadBytes(download) {
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

test('opens a real SVG, previews it, and downloads optimized bytes', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await expect(
    page.getByRole('heading', { name: 'SVG Studio', exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: 'test-results/desktop.png', fullPage: true });
  await page.locator('.load-file-input').setInputFiles({
    name: 'sample.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(sample),
  });
  const output = page.locator('a.major-floating-action-button');
  await expect(output).toHaveAttribute('download', /sample/);
  await expect(page.locator('img.svg-frame')).toBeVisible();
  await expect
    .poll(() =>
      page.locator('img.svg-frame').evaluate((img) => img.naturalWidth),
    )
    .toBeGreaterThan(0);
  const pending = page.waitForEvent('download');
  await output.click();
  const bytes = await downloadBytes(await pending);
  expect(bytes.length).toBeLessThan(Buffer.byteLength(sample));
  expect(bytes.toString()).toContain('<svg');
  expect(errors).toEqual([]);
});
test('batch reports failures, deduplicates filenames, and produces a valid ZIP', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Tối ưu nhiều file → ZIP' }).click();
  await page.locator('#batch-input').setInputFiles([
    {
      name: 'icon.svg',
      mimeType: 'image/svg+xml',
      buffer: Buffer.from(sample),
    },
    {
      name: 'icon.svg',
      mimeType: 'image/svg+xml',
      buffer: Buffer.from(sample.replace('#ff0000', '#0000ff')),
    },
    {
      name: 'bad.svg',
      mimeType: 'image/svg+xml',
      buffer: Buffer.from('this is not SVG'),
    },
  ]);
  await page
    .getByRole('button', { name: 'Bắt đầu tối ưu', exact: true })
    .click();
  await expect(page.locator('#batch-status')).toContainText('Hoàn tất 2/3');
  await expect(page.locator('#batch-list tr')).toHaveCount(3);
  await expect(page.locator('#batch-list')).toContainText('Lỗi:');
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: '↓ Tải ZIP', exact: true }).click();
  const entries = unzipSync(await downloadBytes(await pending));
  expect(Object.keys(entries).sort()).toEqual(['icon-1.svg', 'icon.svg']);
  for (const bytes of Object.values(entries))
    expect(strFromU8(bytes)).toContain('<svg');
});
test('SVG preview cannot execute embedded scripts or load external image resources', async ({
  page,
}) => {
  const external = [];
  page.on('request', (r) => {
    if (r.url().includes('example.com')) external.push(r.url());
  });
  await page.addInitScript(() =>
    window.addEventListener('message', (event) => {
      if (event.data === 'svg-script') window.svgScriptExecuted = true;
    }),
  );
  await page.goto('./');
  const malicious =
    '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><script>parent.postMessage("svg-script","*")</script><image href="https://example.com/pixel.png" width="20" height="20"/><rect width="10" height="10"/></svg>';
  await page.locator('.load-file-input').setInputFiles({
    name: 'isolated.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(malicious),
  });
  await expect(page.locator('img.svg-frame')).toBeVisible();
  await expect
    .poll(() => page.locator('img.svg-frame').evaluate((img) => img.complete))
    .toBe(true);
  expect(await page.evaluate(() => window.svgScriptExecuted)).toBeUndefined();
  expect(external).toEqual([]);
});
test('mobile batch dialog fits and invalid file selection has a useful message', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.getByRole('button', { name: 'Tối ưu nhiều file → ZIP' }).click();
  await page.locator('#batch-input').setInputFiles({
    name: 'note.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('hello'),
  });
  await expect(page.locator('#batch-status')).toContainText(
    'Chỉ nhận file .svg',
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true });
});
