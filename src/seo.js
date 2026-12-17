export const site = 'https://tick-rest.fthux.com';
export const languagePath = language => language === 'zh-CN' ? '/zh-CN/' : '/';
export const languageFromPath = path => /^\/zh-CN(?:\/|$)/i.test(path) ? 'zh-CN' : 'en';
export const metadata = {
  en: {
    title: 'Tick Rest — A little pause. A better day.',
    description: 'A free, lightweight Mac break reminder built natively with Swift, SwiftUI and AppKit. Rest your eyes and stretch. Install with Homebrew. Windows version in development.',
    locale: 'en_US', image: '/og-image.png', imageAlt: 'Tick Rest — A little pause. A better day.',
  },
  'zh-CN': {
    title: 'Tick Rest — 抬起头，看看远方。',
    description: 'Tick Rest 是用 Swift、SwiftUI 和 AppKit 原生开发的免费 Mac 休息提醒工具，提醒你定时远眺、伸展和起身活动。推荐通过 Homebrew 安装，Windows 版正在开发中。',
    locale: 'zh_CN', image: '/og-image-zh-CN.png', imageAlt: 'Tick Rest — 抬起头，看看远方。',
  },
};
export function metaMarkup(language, demo = false) {
  const m = { ...metadata[language] };
  const suffix = demo ? 'demo/' : '';
  if (demo) {
    m.title = language === 'en' ? 'Try Tick Rest online' : 'Tick Rest 在线体验';
    m.description = language === 'en'
      ? 'Try break reminders, timers and Pomodoro in your browser before installing Tick Rest for Mac.'
      : '在浏览器里体验 Tick Rest 的休息方案、番茄计时、小窗和全屏提醒，无需安装。';
  }
  const url = site + languagePath(language) + suffix;
  return `<title>${m.title}</title>
    <meta name="description" content="${m.description}">
    <link rel="canonical" href="${url}">
    <link rel="alternate" hreflang="en" href="${site}/${suffix}">
    <link rel="alternate" hreflang="zh-CN" href="${site}/zh-CN/${suffix}">
    <link rel="alternate" hreflang="x-default" href="${site}/${suffix}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Tick Rest">
    <meta property="og:title" content="${m.title}">
    <meta property="og:description" content="${m.description}">
    <meta property="og:url" content="${url}">
    <meta property="og:locale" content="${m.locale}">
    <meta property="og:locale:alternate" content="${metadata[language === 'en' ? 'zh-CN' : 'en'].locale}">
    <meta property="og:image" content="${site}${m.image}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${m.imageAlt}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${m.title}">
    <meta name="twitter:description" content="${m.description}">
    <meta name="twitter:image" content="${site}${m.image}">
    <meta name="twitter:image:alt" content="${m.imageAlt}">`;
}
export function updateMetadata(language) {
  const m = metadata[language];
  document.documentElement.lang = language;
  document.title = m.title;
  document.querySelector('link[rel="canonical"]').href = site + languagePath(language);
  const values = {
    'meta[name="description"]': m.description,
    'meta[property="og:title"]': m.title,
    'meta[property="og:description"]': m.description,
    'meta[property="og:url"]': site + languagePath(language),
    'meta[property="og:locale"]': m.locale,
    'meta[property="og:locale:alternate"]': metadata[language === 'en' ? 'zh-CN' : 'en'].locale,
    'meta[property="og:image"]': site + m.image,
    'meta[property="og:image:alt"]': m.imageAlt,
    'meta[name="twitter:title"]': m.title,
    'meta[name="twitter:description"]': m.description,
    'meta[name="twitter:image"]': site + m.image,
    'meta[name="twitter:image:alt"]': m.imageAlt,
  };
  for (const [selector, value] of Object.entries(values)) document.querySelector(selector).content = value;
}
