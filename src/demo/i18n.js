import nativeStrings from './native-strings.json' with { type: 'json' };
import catalog from './locales.json' with { type: 'json' };

export const languageChoices = ['site', 'system', 'en', 'zh-CN', 'zh-TW', 'ja', 'ko'];
const translated = { 'zh-TW':0, ja:1, ko:2 };

export function resolveLanguage(choice, siteLanguage, browserLanguages = globalThis.navigator?.languages ?? []) {
  if (choice === 'site') return siteLanguage;
  if (choice !== 'system') return languageChoices.includes(choice) ? choice : siteLanguage;
  for (const item of browserLanguages) {
    const tag = item.toLowerCase();
    if (/^zh-(hant|tw|hk|mo)(-|$)/.test(tag)) return 'zh-TW';
    if (tag === 'zh' || tag.startsWith('zh-')) return 'zh-CN';
    const base = tag.split('-')[0];
    if (['en','ja','ko'].includes(base)) return base;
  }
  return siteLanguage;
}

export function translator(locale) {
  const translate = (en, cn) => locale === 'zh-CN' ? cn : catalog[en]?.[translated[locale]] ?? en;
  return (en, cn) => Array.isArray(en) ? en.map((value,i)=>translate(value,cn[i])) : translate(en,cn);
}

// Same order as scripts/sync-demo-strings.mjs.
export function nativeText(locale) {
  const column = languageChoices.indexOf(locale) - 2;
  return (key,...args) => {
    const values = nativeStrings[key];
    let next = 0;
    return (values[column] ?? values[0]).replace(/%(?:(\d+)\$)?[d@]/g,
      (_,position) => args[position ? Number(position)-1 : next++]);
  };
}
