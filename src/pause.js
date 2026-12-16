export function bindPause(t) {
  const dialog = document.querySelector('#pause-dialog');
  const heading = dialog.querySelector('#pause-title');
  const description = dialog.querySelector('#pause-description');
  const count = dialog.querySelector('#pause-count');
  const announcement = dialog.querySelector('#pause-announcement');
  let timer;

  document.querySelector('#start-pause').addEventListener('click', () => {
    heading.textContent = t.breathe;
    description.textContent = t.breatheSub;
    count.textContent = '00:20';
    announcement.textContent = '';
    dialog.classList.remove('complete');
    dialog.showModal();
    document.body.classList.add('dialog-open');
    // Use elapsed time even when the browser throttles a background tab.
    const end = Date.now() + 20000;
    timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      count.textContent = `00:${String(remaining).padStart(2, '0')}`;
      if (remaining > 0) return;
      clearInterval(timer);
      dialog.classList.add('complete');
      heading.textContent = t.breatheDone;
      description.textContent = t.breatheEnd;
      announcement.textContent = t.breatheDone;
    }, 250);
  });
  dialog.querySelector('#close-pause').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    clearInterval(timer);
    document.body.classList.remove('dialog-open');
  });
  return () => clearInterval(timer);
}
