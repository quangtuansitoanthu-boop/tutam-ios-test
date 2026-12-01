<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import './divination-shared.css';
  import DivinationGuideDialog from './DivinationGuideDialog.svelte';
  import DivinationHistoryPanel from './DivinationHistoryPanel.svelte';
  import ItalicParensText from './ItalicParensText.svelte';
  import QuanAmArtwork from './QuanAmArtwork.svelte';
  import type { CoinFaces } from './quan-am-artwork';
  import { COIN_MOTION_MS, STICK_MOTION_MS } from './quan-am-artwork';
  import { createDivinationAudio } from '$lib/browser/divination-audio';
  import { getSessionContext } from '$lib/stores/session.svelte';
  import { getLocaleContext } from '$lib/stores/locale.svelte';
  import { getDivinationCopy } from '$lib/i18n/divination-ui';
  import {
    QUAN_AM_TOPICS,
    canDrawQuanAmTopicToday,
    drawQuanAmStickId,
    evaluateKeoRounds,
    findAspectForTopic,
    formatVietnamDateKey,
    getQuanAmStick,
    getQuanAmStickEn,
    loadQuanAmSticksEn,
    tossKeoCoins,
    type DivinationHistoryEntry,
    type KeoKind,
    type KeoToss,
    type QuanAmStick,
  } from '$lib/domain/practice/divination';
  import {
    clearDivinationHistory,
    loadDivinationHistory,
    saveDivinationHistoryEntry,
  } from '$lib/browser/divination-storage';

  type Stage = 'draw' | 'keo' | 'result';

  const session = getSessionContext();
  const locale = getLocaleContext();
  const copy = $derived(getDivinationCopy(locale.current === 'en'));
  const principalId = $derived(session.value.authenticated ? session.value.user?.id ?? null : null);
  const actionAudioPrincipal = $derived(JSON.stringify([principalId, session.value.user?.role ?? 'guest']));

  let stage = $state<Stage>('draw');
  let selectedTopicId = $state('');
  let customTopicNote = $state<string>('');
  let prayerOpen = $state(false);
  let guideOpen = $state<boolean>(false);

  let bambooShaking = $state<boolean>(false);
  let stickLanded = $state(false);
  let drawnStickId = $state<number | null>(null);
  let currentStick = $state<QuanAmStick | null>(null);
  let enSticks = $state<ReadonlyMap<number, QuanAmStick> | null>(null);

  $effect(() => {
    if (locale.current === 'en' && !enSticks) {
      void loadQuanAmSticksEn().then((map) => {
        if (!disposed) enSticks = map;
      });
    }
  });

  const displayStick = $derived(
    currentStick
      ? locale.current === 'en'
        ? (enSticks?.get(currentStick.id) ?? getQuanAmStickEn(currentStick.id) ?? currentStick)
        : currentStick
      : null,
  );

  let pendingToss = $state<KeoToss | null>(null);
  const coinTossing = $derived(pendingToss !== null);
  let keoTosses = $state<KeoToss[]>([]);
  let lastCoins = $state<CoinFaces>(['sap', 'ngua']);
  let coinAction = $state<HTMLButtonElement>();

  let history = $state<DivinationHistoryEntry[]>([]);
  let historyPending = $state(true);
  let disposed = false;
  let actionAudio: ReturnType<typeof createDivinationAudio> | undefined;
  $effect(() => { actionAudioPrincipal; actionAudio?.stop(); });
  let toastMessage = $state<string>('');
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  let transitionTimer: ReturnType<typeof setTimeout> | undefined;
  let savedCurrentDraw = $state(false);
  let referenceOnly = $state(false);
  let todayKey = $state(formatVietnamDateKey());
  let drawDateKey = '';
  let dayTimer: ReturnType<typeof setTimeout> | undefined;

  const selectedTopic = $derived(QUAN_AM_TOPICS.find((topic) => topic.id === selectedTopicId));
  const effectiveTopicLabel = $derived.by(() => {
    if (selectedTopicId === 'other') {
      return customTopicNote.trim() || copy.privateWish;
    }
    return selectedTopic ? (copy.quanAm.topics[selectedTopic.id] ?? selectedTopic.label) : '';
  });

  const dailyTopicGuard = $derived(canDrawQuanAmTopicToday(history, selectedTopicId, todayKey));
  const keoEval = $derived(evaluateKeoRounds(keoTosses));
  const matchedAspect = $derived(
    displayStick && selectedTopicId !== 'other' ? findAspectForTopic(displayStick, selectedTopicId) : null,
  );

  function showToast(msg: string): void {
    toastMessage = msg;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastMessage = '';
      toastTimer = undefined;
    }, 3200);
  }

  function clearTimers(): void {
    if (transitionTimer !== undefined) clearTimeout(transitionTimer);
    transitionTimer = undefined;
  }

  function keoLabel(kind: KeoKind): string {
    return copy.quanAm.keoLabel(kind);
  }

  function keoShort(kind: KeoKind): string {
    return copy.quanAm.keoShort(kind);
  }

  function handleBackStep(): void {
    actionAudio?.stop();
    if (stage === 'result' || stage === 'keo') {
      resetToDraw();
    } else if (page.state.homeDivination) {
      window.history.back();
    } else {
      void goto('/tu-tap');
    }
  }

  function refreshDay(): void {
    if (dayTimer) clearTimeout(dayTimer);
    const now = new Date();
    todayKey = formatVietnamDateKey(now);
    const tomorrow = Date.parse(todayKey + 'T00:00:00+07:00') + 86_400_000;
    dayTimer = setTimeout(refreshDay, Math.max(1, tomorrow - now.getTime()));
  }

  async function loadHistory(): Promise<void> {
    const entries = await loadDivinationHistory(principalId, 'quan-am');
    if (disposed) return;
    history = entries;
    historyPending = false;
  }

  onMount(() => {
    actionAudio = createDivinationAudio();
    refreshDay();
    window.addEventListener('focus', refreshDay);
    void loadHistory();
    document.dispatchEvent(
      new CustomEvent('qts:subpage-header', {
        detail: { active: true, onBack: handleBackStep, backLabel: page.state.homeDivination ? copy.backToHome : copy.backToPractice },
      }),
    );
  });

  onDestroy(() => {
    disposed = true;
    actionAudio?.dispose();
    clearTimers();
    if (dayTimer) clearTimeout(dayTimer);
    if (toastTimer) clearTimeout(toastTimer);
    if (typeof window !== 'undefined') {
      window.removeEventListener('focus', refreshDay);
      document.dispatchEvent(new CustomEvent('qts:subpage-header', { detail: { active: false } }));
    }
  });

  function startBambooShake(): void {
    refreshDay();
    if (stage !== 'draw' || bambooShaking || stickLanded || historyPending || !dailyTopicGuard.allowed) return;
    clearTimers();
    drawDateKey = todayKey;
    referenceOnly = false;
    savedCurrentDraw = false;
    keoTosses = [];
    const chosenId = drawQuanAmStickId();
    drawnStickId = chosenId;
    currentStick = getQuanAmStick(chosenId);
    bambooShaking = true;
    actionAudio?.play('shake', STICK_MOTION_MS);
  }

  async function enterKeo(): Promise<void> {
    transitionTimer = undefined;
    stage = 'keo';
    await tick();
    if (!disposed && stage === 'keo') coinAction?.focus({ preventScroll: true });
  }

  function finishBambooShake(reducedMotion: boolean): void {
    if (stage !== 'draw' || !bambooShaking) return;
    if (!reducedMotion) actionAudio?.stop();
    bambooShaking = false;
    stickLanded = true;
    transitionTimer = setTimeout(enterKeo, reducedMotion ? 240 : 570);
  }

  function handleKeoToss(): void {
    if (stage !== 'keo' || coinTossing || keoTosses.length >= 3) return;
    const nextRound = (keoTosses.length + 1) as 1 | 2 | 3;
    pendingToss = tossKeoCoins(nextRound);
    actionAudio?.play('coins', COIN_MOTION_MS);
  }

  function finishKeoToss(reducedMotion: boolean): void {
    if (stage !== 'keo' || !pendingToss) return;
    if (!reducedMotion) actionAudio?.stop();
    const toss = pendingToss;
    pendingToss = null;
    lastCoins = [toss.coin1, toss.coin2];
    keoTosses = [...keoTosses, toss];
    if (keoEval.approved) {
      transitionTimer = setTimeout(() => {
        transitionTimer = undefined;
        approveAndShowResult(false);
      }, reducedMotion ? 120 : 700);
    }
  }

  function approveAndShowResult(asReference: boolean): void {
    if (!currentStick || stage !== 'keo' || !(asReference ? keoEval.needsRedraw : keoEval.approved)) return;
    referenceOnly = asReference;
    stage = 'result';
    if (!referenceOnly) void persistDraw(displayStick ?? currentStick, false);
  }

  async function persistDraw(stick: QuanAmStick, manualToast: boolean): Promise<void> {
    if (referenceOnly || historyPending) return;
    if (savedCurrentDraw) {
      if (manualToast) showToast(copy.savedHistoryToast);
      return;
    }
    if (!keoEval.approved) return;
    const entry: DivinationHistoryEntry = {
      id: `qa-${Date.now()}-${stick.id}`,
      kind: 'quan-am',
      dateKey: drawDateKey,
      createdAt: new Date().toISOString(),
      resultNumber: stick.id,
      title: copy.quanAm.historyTitle(stick.id, stick.title),
      topicId: selectedTopicId,
      topicLabel: effectiveTopicLabel || copy.noTopic,
      summary: `${stick.level} · ${stick.comment || stick.omen || stick.story}`,
    };
    historyPending = true;
    const res = await saveDivinationHistoryEntry(principalId, entry);
    if (disposed) return;
    historyPending = false;
    if (res.ok) {
      history = res.entries;
      if (stage === 'result' && currentStick?.id === stick.id) savedCurrentDraw = true;
      if (manualToast) showToast(copy.savedHistoryToast);
    } else {
      showToast(copy.storageErrorToast);
    }
  }

  function resetToDraw(): void {
    actionAudio?.stop();
    clearTimers();
    bambooShaking = false;
    stickLanded = false;
    pendingToss = null;
    lastCoins = ['sap', 'ngua'];
    drawnStickId = null;
    currentStick = null;
    keoTosses = [];
    savedCurrentDraw = false;
    referenceOnly = false;
    drawDateKey = '';
    stage = 'draw';
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function openHistoryEntry(entry: DivinationHistoryEntry): void {
    const stick = getQuanAmStick(entry.resultNumber);
    if (!stick || historyPending) return;
    resetToDraw();
    currentStick = stick;
    drawnStickId = stick.id;
    selectedTopicId = entry.topicId ?? '';
    customTopicNote = entry.topicId === 'other' ? entry.topicLabel : '';
    savedCurrentDraw = true;
    stage = 'result';
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleClearHistory(): Promise<void> {
    if (historyPending) return;
    historyPending = true;
    const res = await clearDivinationHistory(principalId, 'quan-am');
    if (disposed) return;
    historyPending = false;
    if (res.ok) history = res.entries;
    showToast(res.ok ? copy.clearedHistoryToast : copy.storageErrorToast);
  }

  function levelBadgeTone(level: string, levelRaw = ''): 'upper' | 'mid' | 'low' {
    const source = levelRaw || level;
    if (/Thượng|Supreme/i.test(source)) return 'upper';
    if (/Trung|Moderate/i.test(source)) return 'mid';
    return 'low';
  }
</script>

<div class="div-page" data-practice-route-back>
  <div class="div-subbar">
    <div class="div-subbar-title-wrap">
      <span class="div-subbar-eyebrow">{copy.groupTitle}</span>
      <h1 class="div-subbar-title">{copy.hubQuanAmTitle}</h1>
    </div>
    <button type="button" class="div-guide-btn" onclick={() => (guideOpen = true)}>
      <span aria-hidden="true">?</span> {copy.guideBtn}
    </button>
  </div>

  {#if stage === 'draw'}
    <div class="div-card div-card--padded qa-stage">
      <details class="qa-prayer-box" bind:open={prayerOpen}>
        <summary class="qa-prayer-summary">
          <span>{copy.quanAm.prayerSummary}</span>
          <span class="qa-prayer-toggle">{prayerOpen ? copy.quanAm.collapse : copy.quanAm.expand}</span>
        </summary>
        <div class="qa-prayer-content">
          <p class="qa-chant">
            <ItalicParensText text={copy.quanAm.prayerChant} />
          </p>
          <p class="qa-rule-callout">
            <ItalicParensText text={copy.quanAm.dailyVowNote} />
          </p>
        </div>
      </details>

      <div class="qa-topic-field">
        <label for="qaTopicSelect" class="qa-field-label">{copy.quanAm.topicLabel}</label>
        <select id="qaTopicSelect" class="qa-select" disabled={bambooShaking || stickLanded} bind:value={selectedTopicId}>
          <option value="">{copy.noTopicChoice}</option>
          {#each QUAN_AM_TOPICS as topic (topic.id)}
            <option value={topic.id}>{copy.quanAm.topics[topic.id] ?? topic.label}</option>
          {/each}
        </select>

        {#if selectedTopicId === 'other'}
          <label for="qaCustomNote" class="qa-field-label qa-field-label--sub">
            {copy.quanAm.customNoteLabel} <span class="qa-opt">{copy.quanAm.optionalTag}</span>
          </label>
          <textarea
            id="qaCustomNote"
            class="qa-textarea"
            rows="2"
            bind:value={customTopicNote}
            disabled={bambooShaking || stickLanded}
            placeholder={copy.quanAm.customNotePlaceholder}
          ></textarea>
        {/if}
      </div>

      {#if !dailyTopicGuard.allowed && dailyTopicGuard.existingEntry}
        <div class="div-warning-box qa-daily-guard" role="status">
          <p class="qa-daily-guard-text">
            {copy.quanAm.dailyGuardBeforeTopic}<strong>“{effectiveTopicLabel}”</strong>
            (<em>{copy.quanAm.dailyGuardMid(dailyTopicGuard.existingEntry.resultNumber).trim()}</em>){copy.quanAm.dailyGuardAfter}
          </p>
          <button
            type="button"
            class="div-btn div-btn--soft qa-guard-view-btn"
            onclick={() => dailyTopicGuard.existingEntry && openHistoryEntry(dailyTopicGuard.existingEntry)}
          >
            {copy.quanAm.dailyGuardViewBtn}
          </button>
        </div>
      {/if}

      <!-- Sân khấu Ống tre xăm động -->
      <div class="qa-altar">
        <div class="qa-bamboo-stage">
          <QuanAmArtwork
            scene={{ kind: 'tube', number: drawnStickId, shaking: bambooShaking, landed: stickLanded }}
            onMotionEnd={finishBambooShake}
          />

          <p class="qa-stage-caption" aria-live="polite">
            {#if bambooShaking}
              {copy.quanAm.shakingCaption}
            {:else if stickLanded && drawnStickId !== null}
              {copy.oracleStickLanded(drawnStickId)}
            {:else}
              {copy.quanAm.idleCaptionBefore}<em>{copy.quanAm.idleCaptionCount}</em>{copy.quanAm.idleCaptionAfter}
            {/if}
          </p>
        </div>

        <button
          type="button"
          class="div-btn div-btn--primary div-btn--full"
          disabled={bambooShaking || stickLanded || historyPending || !dailyTopicGuard.allowed}
          onclick={startBambooShake}
        >
          {bambooShaking
            ? copy.quanAm.shakingBtn
            : dailyTopicGuard.allowed
              ? copy.quanAm.shakeBtn
              : copy.quanAm.alreadyDrawnBtn}
        </button>
      </div>
    </div>
  {:else if stage === 'keo'}
    <div class="div-card div-card--padded qa-stage">
      <div class="qa-keo-header">
        <span class="qa-keo-badge">{copy.quanAm.keoBadge}</span>
        <h2 class="qa-keo-title">{copy.quanAm.stickTitle(drawnStickId ?? 0)}</h2>
        <p class="qa-keo-sub">
          <ItalicParensText text={copy.quanAm.keoSub} />
        </p>
      </div>

      <!-- 3 ô tiến trình -->
      <div class="qa-round-pills" aria-label={copy.quanAm.keoRoundsAria}>
        {#each [1, 2, 3] as idx (idx)}
          {@const toss = keoTosses[idx - 1]}
          <div
            class="qa-round-pill"
            class:qa-round-pill--thanh={toss?.kind === 'thanh'}
            class:qa-round-pill--other={toss && toss.kind !== 'thanh'}
          >
            <span class="qa-round-label">{copy.quanAm.roundLabel(idx)}</span>
            <strong class="qa-round-val">
              {toss ? keoShort(toss.kind) : '—'}
            </strong>
          </div>
        {/each}
      </div>

      <!-- 2 đồng tiền cổ -->
      <div class="qa-coin-mat">
        <QuanAmArtwork
          scene={{
            kind: 'coins',
            faces: lastCoins,
            landing: pendingToss ? [pendingToss.coin1, pendingToss.coin2] : undefined,
          }}
          onMotionEnd={finishKeoToss}
        />
        <div class="qa-coin-labels" class:qa-coin-labels--moving={coinTossing}>
          {#each lastCoins as face, index (index)}
            <span>{face === 'ngua' ? copy.coinFaceUp : copy.coinFaceDown}</span>
          {/each}
        </div>

        <p class="qa-keo-status" aria-live="polite">
          {#if coinTossing}
            {copy.quanAm.tossingCoins}
          {:else if keoEval.needsRedraw}
            {copy.quanAm.keoNeedsRedrawPrefix}<strong>{copy.quanAm.keoNeedsRedrawWord}</strong>{copy.quanAm.keoNeedsRedrawMid}<strong>{copy.quanAm.keoNeedsRedrawAction}</strong>{copy.quanAm.keoNeedsRedrawSuffix}
          {:else if keoEval.approved}
            {copy.quanAm.keoApprovedPrefix}<strong>{copy.quanAm.keoApprovedWord}</strong>{copy.quanAm.keoApprovedSuffix}
          {:else if keoTosses.length > 0}
            {copy.quanAm.keoRoundResult(keoTosses.length)} <strong>{keoLabel(keoTosses[keoTosses.length - 1].kind)}</strong>
          {:else}
            {copy.quanAm.keoPromptFirst}
          {/if}
        </p>
      </div>

      <div class="qa-keo-actions">
        {#if keoEval.needsRedraw}
          <button type="button" class="div-btn div-btn--primary div-btn--full" onclick={resetToDraw}>
            {copy.quanAm.redrawBtn}
          </button>
          <button type="button" class="qa-ref-link" onclick={() => approveAndShowResult(true)}>
            {copy.quanAm.referenceStickBtn(drawnStickId ?? 0)}
          </button>
        {:else}
          <button
            type="button"
            class="div-btn div-btn--primary div-btn--full"
            disabled={coinTossing || keoEval.approved}
            bind:this={coinAction}
            onclick={handleKeoToss}
          >
            {coinTossing
              ? copy.quanAm.tossingBtn
              : copy.quanAm.tossBtn(keoTosses.length + 1)}
          </button>
        {/if}
      </div>
    </div>
  {:else if displayStick}
    {@const tone = levelBadgeTone(displayStick.level, displayStick.levelRaw)}
    <article class="div-card qa-result-card">
      <!-- Đầu phiếu quẻ -->
      <header class="qa-res-hero">
        <span class="qa-level-badge qa-level-badge--{tone}">{displayStick.level}</span>
        <h2 class="qa-res-title">{copy.quanAm.resultTitle(displayStick.id, displayStick.title)}</h2>
        {#if locale.current === 'en' && !enSticks && copy.vietnameseContentNotice}
          <p class="qa-res-topic-meta">{copy.vietnameseContentNotice}</p>
        {/if}
        {#if referenceOnly}
          <p class="qa-res-topic-meta">{copy.referenceOnly}</p>
        {/if}
        {#if effectiveTopicLabel}
          <p class="qa-res-topic-meta">{copy.quanAm.topicMetaLabel} <strong>{effectiveTopicLabel}</strong></p>
        {/if}

        <div class="qa-poem-block">
          {#if !displayStick.poem.length}<p class="qa-phonetic-line">{copy.phoneticOnly}</p>{/if}
          {#each (displayStick.poem.length ? displayStick.poem : displayStick.poemPhonetic) as line, i (i)}
            <p class="qa-poem-line">{line}</p>
          {/each}
        </div>

        {#if displayStick.poem.length}
          <details class="qa-phonetic-details">
            <summary>{copy.quanAm.phoneticSummary}</summary>
            <div class="qa-phonetic-lines">
              {#each displayStick.poemPhonetic as line, i (i)}
                <p class="qa-phonetic-line">{line}</p>
              {/each}
            </div>
          </details>
        {/if}
      </header>

      <!-- Luận giải riêng cho việc đã chọn -->
      {#if matchedAspect}
        <div class="qa-matched-topic">
          <h3 class="div-section-accent-heading">{copy.quanAm.matchedTopicHeading(effectiveTopicLabel)}</h3>
          <p class="qa-matched-value">
            <strong>{matchedAspect.label}:</strong> {matchedAspect.value}
          </p>
        </div>
      {/if}

      <div class="qa-res-sections">
        <section class="qa-res-sec">
          <h3 class="div-section-accent-heading">{copy.quanAm.analysisHeading}</h3>
          {#if displayStick.comment}
            <p class="qa-prose qa-prose--highlight">
              <strong>{copy.quanAm.ancientCommentLabel}</strong> {displayStick.comment}
            </p>
          {/if}
          {#each displayStick.analysis.split('\n\n') as paragraph, index (index)}
            <p class="qa-prose">{paragraph}</p>
          {/each}
        </section>

        <section class="qa-res-sec qa-res-sec--divider">
          <details class="qa-story-details">
            <summary>{copy.quanAm.storySummary(displayStick.story)}</summary>
            <div class="qa-story-body">
              <p class="qa-prose"><strong>{copy.quanAm.storyLabel}</strong> {displayStick.story}</p>
              {#if displayStick.omen}
                <p class="qa-prose"><strong>{copy.quanAm.omenLabel}</strong> {displayStick.omen}</p>
              {/if}
            </div>
          </details>
        </section>

        <section class="qa-res-sec qa-res-sec--divider">
          <h3 class="div-section-accent-heading">{copy.quanAm.aspectsHeading}</h3>
          <div class="qa-aspects-table">
            {#each displayStick.aspects as aspect, idx (idx)}
              {@const isMatch = matchedAspect?.label === aspect.label}
              <div class="qa-aspect-row" class:qa-aspect-row--matched={isMatch}>
                <span class="qa-aspect-key">{isMatch ? `★ ${aspect.label}` : aspect.label}</span>
                <span class="qa-aspect-val">{aspect.value}</span>
              </div>
            {/each}
          </div>
        </section>

        <section class="qa-res-sec qa-res-sec--divider">
          <h3 class="div-section-accent-heading">{copy.quanAm.cultivationHeading}</h3>
          {#each displayStick.cultivationAdvice.split('\n\n') as paragraph, index (index)}
            <p class="qa-prose">{paragraph}</p>
          {/each}
        </section>
      </div>

      <footer class="qa-res-footer">
        {#if !referenceOnly}
          <button
            type="button"
            class="div-btn div-btn--soft"
            disabled={historyPending}
            onclick={() => displayStick && persistDraw(displayStick, true)}
          >
            {copy.saveHistoryBtn}
          </button>
        {/if}
        <button type="button" class="div-btn div-btn--primary" onclick={resetToDraw}>
          {copy.quanAm.drawAnotherBtn}
        </button>
      </footer>
    </article>
  {/if}

  {#if toastMessage}
    <div class="div-toast" role="status">{toastMessage}</div>
  {/if}

  <DivinationHistoryPanel
    title={copy.quanAm.historyPanelTitle}
    entries={history}
    onSelectEntry={openHistoryEntry}
    onClear={handleClearHistory}
  />

  <DivinationGuideDialog open={guideOpen} kind="quan-am" onClose={() => (guideOpen = false)} />
</div>

<style>
  .qa-stage {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .qa-prayer-box {
    border-radius: var(--radius-control);
    border: 1px solid color-mix(in srgb, var(--gold) 42%, var(--border2));
    background: var(--gold-light);
    overflow: hidden;
  }

  .qa-prayer-summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 44px;
    padding: 8px 14px;
    cursor: pointer;
    list-style: none;
    font-size: 13.5px;
    font-weight: 700;
    color: var(--brown-dark);
  }
  .qa-prayer-summary::-webkit-details-marker {
    display: none;
  }
  .qa-prayer-toggle {
    font-size: 12px;
    font-weight: 600;
    color: var(--brown);
  }
  .qa-prayer-content {
    padding: 0 14px 12px;
    border-top: 1px solid color-mix(in srgb, var(--gold) 25%, var(--border2));
  }
  .qa-chant {
    margin: 10px 0 8px;
    font-family: var(--font-reader);
    font-size: 14.5px;
    line-height: 1.65;
    text-align: center;
    color: var(--brown-dark);
    font-weight: 600;
  }
  .qa-rule-callout {
    margin: 0;
    padding: 8px 10px;
    border-radius: var(--radius-sm);
    background: color-mix(in srgb, var(--card) 75%, transparent);
    border: 1px solid color-mix(in srgb, var(--gold) 35%, var(--border2));
    font-size: 12.5px;
    line-height: 1.55;
    color: var(--text2);
    text-align: justify;
  }

  .qa-topic-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .qa-field-label {
    font-size: 13px;
    font-weight: 700;
    color: var(--text);
  }
  .qa-field-label--sub {
    margin-top: 6px;
  }
  .qa-opt {
    font-weight: 400;
    color: var(--muted);
  }
  .qa-select,
  .qa-textarea {
    width: 100%;
    min-height: 44px;
    padding: 10px 12px;
    border-radius: var(--radius-control);
    border: 1px solid var(--border);
    background: var(--bg2);
    color: var(--text);
    font-family: var(--font-app);
    font-size: var(--font-size-input);
    box-sizing: border-box;
  }
  .qa-textarea {
    resize: vertical;
    line-height: 1.5;
  }

  .qa-daily-guard {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .qa-daily-guard-text {
    margin: 0;
  }
  .qa-guard-view-btn {
    align-self: flex-start;
    font-size: 13px;
    min-height: 44px;
  }

  .qa-altar {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding: 16px 14px;
    border-radius: var(--radius-card);
    border: 1px solid var(--border2);
    background: radial-gradient(circle at 50% 25%, var(--gold-light), var(--bg2));
  }
  .qa-bamboo-stage {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  .qa-stage-caption {
    margin: 0;
    font-size: 13px;
    line-height: 1.55;
    color: var(--text2);
    text-align: center;
  }

  .qa-keo-header {
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .qa-keo-badge {
    padding: 4px 12px;
    border-radius: 999px;
    background: var(--gold-light);
    border: 1px solid color-mix(in srgb, var(--gold) 50%, var(--border));
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.06em;
    color: var(--brown-dark);
  }
  .qa-keo-title {
    margin: 2px 0 0;
    font-size: 18px;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--text);
  }
  .qa-keo-sub {
    margin: 0;
    font-size: 13px;
    line-height: 1.55;
    color: var(--text2);
    text-align: center;
    max-width: 34rem;
  }

  .qa-round-pills {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .qa-round-pill {
    padding: 8px 6px;
    border-radius: var(--radius-control);
    border: 1px solid var(--border2);
    background: var(--bg2);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    text-align: center;
  }
  .qa-round-pill--thanh {
    background: color-mix(in srgb, var(--green-ok) 14%, var(--card));
    border-color: color-mix(in srgb, var(--green-ok) 55%, var(--border));
  }
  .qa-round-pill--other {
    background: var(--gold-light);
    border-color: color-mix(in srgb, var(--gold) 45%, var(--border));
  }
  .qa-round-label {
    font-size: 11px;
    color: var(--muted);
  }
  .qa-round-val {
    font-size: 12.5px;
    color: var(--text);
  }

  .qa-coin-mat {
    padding: 18px 14px;
    border-radius: var(--radius-card);
    border: 1px solid var(--border2);
    background: var(--bg2);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
  }
  .qa-coin-labels {
    box-sizing: border-box;
    width: min(100%, 440px);
    padding-inline: 9%;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    text-align: center;
    font-size: var(--font-size-label);
    color: var(--muted);
    font-weight: 600;
  }

  .qa-coin-labels--moving {
    visibility: hidden;
  }

  .qa-keo-status {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.55;
    text-align: center;
    color: var(--text);
  }
  .qa-keo-actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .qa-ref-link {
    min-height: 44px;
    padding: 8px 12px;
    border: none;
    background: transparent;
    color: var(--brown);
    font-family: var(--font-app);
    font-size: 13px;
    font-weight: 600;
    text-decoration: underline;
    cursor: pointer;
    text-align: center;
  }

  /* Result Card */
  .qa-res-hero {
    padding: 20px 18px 18px;
    border-bottom: 1px solid var(--border2);
    background: linear-gradient(180deg, var(--gold-light), var(--card));
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 10px;
  }
  .qa-level-badge {
    display: inline-flex;
    align-items: center;
    padding: 4px 14px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .qa-level-badge--upper {
    background: color-mix(in srgb, var(--green-ok) 18%, var(--card));
    color: var(--green-ok);
    border: 1px solid color-mix(in srgb, var(--green-ok) 45%, var(--border));
  }
  .qa-level-badge--mid {
    background: var(--gold-light);
    color: var(--brown-dark);
    border: 1px solid color-mix(in srgb, var(--gold) 55%, var(--border));
  }
  .qa-level-badge--low {
    background: color-mix(in srgb, var(--danger-text) 14%, var(--card));
    color: var(--danger-text);
    border: 1px solid color-mix(in srgb, var(--danger-text) 45%, var(--border));
  }
  .qa-res-title {
    margin: 0;
    font-size: clamp(17px, 4.6vw, 21px);
    font-weight: 800;
    text-transform: uppercase;
    color: var(--text);
    text-wrap: balance;
    line-height: 1.3;
  }
  .qa-res-title,
  .qa-aspect-val {
    font-family: var(--font-reader);
  }
  .qa-res-topic-meta {
    margin: 0;
    font-size: 12.5px;
    color: var(--muted);
  }
  .qa-poem-block {
    width: 100%;
    max-width: 28rem;
    margin-top: 4px;
    padding: 12px 6px;
    border-top: 1px solid color-mix(in srgb, var(--gold) 55%, var(--border));
    border-bottom: 1px solid color-mix(in srgb, var(--gold) 55%, var(--border));
  }
  .qa-poem-line {
    margin: 0;
    font-family: var(--font-reader);
    font-size: 16px;
    line-height: 1.7;
    color: var(--text);
    text-align: center;
    font-weight: 600;
  }
  .qa-phonetic-details {
    font-size: 12.5px;
    color: var(--muted);
  }
  .qa-phonetic-details summary {
    cursor: pointer;
    min-height: 36px;
    display: inline-flex;
    align-items: center;
    font-weight: 600;
  }
  .qa-phonetic-lines {
    margin-top: 6px;
  }
  .qa-phonetic-line {
    margin: 0;
    font-family: var(--font-reader);
    font-size: 13.5px;
    line-height: 1.6;
    font-style: italic;
    text-align: center;
    color: var(--text2);
  }

  .qa-matched-topic {
    padding: 14px 18px;
    border-bottom: 1px solid var(--border2);
    border-left: 4px solid var(--gold);
    background: color-mix(in srgb, var(--gold-light) 78%, var(--card));
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .qa-matched-value {
    margin: 0;
    font-family: var(--font-reader);
    font-size: 15px;
    line-height: 1.65;
    color: var(--text);
    text-align: justify;
  }

  .qa-res-sections {
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .qa-res-sec {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .qa-res-sec--divider {
    padding-top: 14px;
    border-top: 1px solid var(--border2);
  }
  .qa-prose {
    margin: 0;
    font-family: var(--font-reader);
    font-size: 15px;
    line-height: 1.72;
    color: var(--text);
    text-align: justify;
  }
  .qa-prose--highlight {
    color: var(--brown-dark);
  }
  .qa-story-details summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    font-size: 13.5px;
    font-weight: 700;
    color: var(--brown-dark);
    cursor: pointer;
  }
  .qa-story-body {
    margin-top: 6px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .qa-aspects-table {
    display: flex;
    flex-direction: column;
    border: 1px solid var(--border2);
    border-radius: var(--radius-control);
    overflow: hidden;
  }
  .qa-aspect-row {
    display: grid;
    grid-template-columns: minmax(108px, 34%) 1fr;
    gap: 10px;
    padding: 9px 12px;
    border-bottom: 1px solid var(--border2);
    font-size: 13.5px;
    line-height: 1.5;
    background: var(--card);
  }
  .qa-aspect-row:last-child {
    border-bottom: none;
  }
  .qa-aspect-row--matched {
    background: var(--gold-light);
    font-weight: 600;
  }
  .qa-aspect-key {
    font-weight: 700;
    color: var(--brown-dark);
  }
  .qa-aspect-val {
    color: var(--text);
  }

  .qa-res-footer {
    padding: 14px 18px 18px;
    border-top: 1px solid var(--border2);
    background: var(--bg2);
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  :global([data-theme='dark']) .qa-prayer-summary,
  :global([data-theme='dark']) .qa-chant,
  :global([data-theme='dark']) .qa-prose--highlight,
  :global([data-theme='dark']) .qa-story-details summary,
  :global([data-theme='dark']) .qa-aspect-key,
  :global([data-theme='dark']) .qa-keo-badge,
  :global([data-theme='dark']) .qa-level-badge--mid {
    color: var(--gold2);
  }

</style>
