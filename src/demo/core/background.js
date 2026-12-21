const isColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const percent = (value, fallback, min = 0, max = 100) =>
  Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
const choose = (value, choices) => choices.includes(value) ? value : choices[0];

export const solidPresets = ['#1a2e26', '#172b42', '#30283f', '#262a30', '#dce6dc', '#f2ebdd'];
export const gradientPresets = [
  ['#16382d', '#6f9682'], ['#10243a', '#386b89'], ['#302448', '#8a739f'],
  ['#d99183', '#f1d5af'], ['#cfe8dd', '#eaf1df'], ['#435477', '#151c2d'],
];
export const stopList = colors => colors.map((color, index) => ({
  color, at: Math.round(index * 100 / (colors.length - 1)),
}));

export function backgroundFrom(raw, settings) {
  return {
    stops: Array.isArray(raw?.stops) && raw.stops.length >= 2 && raw.stops.length <= 5 &&
      raw.stops.every(stop => isColor(stop?.color)) ?
      raw.stops.map(stop => ({ color: stop.color, at: percent(stop.at, 50) })) : stopList([settings.from, settings.to]),
    kind: choose(raw?.kind, ['linear', 'radial']),
    angle: percent(raw?.angle, 45, 0, 359),
    centerX: percent(raw?.centerX, 50),
    centerY: percent(raw?.centerY, 50),
    radius: percent(raw?.radius, 100, 10, 200),
    source: choose(raw?.source, ['desktop', 'builtIn', 'custom']),
    builtIn: choose(raw?.builtIn, ['lake', 'dusk', 'forest']),
    custom: typeof raw?.custom === 'string' && /^[a-f0-9-]{36}$/.test(raw.custom) ? raw.custom : '',
    fit: choose(raw?.fit, ['fill', 'fit', 'stretch']),
    positionX: percent(raw?.positionX, 50),
    positionY: percent(raw?.positionY, 50),
    base: isColor(raw?.base) ? raw.base : settings.color,
    gradientShield: percent(raw?.gradientShield, 60),
    desktopShield: percent(raw?.desktopShield, 60),
    builtInShield: percent(raw?.builtInShield, 60),
    customShield: percent(raw?.customShield, 60),
  };
}

export function applyBackground(desktop, settings, appearance, wallpapers) {
  const a = appearance;
  const at = `${a.centerX}% ${a.centerY}%`;
  const stops = [...a.stops].sort((x, y) => x.at - y.at).map(stop =>
    `${stop.color} ${a.kind === 'radial' ? stop.at * a.radius / 100 : stop.at}%`).join(',');
  const gradient = a.kind === 'linear' ? `linear-gradient(${(a.angle + 90) % 360}deg,${stops})` :
    `radial-gradient(circle farthest-corner at ${at},${stops})`;
  const custom = wallpapers.find(w => w.id === a.custom);
  const tint = a.source === 'builtIn' ? { dusk: '#31274f60', forest: '#1c462852' }[a.builtIn] : null;
  const wallpaper = a.source === 'builtIn' ? 'url("/demo/lake.webp")' :
    a.source === 'custom' && custom ? `url("${custom.url}")` : 'var(--desktop-wallpaper)';
  const set = (key, value) => desktop.style.setProperty('--' + key, value);
  set('solid', settings.color);
  set('gradient', gradient);
  set('gradient-shield', a.gradientShield / 100);
  set('wallpaper-shield', a[a.source + 'Shield'] / 100);
  set('wallpaper-image', (tint ? `linear-gradient(${tint},${tint}),` : '') + wallpaper);
  set('wallpaper-base', a.base);
  set('wallpaper-fit', { fill: 'cover', fit: 'contain', stretch: '100% 100%' }[a.fit]);
  set('wallpaper-position', `${a.positionX}% ${a.positionY}%`);
  desktop.classList.toggle('light-overlay', settings.background === 'solid' && isLight(settings.color));
}

export function isLight(color) {
  const [r, g, b] = color.slice(1).match(/../g).map(hex => {
    const n = parseInt(hex, 16) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return r * .2126 + g * .7152 + b * .0722 >= Math.sqrt(1.05 * .05) - .05;
}
