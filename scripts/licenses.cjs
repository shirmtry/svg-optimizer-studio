/* eslint-disable no-await-in-loop -- Parent traversal and ordered dependency notices are sequential. */
const process = require('node:process');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createRequire } = require('node:module');

const root = path.resolve(__dirname, '..');
const visited = new Set();
const chunks = [];
async function collect(name, parent) {
  const req = createRequire(path.join(parent, 'package.json'));
  let entry;
  try {
    entry = req.resolve(name);
  } catch {
    return;
  }

  let dir = path.dirname(entry);
  let info;
  while (dir !== path.dirname(dir)) {
    try {
      const parsed = JSON.parse(
        await fs.readFile(path.join(dir, 'package.json'), 'utf8'),
      );
      if (parsed.name === name) {
        info = parsed;
        break;
      }
    } catch {}

    dir = path.dirname(dir);
  }

  if (!info || visited.has(dir)) return;
  visited.add(dir);
  chunks.push(
    `\n\n===== ${info.name} ${info.version} (${
      info.license || 'see notice'
    }) =====\n`,
  );
  for (const file of await fs.readdir(dir, { withFileTypes: true })) {
    if (file.isFile() && /^(licen[sc]e|copying)(\.|$)/i.test(file.name))
      chunks.push(await fs.readFile(path.join(dir, file.name), 'utf8'));
  }

  for (const dependency of Object.keys(info.dependencies || {}))
    await collect(dependency, dir);
}

(async () => {
  chunks.push(await fs.readFile(path.join(root, 'LICENSE.md'), 'utf8'));
  for (const name of ['svgo', 'nanoevents', 'pako', 'prismjs', 'fflate'])
    await collect(name, root);
  await fs.writeFile(
    path.join(root, 'build/THIRD_PARTY_LICENSES.txt'),
    chunks.join('\n'),
  );
  await fs.copyFile(
    path.join(root, 'THIRD_PARTY_NOTICES.md'),
    path.join(root, 'build/THIRD_PARTY_NOTICES.md'),
  );
  await fs.copyFile(
    path.join(root, 'src/fonts/OFL.txt'),
    path.join(root, 'build/fonts/OFL.txt'),
  );
  console.log(`License notices: ${visited.size} packages.`);
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
