const allowed = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/avif']);
export const wallpaperLimit = 8;
let db;

function open() {
  if (!db) db = new Promise((resolve, reject) => {
    const request = indexedDB.open('tickrest-wallpapers', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('wallpapers', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return db;
}

async function transact(mode, action) {
  const database = await open();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('wallpapers', mode);
    const request = action(transaction.objectStore('wallpapers'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function loadWallpapers() {
  return (await transact('readonly', store => store.getAll())).filter(item =>
    /^[a-f0-9-]{36}$/.test(item.id) && typeof item.name === 'string' &&
    /^data:image\/(?:webp|png);base64,[a-z0-9+/=]+$/i.test(item.url)
  ).sort((a, b) => a.added - b.added).slice(0, wallpaperLimit);
}

export async function importWallpaper(file) {
  if (!file || !allowed.has(file.type) || file.size > 20 * 1024 * 1024) throw new Error('format');
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const result = { id: crypto.randomUUID(), name: file.name.slice(0, 100), added: Date.now(), url: canvas.toDataURL('image/webp', .82) };
    await transact('readwrite', store => store.put(result));
    return result;
  } finally {
    bitmap.close();
  }
}

export function removeWallpaper(id) {
  return transact('readwrite', store => store.delete(id));
}
