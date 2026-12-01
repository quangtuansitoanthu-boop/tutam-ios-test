import { tick } from 'svelte';
import { acquireScrollLock } from './scroll-lock';
import { acquireNativeDialogDim } from './native-system-bars';


const modalStack: HTMLDialogElement[] = [];
const topModal = () => [...modalStack].reverse().find(item => item.isConnected && (item.open || item.hasAttribute?.('open')));
function closeModal(dialog: HTMLDialogElement) {
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}

/** Use the same cancellation semantics for hardware Back as for Escape. */
export function dismissTopModal(): boolean {
  const dialog = topModal();
  if (!dialog) return false;
  if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) closeModal(dialog);
  return true;
}

function solidHexBackground(element: Element | null): string | undefined {
  if (!element || typeof getComputedStyle !== 'function') return undefined;
  const match = getComputedStyle(element).backgroundColor?.match(
    /^rgba?\(\s*(\d+)[, ]+\s*(\d+)[, ]+\s*(\d+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/
  );
  if (!match || (match[4] !== undefined && Number(match[4]) < 0.99)) return undefined;
  return '#' + match.slice(1, 4).map((value) => Number(value).toString(16).padStart(2, '0')).join('');
}

function detectDialogDimOptions(dialog: HTMLDialogElement): { skip?: boolean; bottomBackgroundColor?: string } {
  if (typeof window === 'undefined' || typeof dialog.getBoundingClientRect !== 'function') return {};
  const rect = dialog.getBoundingClientRect();
  const vh = window.innerHeight || 0;
  if (!vh || !rect.height) return {};
  const dialogBg = solidHexBackground(dialog);
  // Full-screen solid dialogs (e.g. MeditationScreen, PreceptPracticeScreen) cover top & bottom themselves.
  if (rect.top <= 2 && rect.bottom >= vh - 2 && dialogBg) {
    return { skip: true };
  }
  // Bottom sheets sit flush against the bottom edge while leaving the top backdrop exposed.
  if (rect.bottom >= vh - 2 && rect.top > 24 && dialogBg) {
    return { bottomBackgroundColor: dialogBg };
  }
  // Wrapper dialogs like .rosary-select__dialog span 100dvh transparently and anchor a panel at the bottom.
  const panel = dialog.querySelector?.('.rosary-select__panel, .bottom-sheet-panel');
  if (panel && typeof panel.getBoundingClientRect === 'function') {
    const panelRect = panel.getBoundingClientRect();
    const panelBg = solidHexBackground(panel);
    if (panelBg && panelRect.bottom >= vh - 2 && panelRect.top > 24) {
      return { bottomBackgroundColor: panelBg };
    }
  }
  return {};
}

/** Native top-layer modality, with keyboard boundaries and teardown-safe focus. */
export function modalDialog(dialog: HTMLDialogElement) {
  let disposed = false;
  let opened = false;
  let releaseScroll: (() => void) | undefined;
  let releaseDialogDim: (() => void) | undefined;
  let returnFocus: HTMLElement | null = null;
  let fallback = false;
  let releaseFallback: (() => void) | undefined;

  function containFocus(event: FocusEvent): void {
    if (topModal() === dialog && event.target instanceof Node && !dialog.contains(event.target)) {
      (dialog.querySelector<HTMLElement>('[data-modal-focus]') ?? dialog).focus({ preventScroll: true });
    }
  }

  function keydown(event: KeyboardEvent): void {
    if (fallback && event.key === 'Escape' && topModal() === dialog) {
      event.preventDefault(); event.stopPropagation();
      if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) closeModal(dialog);
      return;
    }
    if (event.key !== 'Tab' || event.defaultPrevented || topModal() !== dialog) return;
    const controls = [...dialog.querySelectorAll<HTMLElement>(
      'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
    )].filter((element) => element.tabIndex >= 0 && element.getClientRects().length && !element.closest('[inert]'));
    const first = controls[0];
    const last = controls[controls.length - 1];
    const active = document.activeElement;
    const atStart = active === dialog || (active instanceof HTMLElement && active.hasAttribute('data-modal-focus') && !controls.includes(active));
    if (!first || !last) {
      event.preventDefault();
      dialog.focus();
    } else if (event.shiftKey && (active === first || atStart || !dialog.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || atStart || !dialog.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  }

  // Let the preceding chooser finish restoring focus before opening its successor.
  void tick().then(() => {
    if (disposed || !dialog.isConnected) return;
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    fallback = typeof dialog.showModal !== 'function' || typeof dialog.close !== 'function';
    if (!fallback) dialog.showModal();
    else {
      // iOS 14–15.3 has no native dialog API. Keep the same dialog content and
      // place it above route stacking contexts without installing another owner.
      const anchor = document.createComment('modal-position');
      dialog.before(anchor);
      const layer = document.createElement('div');
      Object.assign(layer.style, { position: 'fixed', inset: '0', display: 'grid', placeItems: 'center',
        overflow: 'auto', zIndex: String(2147483000 + modalStack.length), background: 'var(--practice-dialog-backdrop)' });
      const previous = ['role', 'aria-modal', 'tabindex', 'style'].map(name => [name, dialog.getAttribute(name)] as const);
      dialog.setAttribute('open', '');
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('tabindex', '-1');
      document.body.append(layer);
      layer.append(dialog);
      const layout = getComputedStyle(dialog);
      // Full-screen consumers own their flex/grid layout, fixed positioning and
      // clickable backdrop. Only supply missing defaults for a compact dialog.
      if (!layout.display || layout.display === 'none' || layout.display === 'inline') dialog.style.display = 'block';
      if (layout.position !== 'fixed' && layout.position !== 'absolute'
        && !dialog.style.maxHeight && (!layout.maxHeight || layout.maxHeight === 'none')) {
        dialog.style.maxHeight = 'calc(100vh - var(--space-page) * 2 - env(safe-area-inset-top) - env(safe-area-inset-bottom))';
      }
      document.addEventListener('focusin', containFocus, true);
      releaseFallback = () => {
        document.removeEventListener('focusin', containFocus, true);
        // Không đưa trở lại DOM dialog đã bị Svelte gỡ khi đóng nhánh {#if}.
        if (anchor.isConnected && dialog.isConnected) anchor.replaceWith(dialog);
        else { anchor.remove(); dialog.remove(); }
        layer.remove();
        for (const [name, value] of previous) {
          if (value === null) dialog.removeAttribute(name);
          else dialog.setAttribute(name, value);
        }
      };
    }
    modalStack.push(dialog);
    opened = true;
    releaseScroll = acquireScrollLock();
    const dimOptions = detectDialogDimOptions(dialog);
    if (!dimOptions.skip) {
      releaseDialogDim = acquireNativeDialogDim(
        dimOptions.bottomBackgroundColor ? { bottomBackgroundColor: dimOptions.bottomBackgroundColor } : undefined
      );
    }
    dialog.addEventListener('keydown', keydown);
    (dialog.querySelector<HTMLElement>('[data-modal-focus]') ?? dialog).focus({ preventScroll: true });
  });

  return {
    destroy(): void {
      disposed = true;
      if (!opened) return;
      const index = modalStack.indexOf(dialog);
      if (index !== -1) modalStack.splice(index, 1);
      dialog.removeEventListener('keydown', keydown);
      closeModal(dialog);
      releaseFallback?.();
      releaseDialogDim?.();
      releaseScroll?.();
      // Do not steal focus from a successor opened during the same update.
      const activeDialog = topModal();
      if (returnFocus?.isConnected && (!activeDialog || activeDialog.contains(returnFocus))) {
        returnFocus.focus({ preventScroll: true });
      }
    },
  };
}
