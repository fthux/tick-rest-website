// Optional refresh from a Tick Rest macOS checkout. Builds use the checked-in catalog.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.argv[2] ?? '../tick-rest/tick-rest-macos';
const locales = ['en','zh-Hans','zh-Hant','ja','ko'];
const tables = await Promise.all(locales.map(async locale => {
  const path = join(root, 'Sources/TickRestCore/Resources',locale+'.lproj','Localizable.strings');
  const source = await readFile(path,'utf8');
  return Object.fromEntries([...source.matchAll(/^"([^"]+)" = (".*");$/gm)].map(([,key,value]) =>
    [key,JSON.parse(value).replaceAll('{appName}','Tick Rest')]));
}));
const include = /^(menu|state|settings|about|data|common|language|general|status_dot|permission|theme|plan|timing|rhythm|break|duration|schedule|reminder|sound|style|start_mode|overview|displays?|validation|rest|idea|welcome|warning)\.|^update\.(title|idle|check|history|automatic_install|auto_help)$|^background\.(?!failure|.*error|library|processing|last_sync|category)/;
const lines = Object.keys(tables[0]).filter(key=>include.test(key)).sort().map(key=>{
  const values = tables.map((table,i)=>{
    if (!table[key]) throw Error(`Missing ${locales[i]} / ${key}`);
    return table[key];
  });
  return `  "${key}": ${JSON.stringify(values)}`;
});
await writeFile(new URL('../src/demo/native-strings.json', import.meta.url),'{\n'+lines.join(',\n')+'\n}\n');
