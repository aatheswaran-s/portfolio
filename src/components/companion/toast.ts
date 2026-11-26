/** One toast at a time, bottom centre, announced politely to screen readers. Text via textContent only. */
let box: HTMLElement | null = null;
let timer = 0;

export function toast(text: string, ms = 3200): void {
  try {
    if (!box) {
      box = document.createElement('div');
      box.className = 'toast';
      box.setAttribute('role', 'status');
      box.setAttribute('aria-live', 'polite');
      document.body.append(box);
    }
    box.textContent = text;
    box.classList.remove('toast-on');
    void box.offsetWidth;
    box.classList.add('toast-on');
    clearTimeout(timer);
    timer = window.setTimeout(() => box?.classList.remove('toast-on'), ms);
  } catch {
    /* cosmetic */
  }
}
