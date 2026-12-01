<script lang="ts">
  import { modalDialog } from '$lib/browser/modal-dialog';
  import ItalicParensText from './ItalicParensText.svelte';
  import { getLocaleContext } from '$lib/stores/locale.svelte';
  import { getDivinationCopy } from '$lib/i18n/divination-ui';

  interface Props {
    open: boolean;
    kind: 'quan-am' | 'moc-luan';
    onClose: () => void;
  }

  let { open, kind, onClose }: Props = $props();
  const locale = getLocaleContext();
  const isEn = $derived(locale.current === 'en');
  const copy = $derived(getDivinationCopy(isEn));
</script>

{#if open}
  <dialog
    class="div-guide-dialog"
    data-dialog-glass
    use:modalDialog
    aria-labelledby="divGuideTitle"
    oncancel={(event) => {
      event.preventDefault();
      onClose();
    }}
    onclick={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}
  >
    <div class="div-guide-card">
      <div class="div-guide-header">
        <div class="div-guide-header-copy">
          <span class="div-guide-eyebrow">
            {kind === 'quan-am' ? copy.guide.quanAmEyebrow : copy.guide.mocLuanEyebrow}
          </span>
          <h2 id="divGuideTitle" class="div-guide-title">
            {kind === 'quan-am' ? copy.guide.quanAmTitle : copy.guide.mocLuanTitle}
          </h2>
        </div>
        <button
          type="button"
          class="div-guide-close"
          aria-label={copy.closeLabel}
          onclick={onClose}
          data-modal-focus
        >
          ✕
        </button>
      </div>

      <div class="div-guide-body">
        {#if kind === 'quan-am'}
          <p class="div-guide-lead">
            <ItalicParensText text={copy.guide.quanAmLead} />
          </p>
          <ol class="div-guide-steps">
            {#each copy.guide.quanAmSteps as step, idx (idx)}
              <li><ItalicParensText text={step} /></li>
            {/each}
          </ol>
        {:else}
          <p class="div-guide-lead">
            <ItalicParensText text={copy.guide.mocLuanLead} />
          </p>
          <ol class="div-guide-steps">
            {#each copy.guide.mocLuanSteps as step, idx (idx)}
              <li><ItalicParensText text={step} /></li>
            {/each}
          </ol>
        {/if}
      </div>

      <div class="div-guide-footer">
        <button type="button" class="div-btn div-btn--primary" onclick={onClose}>
          {copy.understoodBtn}
        </button>
      </div>
    </div>
  </dialog>
{/if}

<style>
  .div-guide-dialog {
    margin: auto;
    padding: 0;
    border: 1px solid var(--border);
    border-radius: var(--radius-feature);
    background: var(--card);
    color: var(--text);
    width: min(560px, calc(100vw - 24px));
    max-height: min(86dvh, 720px);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
    overflow: hidden;
  }
  .div-guide-dialog::backdrop {
    background: var(--practice-dialog-backdrop, rgba(0, 0, 0, 0.52));
    backdrop-filter: blur(4px);
  }
  .div-guide-card {
    display: flex;
    flex-direction: column;
    max-height: min(86dvh, 720px);
  }
  .div-guide-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 18px;
    border-bottom: 1px solid var(--border2);
    background: var(--bg2);
  }
  .div-guide-header-copy {
    flex: 1;
    min-width: 0;
    text-align: center;
  }
  .div-guide-eyebrow {
    display: block;
    font-size: var(--font-size-meta);
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--brown);
  }
  .div-guide-title {
    margin: 2px 0 0;
    font-size: var(--font-size-card-title);
    font-weight: 700;
    color: var(--text);
    text-transform: uppercase;
    text-wrap: balance;
  }
  .div-guide-close {
    flex-shrink: 0;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: 1px solid var(--border);
    background: var(--card);
    color: var(--text);
    font-size: 16px;
    font-weight: 700;
    cursor: pointer;
    display: grid;
    place-items: center;
  }
  .div-guide-body {
    padding: 16px 18px;
    overflow-y: auto;
    font-family: var(--font-app);
    font-size: 14px;
    line-height: 1.65;
    color: var(--text2);
    text-align: justify;
  }
  .div-guide-lead {
    margin: 0 0 12px;
    color: var(--text);
  }
  .div-guide-steps {
    margin: 0;
    padding-left: 18px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .div-guide-footer {
    padding: 12px 18px;
    border-top: 1px solid var(--border2);
    background: var(--bg2);
    display: flex;
    justify-content: flex-end;
  }
  .div-btn {
    min-height: 44px;
    min-width: 112px;
    padding: 10px 20px;
    border-radius: var(--radius-control);
    border: none;
    font-family: var(--font-app);
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
  }
  .div-btn--primary {
    background: linear-gradient(135deg, var(--gold2), var(--gold));
    color: var(--on-gold);
  }
  :global([data-theme='dark']) .div-guide-eyebrow {
    color: var(--gold2);
  }
  .div-guide-dialog{
    background:var(--dialog-surface-background,var(--card));
    border-color:var(--dialog-surface-border,var(--border));
    box-shadow:var(--dialog-surface-shadow,var(--shadow-xl));
  }
  .div-guide-close,.div-btn{
    background-image:linear-gradient(145deg,var(--glass-button-edge),transparent 55%);
    box-shadow:var(--glass-button-shadow);
    transition:box-shadow var(--motion-press) var(--ease-standard);
  }
  .div-btn--primary{background:linear-gradient(145deg,var(--glass-button-edge),transparent 55%),linear-gradient(135deg,var(--gold2),var(--gold))}
  .div-guide-close:active,.div-btn:active{box-shadow:var(--glass-button-pressed-shadow)}
  @media(prefers-reduced-motion:reduce){.div-guide-close,.div-btn{transition:none}}
  @media(prefers-reduced-transparency:reduce){.div-guide-dialog{background:var(--card);backdrop-filter:none;-webkit-backdrop-filter:none}}
</style>
