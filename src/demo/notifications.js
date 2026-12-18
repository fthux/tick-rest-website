const tag = 'tickrest-warning';
let worker;

export const notificationPermission = () => typeof Notification === 'function' ? Notification.permission : 'unsupported';

function registration() {
  if (!navigator.serviceWorker) return Promise.resolve(null);
  if (!worker) {
    const scope = '/demo/';
    worker = navigator.serviceWorker.register('/rest-notifications.js',{scope}).catch(() => null);
  }
  return worker;
}

export class Warnings {
  constructor() {
    this.revision = 0;
    this.notice = null;
    this.registration = null;
    this.instance = Math.random().toString(36).slice(2);
  }

  async show(title, body) {
    if (notificationPermission() !== 'granted') return;
    const closing = this.close();
    const revision = this.revision;
    await closing;
    if (revision !== this.revision) return;
    try {
      this.notice = new Notification(title,{body,tag});
      this.notice.onclick = () => { window.focus(); this.close(); };
      return;
    } catch { /* Some browsers only implement worker notifications. */ }
    const reg = await registration();
    if (!reg || revision !== this.revision) return;
    try {
      this.registration = reg;
      const workerTag = `${tag}-${this.instance}-${revision}`;
      await reg.showNotification(title,{body,tag:workerTag,data:{url:location.href}});
      if (revision !== this.revision) await this.closeWorker(reg,workerTag);
    } catch { /* The page still shows its own warning. */ }
  }

  async closeWorker(reg,workerTag) {
    try {
      const notices = await reg.getNotifications({tag:workerTag});
      for (const notice of notices) notice.close();
    } catch {}
  }

  async close() {
    const workerTag = `${tag}-${this.instance}-${this.revision++}`;
    this.notice?.close();
    this.notice = null;
    if (this.registration) await this.closeWorker(this.registration,workerTag);
  }
}
