import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { renderDocument } from '../src/document.js';
import { languagePath } from '../src/seo.js';

const dist = new URL('../dist/', import.meta.url);
for (const path of ['', 'demo/']) {
  const template = await readFile(new URL(path + 'index.html', dist), 'utf8');
  for (const language of ['en', 'zh-CN']) {
    const dir = new URL(languagePath(language).slice(1) + path, dist);
    await mkdir(dir, { recursive: true });
    await writeFile(new URL('index.html', dir), renderDocument(template, language, !!path));
  }
}
console.log('Generated localized home and demo pages.');
