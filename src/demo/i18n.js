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
