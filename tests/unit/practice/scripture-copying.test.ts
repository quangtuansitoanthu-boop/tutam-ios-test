import { describe, expect, it, vi } from 'vitest';
import { compareCopy, isBlockedCopyInput, normalizeCopyText } from '../../../src/lib/domain/practice/scripture-copying';
import { copyDraftKey, createCopyWorkspace, type CopyDraft } from '../../../src/lib/browser/scripture-copying-workspace';

describe('scripture copying comparison and input', () => {
  it('accepts Vietnamese NFC/NFD and presentation whitespace while keeping Vietnamese accents', () => {
    expect(normalizeCopyText('Nam\u00a0mô\r\nPhật')).toBe('nam mô phật');
    expect(compareCopy('Địa Tạng.', 'Địa Tạng.'.normalize('NFD'), true).complete).toBe(true);
    expect(compareCopy('Địa Tạng.', 'Dia Tang.', true).complete).toBe(false);
    expect(compareCopy('Phật.', 'Phật', true).complete).toBe(true);
  });
  it('locates missing, extra and wrong words without flagging an unwritten tail while typing', () => {
    expect(compareCopy('Nam mô A Di Đà Phật', 'Nam mô', false).issues).toEqual([]);
    expect(compareCopy('Nam mô A Di Đà Phật', 'Nam mô', true).issues[0]).toMatchObject({ kind: 'missing', start: 6 });
    expect(compareCopy('Nam mô Địa Tạng', 'Nam Địa Tạng', true).issues[0]).toMatchObject({ kind: 'missing', expected: 'mô', start: 4 });
    expect(compareCopy('Nam mô Phật', 'Nam mô mô Phật', true).issues.some(i => i.kind === 'extra')).toBe(true);
    expect(compareCopy('Nam mô Phật', 'Nam mo Phật', true).issues[0]).toMatchObject({ kind: 'wrong', expected: 'mô', actual: 'mo', start: 4, end: 6 });
  });
  it('blocks paste/drop without blocking IME composition or undo', () => {
    for (const type of ['insertFromPaste', 'insertFromDrop', 'insertFromPasteAsQuotation']) expect(isBlockedCopyInput(type)).toBe(true);
    for (const type of ['insertText', 'insertCompositionText', 'historyUndo', 'deleteContentBackward']) expect(isBlockedCopyInput(type)).toBe(false);
  });
});

function harness() {
  const records = new Map<string, any>();
  const storage = { read: vi.fn(async (key: string) => records.get(key) ?? null), write: vi.fn(async (key: string, value: any, _expected?: CopyDraft | null) => { records.set(key, structuredClone(value)); }) };
  const transport = vi.fn(async () => ({ revision: 1, savedAt: '2026-10-23T06:00:00Z' }));
  const workspace = createCopyWorkspace(storage, transport);
  return { workspace, storage, transport, records };
}

function deferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}

describe('coalesced local edits and immutable persistence barriers', () => {
  it('keeps one started write and one latest snapshot for 100 rapid edits, settling every caller after commit', async () => {
    const h = harness(), started = deferred(), release = deferred();
    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 1);
    const write = h.storage.write.getMockImplementation()!;
    h.storage.write.mockImplementation(async (key, value, expected) => {
      if (h.storage.write.mock.calls.length === 1) { started.resolve(); await release.promise; }
      await write(key, value, expected);
    });
    const first = h.workspace.edit(0, 'N');
    await started.promise;
    let settled = 0;
    const edits = Array.from({ length: 100 }, (_, i) => h.workspace.edit(0, `Nam mô ${i}`).then(() => { settled++; }));
    expect(h.storage.write).toHaveBeenCalledTimes(1);
    expect(settled).toBe(0);
    release.resolve();
    await Promise.all([first, ...edits]);
    expect(settled).toBe(100);
    const calls = h.storage.write.mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0][1].texts).toEqual(['N']);
    expect(calls[1][1].texts).toEqual(['Nam mô 99']);
    expect(calls[0][2]).toBeNull();
    expect(calls[1][2]).toEqual(calls[0][1]);
    expect(h.records.get(calls[1][0]).texts).toEqual(['Nam mô 99']);
    expect(h.transport).not.toHaveBeenCalled();
  });

  it('seals the pending group at selectBlock and never places later typing in its earlier snapshot', async () => {
    const h = harness(), started = deferred(), release = deferred();
    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 2);
    const write = h.storage.write.getMockImplementation()!;
    h.storage.write.mockImplementation(async (key, value, expected) => {
      if (h.storage.write.mock.calls.length === 1) { started.resolve(); await release.promise; }
      await write(key, value, expected);
    });
    const first = h.workspace.edit(0, 'N'); await started.promise;
    const before = [h.workspace.edit(0, 'Nam'), h.workspace.edit(0, 'Nam mô')];
    const selection = h.workspace.selectBlock(1);
    const after = [h.workspace.edit(1, 'P'), h.workspace.edit(1, 'Phật')];
    expect(h.workspace.snapshot()).toMatchObject({ block: 1, texts: ['Nam mô', 'Phật'] });
    release.resolve(); await Promise.all([first, ...before, selection, ...after]);
    const calls = h.storage.write.mock.calls;
    expect(calls.map(call => [call[1].block, call[1].texts])).toEqual([
      [0, ['N', '']], [0, ['Nam mô', '']], [1, ['Nam mô', '']], [1, ['Nam mô', 'Phật']],
    ]);
    for (let i = 1; i < calls.length; i++) expect(calls[i][2]).toEqual(calls[i - 1][1]);
  });

  it('seals flushLocal before subsequent edits and resolves it before a later delayed group', async () => {
    const h = harness(), started = deferred(), release = deferred(), laterStarted = deferred(), releaseLater = deferred();
    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 1);
    const write = h.storage.write.getMockImplementation()!;
    h.storage.write.mockImplementation(async (key, value, expected) => {
      if (value.texts[0] === 'N') { started.resolve(); await release.promise; }
      if (value.texts[0] === 'Nam mô Phật') { laterStarted.resolve(); await releaseLater.promise; }
      await write(key, value, expected);
    });
    const first = h.workspace.edit(0, 'N'); await started.promise;
    const before = h.workspace.edit(0, 'Nam mô');
    const flushed = h.workspace.flushLocal();
    let laterSettled = false;
    const later = h.workspace.edit(0, 'Nam mô Phật').then(() => { laterSettled = true; });
    release.resolve(); await flushed; await laterStarted.promise;
    expect(laterSettled).toBe(false);
    expect(h.records.get(copyDraftKey('guest', 'dia-tang', 1, 'v1')).texts).toEqual(['Nam mô']);
    releaseLater.resolve(); await Promise.all([first, before, later]);
    expect(h.storage.write.mock.calls.map(call => call[1].texts[0])).toEqual(['N', 'Nam mô', 'Nam mô Phật']);
  });

  it('finishes old-principal pending edits before opening another principal and resets its CAS receipt', async () => {
    const h = harness(), started = deferred(), release = deferred();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    const write = h.storage.write.getMockImplementation()!;
    h.storage.write.mockImplementation(async (key, value, expected) => {
      if (h.storage.write.mock.calls.length === 1) { started.resolve(); await release.promise; }
      await write(key, value, expected);
    });
    const first = h.workspace.edit(0, 'A'); await started.promise;
    const pending = [h.workspace.edit(0, 'Nháp A'), h.workspace.edit(0, 'Nháp cuối của A')];
    const opening = h.workspace.open('account:b', 'dia-tang', 1, 'v1', 1);
    release.resolve(); await Promise.all([first, ...pending, opening]);
    expect(h.workspace.snapshot().texts).toEqual(['']);
    await h.workspace.edit(0, 'Bản của B');
    expect(h.records.get(copyDraftKey('account:a', 'dia-tang', 1, 'v1')).texts).toEqual(['Nháp cuối của A']);
    const calls = h.storage.write.mock.calls;
    expect(calls).toHaveLength(3);
    expect(calls.at(-1)?.[0]).toBe(copyDraftKey('account:b', 'dia-tang', 1, 'v1'));
    expect(calls.at(-1)?.[2]).toBeNull();
  });

  it('seals cloud restore after the latest edit and archives that full draft before replacement', async () => {
    const h = harness(), started = deferred(), release = deferred();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    const write = h.storage.write.getMockImplementation()!;
    h.storage.write.mockImplementation(async (key, value, expected) => {
      if (h.storage.write.mock.calls.length === 1) { started.resolve(); await release.promise; }
      await write(key, value, expected);
    });
    const first = h.workspace.edit(0, 'Nháp'); await started.promise;
    const pending = [h.workspace.edit(0, 'Nháp đầy đủ'), h.workspace.edit(0, 'Nháp đầy đủ cuối cùng')];
    const snapshot = h.workspace.snapshot();
    const restored = h.workspace.replaceFromCloud({ ...snapshot, texts: ['Bản hệ thống'], savedTexts: ['Bản hệ thống'],
      revision: 1, savedAt: '2026-11-29T00:00:00Z' });
    await expect(h.workspace.edit(0, 'Không được nhập trong lúc thay')).rejects.toThrow('copy_restore_in_progress');
    release.resolve(); await Promise.all([first, ...pending, restored]);
    expect((await h.workspace.readUnsentBackup())?.texts).toEqual(['Nháp đầy đủ cuối cùng']);
    expect(h.workspace.snapshot().texts).toEqual(['Bản hệ thống']);
    const active = h.storage.write.mock.calls.filter(call => !call[0].includes(':run:'));
    expect(active.map(call => call[1].texts[0])).toEqual(['Nháp', 'Nháp đầy đủ cuối cùng', 'Bản hệ thống']);
    expect(active.at(-1)?.[2]).toEqual(active.at(-2)?.[1]);
  });

  it('rejects every caller of a failed pending group and retries its latest memory without advancing the receipt', async () => {
    const h = harness(), started = deferred(), release = deferred();
    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 1);
    const write = h.storage.write.getMockImplementation()!;
    let failLatest = true;
    h.storage.write.mockImplementation(async (key, value, expected) => {
      if (value.texts[0] === 'N') { started.resolve(); await release.promise; }
      if (value.texts[0] === 'Nam mô Phật' && failLatest) { failLatest = false; throw new Error('storage_full'); }
      await write(key, value, expected);
    });
    const first = h.workspace.edit(0, 'N'); await started.promise;
    const edits = [h.workspace.edit(0, 'Nam'), h.workspace.edit(0, 'Nam mô'), h.workspace.edit(0, 'Nam mô Phật')];
    const outcomes = Promise.allSettled(edits);
    release.resolve(); await first;
    expect((await outcomes).map(result => result.status)).toEqual(['rejected', 'rejected', 'rejected']);
    expect(h.workspace.snapshot().texts).toEqual(['Nam mô Phật']);
    const calls = h.storage.write.mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[1][2]).toEqual(calls[0][1]);
    await h.workspace.flushLocal();
    expect(calls).toHaveLength(3);
    expect(calls[2][2]).toEqual(calls[0][1]);
    expect(h.records.get(calls[2][0]).texts).toEqual(['Nam mô Phật']);
  });

  it('recovers a failed started write with the newer pending group using the last successful receipt', async () => {
    const h = harness(), started = deferred(), release = deferred();
    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 1);
    await h.workspace.edit(0, 'Bản đã lưu');
    const durable = h.storage.write.mock.calls[0][1];
    const write = h.storage.write.getMockImplementation()!;
    h.storage.write.mockClear();
    h.storage.write.mockImplementation(async (key, value, expected) => {
      if (value.texts[0] === 'N') { started.resolve(); await release.promise; throw new Error('storage_full'); }
      await write(key, value, expected);
    });
    const failed = h.workspace.edit(0, 'N');
    const failure = expect(failed).rejects.toThrow('storage_full');
    await started.promise;
    const edits = [h.workspace.edit(0, 'Nam'), h.workspace.edit(0, 'Nam mô')];
    release.resolve(); await Promise.all([failure, ...edits]);
    const calls = h.storage.write.mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0][2]).toEqual(durable);
    expect(calls[1][2]).toEqual(durable);
    expect(h.records.get(calls[1][0]).texts).toEqual(['Nam mô']);
  });

  it('keeps the save receipt as a barrier while later coalesced edits remain dirty', async () => {
    const h = harness(), started = deferred(), release = deferred(), sending = deferred(), acknowledge = deferred<{ revision: number; savedAt: string }>();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    const write = h.storage.write.getMockImplementation()!;
    h.storage.write.mockImplementation(async (key, value, expected) => {
      if (h.storage.write.mock.calls.length === 1) { started.resolve(); await release.promise; }
      await write(key, value, expected);
    });
    h.transport.mockImplementationOnce(async () => { sending.resolve(); return acknowledge.promise; });
    const first = h.workspace.edit(0, 'N'); await started.promise;
    const before = [h.workspace.edit(0, 'Nam'), h.workspace.edit(0, 'Nam mô')];
    const saving = h.workspace.save({ userId: 'a', csrfToken: 'csrf' });
    const after = [h.workspace.edit(0, 'Nam mô P'), h.workspace.edit(0, 'Nam mô Phật')];
    release.resolve(); await sending.promise;
    await Promise.all([first, ...before, ...after]);
    expect((h.transport.mock.calls[0] as unknown[])[0]).toMatchObject({ texts: ['Nam mô'] });
    acknowledge.resolve({ revision: 1, savedAt: '2026-11-29T00:00:00Z' }); await saving;
    expect(h.workspace.snapshot()).toMatchObject({ texts: ['Nam mô Phật'], savedTexts: ['Nam mô'], pending: null, dirty: true });
    const calls = h.storage.write.mock.calls;
    expect(calls).toHaveLength(5);
    expect(calls[1][1].texts).toEqual(['Nam mô']);
    expect(calls[1][1].pending).toBeNull();
    expect(calls[2][1].pending?.texts).toEqual(['Nam mô']);
    expect(calls[3][1].texts).toEqual(['Nam mô Phật']);
    for (let i = 1; i < calls.length; i++) expect(calls[i][2]).toEqual(calls[i - 1][1]);
  });

  it('archives the latest pending whole draft before opening a new blank run', async () => {
    const h = harness(), started = deferred(), release = deferred();
    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 1);
    const oldRun = h.workspace.snapshot().runId;
    const write = h.storage.write.getMockImplementation()!;
    h.storage.write.mockImplementation(async (key, value, expected) => {
      if (h.storage.write.mock.calls.length === 1) { started.resolve(); await release.promise; }
      await write(key, value, expected);
    });
    const first = h.workspace.edit(0, 'N'); await started.promise;
    const edits = [h.workspace.edit(0, 'Nam'), h.workspace.edit(0, 'Nam mô Phật')];
    const restarting = h.workspace.startNewRun();
    release.resolve(); await Promise.all([first, ...edits, restarting]);
    expect((await h.workspace.readPreviousRun(oldRun))?.texts).toEqual(['Nam mô Phật']);
    expect(h.workspace.snapshot().texts).toEqual(['']);
    const calls = h.storage.write.mock.calls;
    expect(calls).toHaveLength(4);
    expect(calls[1][1].texts).toEqual(['Nam mô Phật']);
    expect(calls[2][0]).toContain(`:run:${oldRun}`);
    expect(calls[2][1].texts).toEqual(['Nam mô Phật']);
    expect(calls[3][2]).toEqual(calls[1][1]);
  });
});

describe('local autosave and explicit authenticated server save', () => {
  it('keeps the new principal receipt when an old principal new-run write finishes late', async () => {
    const h = harness();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    await h.workspace.edit(0, 'Bản của A');
    const keyA = [...h.records.keys()][0];
    let release!: () => void;
    let started!: () => void;
    const pendingWrite = new Promise<void>(resolve => { started = resolve; });
    const originalWrite = h.storage.write.getMockImplementation()!;
    h.storage.write.mockImplementation(async (key, value) => {
      if (key === keyA && value.texts.every((text: string) => text === '')) {
        started();
        await new Promise<void>(resolve => { release = resolve; });
      }
      await originalWrite(key, value);
    });
    const restarting = h.workspace.startNewRun();
    const rejected = expect(restarting).rejects.toThrow('principal_changed');
    await pendingWrite;
    await h.workspace.open('account:b', 'dia-tang', 1, 'v1', 1);
    release();
    await rejected;
    await h.workspace.edit(0, 'Bản của B');
    const calls = h.storage.write.mock.calls as unknown as Array<[string, any, any]>;
    const last = calls.at(-1)!;
    expect(last[0]).toContain('account%3Ab');
    expect(last[2]).toBeNull();
    expect(h.workspace.snapshot().texts).toEqual(['Bản của B']);
  });
  it('chains successive edits against the last successful durable receipt', async () => {
    const h = harness();
    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 2);
    const first = h.workspace.edit(0, 'Nam');
    await first;
    const second = h.workspace.edit(1, 'Phật');
    await Promise.all([first, second]);
    const calls = h.storage.write.mock.calls as unknown as Array<[string, any, any]>;
    expect(calls[0][2]).toBeNull();
    expect(calls[1][2]).toEqual(calls[0][1]);
    expect(calls[1][1].texts).toEqual(['Nam', 'Phật']);
    expect(h.transport).not.toHaveBeenCalled();
  });
  it('preserves the whole-book run when a legacy restore omits metadata and rejects another book run', async () => {
    const h = harness();
    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 1);
    const initial = h.workspace.snapshot();
    // Whole-book adoption annotates the existing chapter key without changing its identity.
    await h.workspace.edit(0, 'Bản cũ');
    const storedKey = [...h.records.keys()][0];
    h.records.set(storedKey, { ...h.workspace.snapshot(), bookRunId: 'book-run-a' });
    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 1);
    const current = h.workspace.snapshot();
    const { bookRunId: _bookRunId, ...legacy } = current;
    await h.workspace.replaceLocal({ ...legacy, texts: ['Bản khôi phục'] });
    expect(h.workspace.snapshot()).toMatchObject({ bookRunId: 'book-run-a', runId: initial.runId, texts: ['Bản khôi phục'] });
    await expect(h.workspace.replaceLocal({ ...current, bookRunId: 'book-run-b' })).rejects.toThrow('invalid_restore');
    expect(h.workspace.snapshot().texts).toEqual(['Bản khôi phục']);
    expect(h.transport).not.toHaveBeenCalled();
  });
  it('recovers a failed local edit before reopening without replacing it with the older stored text', async () => {
    const h = harness();
    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 1);
    await h.workspace.edit(0, 'Nam');
    h.storage.write.mockRejectedValueOnce(new Error('storage_full'));
    await expect(h.workspace.edit(0, 'Nam mô')).rejects.toThrow('storage_full');

    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 1);
    expect(h.workspace.snapshot().texts).toEqual(['Nam mô']);
    const reopened = createCopyWorkspace(h.storage, h.transport);
    await reopened.open('guest', 'dia-tang', 1, 'v1', 1);
    expect(reopened.snapshot().texts).toEqual(['Nam mô']);
    expect(h.transport).not.toHaveBeenCalled();
  });

  it('preserves a failed account edit under its original principal when switching accounts', async () => {
    const h = harness();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    h.storage.write.mockRejectedValueOnce(new Error('storage_full'));
    await expect(h.workspace.edit(0, 'Bản của A')).rejects.toThrow('storage_full');

    await h.workspace.open('account:b', 'dia-tang', 1, 'v1', 1);
    expect(h.workspace.snapshot().texts).toEqual(['']);
    await h.workspace.edit(0, 'Bản của B');
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    expect(h.workspace.snapshot().texts).toEqual(['Bản của A']);
    expect(h.transport).not.toHaveBeenCalled();
  });

  it('keeps the in-memory draft if local recovery still fails and permits another flush later', async () => {
    const h = harness();
    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 1);
    h.storage.write.mockRejectedValueOnce(new Error('storage_full'));
    await expect(h.workspace.edit(0, 'Nam mô')).rejects.toThrow('storage_full');
    h.storage.write.mockRejectedValueOnce(new Error('storage_full'));
    await expect(h.workspace.open('guest', 'dia-tang', 2, 'v1', 1)).rejects.toThrow('storage_full');
    expect(h.workspace.snapshot()).toMatchObject({ chapter: 1, texts: ['Nam mô'] });
    await h.workspace.flushLocal();
    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 1);
    expect(h.workspace.snapshot().texts).toEqual(['Nam mô']);
    expect(h.transport).not.toHaveBeenCalled();
  });

  it('allows a new run after a failed replacement without archiving the rejected replacement', async () => {
    const h = harness();
    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 1);
    await h.workspace.edit(0, 'Nam mô');
    const previous = h.workspace.snapshot();
    h.storage.write.mockRejectedValueOnce(new Error('storage_full'));
    await expect(h.workspace.replaceLocal({ ...previous, texts: ['Bản thay thế'] })).rejects.toThrow('storage_full');
    await h.workspace.startNewRun();
    expect(h.workspace.snapshot().texts).toEqual(['']);
    expect((await h.workspace.readPreviousRun(previous.runId))?.texts).toEqual(['Nam mô']);
    expect(h.transport).not.toHaveBeenCalled();
  });

  it('makes zero network calls for 1,000 edits and local block navigation', async () => {
    const h = harness();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 2);
    for (let i = 0; i < 1000; i++) await h.workspace.edit(0, `Nam mô ${i}`);
    await h.workspace.selectBlock(1); await h.workspace.flushLocal();
    expect(h.transport).not.toHaveBeenCalled();
  });
  it('persists every edit locally, restores after reopening and never sends it by itself', async () => {
    const h = harness();
    await h.workspace.open('guest', 'dia-tang', 1, 'v1', 2);
    await h.workspace.edit(0, 'Nam mô');
    await h.workspace.edit(1, 'Phật');
    await h.workspace.flushLocal();
    expect(h.transport).not.toHaveBeenCalled();
    const reopened = createCopyWorkspace(h.storage, h.transport);
    await reopened.open('guest', 'dia-tang', 1, 'v1', 2);
    expect(reopened.snapshot().texts).toEqual(['Nam mô', 'Phật']);
  });
  it('requires login, skips an unchanged save, and does not replay on failure', async () => {
    const h = harness();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    await h.workspace.edit(0, 'Nam');
    await expect(h.workspace.save(null)).rejects.toThrow('login_required');
    expect(h.transport).not.toHaveBeenCalled();
    await h.workspace.save({ userId: 'a', csrfToken: 'csrf' });
    await h.workspace.save({ userId: 'a', csrfToken: 'csrf' });
    expect(h.transport).toHaveBeenCalledTimes(1);
    await h.workspace.edit(0, 'Nam mô');
    h.transport.mockRejectedValueOnce(new Error('offline'));
    await expect(h.workspace.save({ userId: 'a', csrfToken: 'csrf' })).rejects.toThrow('offline');
    await h.workspace.flushLocal();
    expect(h.transport).toHaveBeenCalledTimes(2);
    expect(h.workspace.snapshot().dirty).toBe(true);
  });
  it('does not mark new typing as saved when the older snapshot is acknowledged', async () => {
    const h = harness();
    let acknowledge!: (value: any) => void;
    h.transport.mockImplementationOnce(() => new Promise(resolve => { acknowledge = resolve; }));
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    await h.workspace.edit(0, 'Nam');
    const saving = h.workspace.save({ userId: 'a', csrfToken: 'csrf' });
    await vi.waitFor(() => expect(h.transport).toHaveBeenCalledTimes(1));
    await h.workspace.edit(0, 'Nam mô');
    acknowledge({ revision: 1, savedAt: '2026-10-23T06:00:00Z' });
    await saving;
    expect(h.workspace.snapshot()).toMatchObject({ dirty: true, texts: ['Nam mô'] });
  });
  it('keeps failed mutation IDs stable across retry and scopes drafts by account', async () => {
    const h = harness();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    await h.workspace.edit(0, 'Nam');
    h.transport.mockRejectedValueOnce(new Error('timeout'));
    await expect(h.workspace.save({ userId: 'a', csrfToken: 'csrf' })).rejects.toThrow();
    const sent = h.transport.mock.calls[0] as unknown[];
    await h.workspace.save({ userId: 'a', csrfToken: 'csrf' });
    expect((h.transport.mock.calls[1] as unknown[])[0]).toEqual(sent[0]);
    await h.workspace.open('account:b', 'dia-tang', 1, 'v1', 1);
    expect(h.workspace.snapshot().texts).toEqual(['']);
  });
  it('retains the failed snapshot across reopening and never marks an old account response as current', async () => {
    const h = harness();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    await h.workspace.edit(0, 'Nam');
    h.transport.mockRejectedValueOnce(new Error('timeout'));
    await expect(h.workspace.save({ userId: 'a', csrfToken: 'csrf' })).rejects.toThrow();
    const prior = h.workspace.snapshot().pending;
    const reopened = createCopyWorkspace(h.storage, h.transport);
    await reopened.open('account:a', 'dia-tang', 1, 'v1', 1);
    expect(reopened.snapshot().pending).toEqual(prior);
    let done!: (value: any) => void;
    h.transport.mockImplementationOnce(() => new Promise(resolve => { done = resolve; }));
    const saving = reopened.save({ userId: 'a', csrfToken: 'csrf' }).catch(error => error.message);
    await vi.waitFor(() => expect(h.transport).toHaveBeenCalledTimes(2));
    await reopened.open('account:b', 'dia-tang', 1, 'v1', 1);
    done({ revision: 1, savedAt: '2026-10-23T06:00:00Z' });
    expect(await saving).toBe('principal_changed');
    expect(reopened.snapshot()).toMatchObject({ revision: 0, texts: [''] });
  });
});

describe('durable cloud restore and unsent local backups', () => {
  const key = copyDraftKey('account:a', 'dia-tang', 1, 'v1');
  const fromCloud = (draft: CopyDraft, text = 'Bản máy chủ'): CopyDraft => ({ ...draft,
    runId: 'server-run', texts: [text], savedTexts: [text], pending: null, revision: 3, savedAt: '2026-11-27T06:00:00.000Z' });

  it('restores the server copy and recovers an immutable pending local receipt after reopening', async () => {
    const h = harness();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    await h.workspace.edit(0, 'Bản đã gửi nhưng chưa xác nhận');
    h.transport.mockRejectedValueOnce(new Error('timeout'));
    await expect(h.workspace.save({ userId: 'a', csrfToken: 'csrf' })).rejects.toThrow('timeout');
    const pending = h.workspace.snapshot().pending;
    await h.workspace.edit(0, 'Nháp gõ thêm sau lần gửi');
    await h.workspace.replaceFromCloud(fromCloud(h.workspace.snapshot()));
    expect(h.workspace.snapshot()).toMatchObject({ texts: ['Bản máy chủ'], dirty: false, revision: 3, pending: null });
    const restored = createCopyWorkspace(h.storage, h.transport);
    await restored.open('account:a', 'dia-tang', 1, 'v1', 1);
    expect(await restored.readUnsentBackup()).toMatchObject({ texts: ['Nháp gõ thêm sau lần gửi'], pending });
    await restored.restoreUnsentBackup();
    expect(restored.snapshot()).toMatchObject({ texts: ['Nháp gõ thêm sau lần gửi'], dirty: true, pending });
    await restored.save({ userId: 'a', csrfToken: 'csrf' });
    expect((h.transport.mock.calls[1] as unknown[])[0]).toEqual(pending);
    expect(restored.snapshot()).toMatchObject({ dirty: true, savedTexts: ['Bản đã gửi nhưng chưa xác nhận'] });
  });
  it('keeps older unsent backups and swaps a newer dirty draft safely when recovering one', async () => {
    const h = harness();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    await h.workspace.edit(0, 'Nháp A');
    await h.workspace.replaceFromCloud(fromCloud(h.workspace.snapshot(), 'Cloud A'));
    await h.workspace.edit(0, 'Nháp B');
    await h.workspace.replaceFromCloud(fromCloud(h.workspace.snapshot(), 'Cloud B'));
    await h.workspace.restoreUnsentBackup();
    expect(h.workspace.snapshot().texts).toEqual(['Nháp B']);
    expect((await h.workspace.readUnsentBackup())?.texts).toEqual(['Nháp A']);
    await h.workspace.restoreUnsentBackup();
    expect(h.workspace.snapshot().texts).toEqual(['Nháp A']);
    expect((await h.workspace.readUnsentBackup())?.texts).toEqual(['Nháp B']);
    expect(h.transport).not.toHaveBeenCalled();
  });
  it.each(['backup', 'active'] as const)('keeps the original local draft when the %s write fails', async failing => {
    const h = harness();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    await h.workspace.edit(0, 'Nháp không được mất');
    const originalWrite = h.storage.write.getMockImplementation()!;
    h.storage.write.mockImplementation(async (target, value) => {
      if (failing === 'backup' ? target.includes(':run:') : target === key) throw new Error('storage_full');
      await originalWrite(target, value);
    });
    await expect(h.workspace.replaceFromCloud(fromCloud(h.workspace.snapshot()))).rejects.toThrow('storage_full');
    expect(h.workspace.snapshot().texts).toEqual(['Nháp không được mất']);
    expect(h.records.get(key).texts).toEqual(['Nháp không được mất']);
    expect(h.transport).not.toHaveBeenCalled();
  });
  it('does not overwrite a newer same-key draft from another tab', async () => {
    const h = harness();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    await h.workspace.edit(0, 'Nháp cũ trên tab này');
    h.records.set(key, { ...h.records.get(key), texts: ['Nháp mới từ tab khác'] });
    const write = h.storage.write.getMockImplementation()!;
    h.storage.write.mockImplementation(async (target, value, ...rest) => {
      if (target === key && JSON.stringify(h.records.get(target)) !== JSON.stringify(rest[0])) throw new Error('copy_draft_changed');
      await write(target, value);
    });
    await expect(h.workspace.replaceFromCloud(fromCloud(h.workspace.snapshot()))).rejects.toThrow('copy_draft_changed');
    expect(h.workspace.snapshot().texts).toEqual(['Nháp cũ trên tab này']);
    expect(h.records.get(key).texts).toEqual(['Nháp mới từ tab khác']);
  });
  it('blocks edits during a restore and never installs an old principal copy after a delayed backup write', async () => {
    const h = harness();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    await h.workspace.edit(0, 'Nháp của A');
    let release!: () => void;
    const write = h.storage.write.getMockImplementation()!;
    h.storage.write.mockImplementation(async (target, value) => {
      if (target.includes(':run:')) await new Promise<void>(resolve => { release = resolve; });
      await write(target, value);
    });
    const restoring = h.workspace.replaceFromCloud(fromCloud(h.workspace.snapshot()));
    const rejected = expect(restoring).rejects.toThrow('principal_changed');
    await vi.waitFor(() => expect(release).toBeTypeOf('function'));
    await expect(h.workspace.edit(0, 'Gõ trong lúc thay bản')).rejects.toThrow('copy_restore_in_progress');
    await expect(h.workspace.save({ userId: 'a', csrfToken: 'csrf' })).rejects.toThrow('copy_restore_in_progress');
    const opening = h.workspace.open('account:b', 'dia-tang', 1, 'v1', 1);
    release();
    await rejected; await opening;
    await h.workspace.edit(0, 'Nháp của B');
    expect(h.workspace.snapshot().texts).toEqual(['Nháp của B']);
    expect(h.records.get(key).texts).toEqual(['Nháp của A']);
    const calls = h.storage.write.mock.calls as unknown as Array<[string, CopyDraft, CopyDraft | null]>;
    expect(calls.at(-1)?.[2]).toBeNull();
    expect(h.transport).not.toHaveBeenCalled();
  });
  it.each(['cloud', 'backup'] as const)('keeps a committed %s replacement receipt when switching accounts during the active write', async kind => {
    const h = harness();
    await h.workspace.open('account:a', 'dia-tang', 1, 'v1', 1);
    await h.workspace.edit(0, 'Nháp của A');
    if (kind === 'backup') await h.workspace.replaceFromCloud(fromCloud(h.workspace.snapshot()));
    let release!: () => void;
    const write = h.storage.write.getMockImplementation()!;
    h.storage.write.mockImplementation(async (target, value, expected) => {
      if (target === key) await new Promise<void>(resolve => { release = resolve; });
      const stored = h.records.get(target) ?? null;
      if (expected !== undefined && JSON.stringify(stored) !== JSON.stringify(expected)
        && JSON.stringify(stored) !== JSON.stringify(value)) throw new Error('copy_draft_changed');
      await write(target, value, expected);
    });
    h.storage.write.mockClear();
    const replacing = kind === 'cloud' ? h.workspace.replaceFromCloud(fromCloud(h.workspace.snapshot())) : h.workspace.restoreUnsentBackup();
    const rejected = expect(replacing).rejects.toThrow('principal_changed');
    await vi.waitFor(() => expect(release).toBeTypeOf('function'));
    const opening = h.workspace.open('account:b', 'dia-tang', 1, 'v1', 1);
    release();
    await rejected; await opening;
    expect(h.workspace.snapshot()).toMatchObject({ texts: [''], revision: 0 });
    expect(h.records.get(key).texts).toEqual([kind === 'cloud' ? 'Bản máy chủ' : 'Nháp của A']);
    // Một commit đã thành công không được kích hoạt flush ghi lại bản A cũ.
    expect(h.storage.write.mock.calls.filter(call => call[0] === key)).toHaveLength(1);
    h.storage.write.mockImplementation(write);
    await h.workspace.edit(0, 'Nháp của B');
    const calls = h.storage.write.mock.calls as unknown as Array<[string, CopyDraft, CopyDraft | null]>;
    expect(calls.at(-1)?.[0]).toBe(copyDraftKey('account:b', 'dia-tang', 1, 'v1'));
    expect(calls.at(-1)?.[2]).toBeNull();
    expect(h.workspace.snapshot().texts).toEqual(['Nháp của B']);
    expect(h.transport).not.toHaveBeenCalled();
  });
});
