import { expect, it } from 'vitest';
import { createCopyBookRuns, copyBookRunKey, type CopyBookRunStore } from '../../../src/lib/browser/scripture-copying-book-runs';
import { copyDraftKey, type CopyDraft } from '../../../src/lib/browser/scripture-copying-workspace';
import type { CopyBook } from '../../../src/lib/domain/practice/scripture-copying';

const book: CopyBook = { id: 'dia-tang', title: 'Kinh Địa Tạng', articleId: 'source', version: 'v1', chapters: [
  { number: 1, title: 'Phẩm 1', blocks: ['Nam mô Phật'] },
  { number: 2, title: 'Phẩm 2', blocks: ['Nam mô Bồ Tát'] },
] };
function fixture() {
  const entries = new Map<string, unknown>();
  let fail = false;
  const store: CopyBookRunStore = {
    async atomic(keys, change) {
      const values = new Map(keys.filter(key => entries.has(key)).map(key => [key, structuredClone(entries.get(key))]));
      const { writes, result } = change(values);
      if (fail) throw new Error('storage_full');
      for (const [key, value] of writes) entries.set(key, structuredClone(value));
      return result;
    },
  };
  return { entries, runs: createCopyBookRuns(store), fail: () => { fail = true; } };
}
function complete(entries: Map<string, unknown>, scope = 'guest') {
  for (const chapter of book.chapters) {
    const key = copyDraftKey(scope, book.id, chapter.number, book.version);
    const draft = entries.get(key) as CopyDraft;
    entries.set(key, { ...draft, texts: [...chapter.blocks] });
  }
}

it('creates one stable run per principal and edition without cross-account data', async () => {
  const { runs } = fixture();
  expect(await runs.read('guest', book)).toBeNull();
  const first = await runs.ensure('guest', book);
  expect(first.drafts).toHaveLength(2);
  expect(first.complete).toBe(false);
  expect((await runs.ensure('guest', book)).runId).toBe(first.runId);
  expect((await runs.ensure('account:A', book)).runId).not.toBe(first.runId);
  expect((await runs.ensure('guest', { ...book, version: 'v2' })).runId).not.toBe(first.runId);
});

it.each([['guest', 'account:A'], ['account:A', 'account:B'], ['account:A', 'guest']])(
  'keeps a completed copy in %s when the active principal becomes %s',
  async (previous, next) => {
    const { entries, runs } = fixture();
    await runs.ensure(previous, book);
    complete(entries, previous);
    expect((await runs.read(previous, book))?.complete).toBe(true);
    expect(await runs.read(next, book)).toBeNull();
    await runs.ensure(next, book);
    const snapshot = await runs.read(next, book);
    expect(snapshot?.complete).toBe(false);
    expect(snapshot?.drafts.map(draft => draft.texts)).toEqual([[''], ['']]);
  },
);

it('requires every chapter and archives all text before activating a new book run', async () => {
  const { runs, entries } = fixture();
  const first = await runs.ensure('guest', book);
  const key = copyDraftKey('guest', book.id, 1, book.version);
  entries.set(key, { ...entries.get(key) as CopyDraft, texts: ['Nam mô Phật'] });
  await expect(runs.startNewRun('guest', book)).rejects.toThrow('copy_book_incomplete');
  expect((await runs.read('guest', book))?.runId).toBe(first.runId);
  complete(entries);
  expect((await runs.read('guest', book))?.complete).toBe(true);
  const next = await runs.startNewRun('guest', book);
  expect(next.runId).not.toBe(first.runId);
  expect(next.complete).toBe(false);
  expect(next.previousRuns).toEqual([{ runId: first.runId, chapterRunIds: first.drafts.map(draft => draft.runId) }]);
  for (const [index, chapter] of book.chapters.entries()) {
    const chapterKey = copyDraftKey('guest', book.id, chapter.number, book.version);
    expect(entries.get(`${chapterKey}:run:${first.drafts[index].runId}`)).toMatchObject({ texts: chapter.blocks });
    expect(next.drafts[index]).toMatchObject({ texts: [''], bookRunId: next.runId, runId: next.runId, revision: 0, pending: null });
  }
  complete(entries);
  const third = await runs.startNewRun('guest', book);
  expect(third.previousRuns.map(run => run.runId)).toEqual([first.runId, next.runId]);
  expect(entries.get(`${key}:run:${first.drafts[0].runId}`)).toMatchObject({ texts: book.chapters[0].blocks });
  expect(entries.get(`${key}:run:${next.runId}`)).toMatchObject({ texts: book.chapters[0].blocks });
});

it('adopts old chapter drafts without changing their IDs, receipts or text and suppresses upgrade credit', async () => {
  const { runs, entries } = fixture();
  for (const chapter of book.chapters) {
    entries.set(copyDraftKey('guest', book.id, chapter.number, book.version), {
      runId: `old-${chapter.number}`, sutraId: book.id, chapter: chapter.number, sourceVersion: book.version,
      texts: chapter.blocks, savedTexts: chapter.blocks, revision: 7, savedAt: 'saved', pending: null, block: 0,
    });
  }
  const adopted = await runs.ensure('guest', book);
  expect(adopted).toMatchObject({ complete: true, legacyCompleted: true });
  expect(adopted.drafts[0]).toMatchObject({ runId: 'old-1', texts: book.chapters[0].blocks, revision: 7, savedAt: 'saved' });
  const next = await runs.startNewRun('guest', book);
  expect(next.legacyCompleted).toBeUndefined();
  expect((await runs.read('guest', book))?.runId).toBe(next.runId);
});

it('keeps the old active run and drafts when the atomic archive transaction fails', async () => {
  const state = fixture();
  await state.runs.ensure('guest', book);
  complete(state.entries);
  const before = structuredClone(state.entries);
  state.fail();
  await expect(state.runs.startNewRun('guest', book)).rejects.toThrow('storage_full');
  expect(state.entries).toEqual(before);
  expect(state.entries.has(copyBookRunKey('guest', book))).toBe(true);
});

it('rejects chapter drafts belonging to another active run', async () => {
  const { runs, entries } = fixture();
  await runs.ensure('guest', book);
  const key = copyDraftKey('guest', book.id, 1, book.version);
  entries.set(key, { ...entries.get(key) as CopyDraft, bookRunId: 'another-run' });
  await expect(runs.read('guest', book)).rejects.toThrow('invalid_copy_book_draft');
});

it('remembers an unsent edition on the account manifest without changing drafts or active history', async () => {
  const { runs, entries } = fixture();
  const scope = 'account:A';
  expect(await runs.readUnsentEdition(scope, book)).toBeNull();
  expect(entries.size).toBe(0);
  const first = await runs.ensure(scope, book);
  const key = copyBookRunKey(scope, book);
  entries.set(key, { runId: first.runId, activeVersion: 'v2', legacyCompleted: true,
    previousRuns: [{ runId: 'previous', chapterRunIds: ['chapter-one', 'chapter-two'] }] });
  const before = structuredClone(entries);
  await runs.rememberUnsentEdition(scope, book, 'v0');
  expect(await runs.readUnsentEdition(scope, book)).toBe('v0');
  expect(entries.get(key)).toEqual({ ...before.get(key) as object, unsentVersion: 'v0' });
  for (const [entryKey, value] of before) if (entryKey !== key) expect(entries.get(entryKey)).toEqual(value);
  await runs.activateEdition(scope, book, 'v1');
  expect(await runs.readUnsentEdition(scope, book)).toBe('v0');
  expect(entries.get(key)).toMatchObject({ runId: first.runId, activeVersion: 'v1', legacyCompleted: true,
    previousRuns: [{ runId: 'previous', chapterRunIds: ['chapter-one', 'chapter-two'] }], unsentVersion: 'v0' });
  expect(await runs.readUnsentEdition('account:B', book)).toBeNull();
  expect(await runs.readUnsentEdition('guest', book)).toBeNull();
  const saved = structuredClone(entries);
  await expect(runs.rememberUnsentEdition(scope, book, ' ')).rejects.toThrow('invalid_copy_edition');
  expect(entries).toEqual(saved);
});

 it('continues a legacy draft and moves only explicit completed restart to the current edition', async () => {
  const { runs, entries } = fixture();
  const current = { ...book, version: 'v2', chapters: book.chapters.map(chapter => ({ ...chapter, blocks: ['Nội dung mới'] })) };
  const first = await runs.ensure('guest', book);
  const key = copyDraftKey('guest', book.id, 1, book.version);
  entries.set(key, { ...entries.get(key) as CopyDraft, texts: ['Bản đang chép'], revision: 7, pending: { receipt: 'preserve' } });
  const before = structuredClone(entries);
  expect((await runs.selectEdition('guest', [current, book])).version).toBe(book.version);
  expect(entries).toEqual(before);
  await expect(runs.startNewEdition('guest', book, current)).rejects.toThrow('copy_book_incomplete');
  expect(entries).toEqual(before);
  complete(entries);
  const completed = structuredClone(entries.get(key));
  const next = await runs.startNewEdition('guest', book, current);
  expect(next.runId).not.toBe(first.runId);
  expect(next.drafts.every(draft => draft.sourceVersion === current.version && draft.texts[0] === '')).toBe(true);
  expect(entries.get(key)).toEqual(completed);
  expect(entries.get(`${key}:run:${first.drafts[0].runId}`)).toEqual(completed);
  const currentKey = copyDraftKey('guest', current.id, 1, current.version);
  expect(next.drafts[0].previousRuns).toContain(first.drafts[0].runId);
  expect(entries.get(`${currentKey}:run:${first.drafts[0].runId}`)).toEqual(completed);
  expect((await runs.selectEdition('guest', [current, book])).version).toBe(current.version);
  const currentDraft = structuredClone(entries.get(copyDraftKey('guest', current.id, 1, current.version)));
  await runs.activateEdition('guest', current, book.version);
  expect((await runs.selectEdition('guest', [current, book])).version).toBe(book.version);
  expect(entries.get(copyDraftKey('guest', current.id, 1, current.version))).toEqual(currentDraft);
  expect((await runs.selectEdition('account:another', [current, book])).version).toBe(current.version);
});


it('locks one mode for the whole run without changing existing raw drafts', async () => {
  const {runs, entries} = fixture();
  const original = await runs.ensure('guest', book);
  const key = copyDraftKey('guest', book.id, 1, book.version);
  const raw = {...entries.get(key) as CopyDraft, texts: ['an  lam\n\n'], revision: 4, savedAt: 'old', savedTexts: ['an']};
  entries.set(key, raw);
  const locked = await runs.selectMode('guest', book, original.runId, 'normal');
  expect(locked.mode).toBe('normal');
  expect(entries.get(key)).toEqual(raw);
  await expect(runs.selectMode('guest', book, original.runId, 'ghost')).rejects.toThrow('copy_mode_locked');
  await expect(runs.selectMode('guest', book, 'stale', 'normal')).rejects.toThrow('copy_book_run_changed');
  expect((await runs.ensure('guest', book)).mode).toBe('normal');
  expect((await runs.ensure('account:other', book)).mode).toBeUndefined();
});

it('ends an incomplete run atomically, archives every exact draft and unlocks only the new empty run', async () => {
  const {runs, entries} = fixture();
  const original = await runs.ensure('guest', book);
  await runs.selectMode('guest', book, original.runId, 'ghost');
  const before = book.chapters.map(chapter => {
    const key = copyDraftKey('guest', book.id, chapter.number, book.version);
    const value = {...entries.get(key) as CopyDraft, texts: [chapter.number === 1 ? 'aN  lam\n\n' : 'Nam mô'], unsentBackupRunId: 'old-backup', savedTexts: [''], revision: 2, savedAt: 'saved'};
    entries.set(key, value); return {key,value};
  });
  const fresh = await runs.finishRun('guest', book, original.runId);
  expect(fresh.complete).toBe(false); expect(fresh.mode).toBeUndefined(); expect(fresh.runId).not.toBe(original.runId);
  expect(fresh.previousRuns.at(-1)?.runId).toBe(original.runId);
  for(const {key,value} of before){
    expect(entries.get(key+':run:'+value.runId)).toEqual(value);
    expect((entries.get(key) as CopyDraft).unsentBackupRunId).toBeUndefined();
    expect(entries.get(key)).toMatchObject({texts:[''], savedTexts:[''], revision:0, savedAt:null, pending:null, block:0, bookRunId:fresh.runId});
  }
  const stable = structuredClone(entries);
  await expect(runs.finishRun('guest', book, original.runId)).rejects.toThrow('copy_book_run_changed');
  expect(entries).toEqual(stable);
  expect((await runs.selectMode('guest', book, fresh.runId, 'normal')).mode).toBe('normal');
});

it('retains all current bytes and mode when finishing fails to archive locally', async () => {
  const state = fixture(); const current = await state.runs.ensure('guest',book);
  await state.runs.selectMode('guest',book,current.runId,'normal');
  const before = structuredClone(state.entries); state.fail();
  await expect(state.runs.finishRun('guest',book,current.runId)).rejects.toThrow('storage_full');
  expect(state.entries).toEqual(before);
});
