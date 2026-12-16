import manifest from './image-manifest.json' with { type: 'json' };
export const heroSizes = '(max-width: 1280px) 90vw, 1152px';
export const gallerySizes = '(max-width: 740px) 84vw, (max-width: 1200px) 78vw, 936px';
const attribute = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
export const imageSource = name => `/images/${name}.webp`;
export function imageCandidates(name) {
  const data = manifest[name];
  return data.widths.map(width => `${width === data.width ? imageSource(name) : `/images/${name}-${width}w.webp`} ${width}w`).join(', ');
}
export function img(name, alt, cls = '', eager = false, options = {}) {
  const data = manifest[name];
  const sizes = options.sizes || '(max-width: 740px) 90vw, (max-width: 1280px) 45vw, 576px';
  return `<img ${options.id ? `id="${options.id}"` : ''} class="${cls}" src="${imageSource(name)}" srcset="${imageCandidates(name)}" sizes="${sizes}" width="${data.width}" height="${data.height}" alt="${attribute(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}
export function setResponsiveImage(image, name, sizes) {
  const data = manifest[name];
  image.width = data.width;
  image.height = data.height;
  image.sizes = sizes;
  image.srcset = imageCandidates(name);
  image.src = imageSource(name);
}
