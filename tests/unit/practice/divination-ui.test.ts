import { describe, expect, it } from 'vitest';
import { getDivinationCopy } from '$lib/i18n/divination-ui';
import {
  QUAN_AM_TOPICS,
  findAspectForTopic,
  loadMocLuanDatasetEn,
  loadQuanAmSticksEn,
  resolveMocLuanEntryEn,
} from '$lib/domain/practice/divination';
import { filterDreamEntries, loadDreamEntriesEn } from '$lib/domain/practice/dream-interpretation';
import copyingEn from '$lib/i18n/copying-interface-en.json';
import quanAmVi from '$lib/data/quan-am-linh-xam.json';
import mocLuanVi from '$lib/data/moc-luan-chiem-sat.json';
import dreamVi from '$lib/data/dream-symbols.json';
import { translations } from '$lib/i18n/translations';
import { readFileSync } from 'node:fs';

const VN_DIACRITICS =
  /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ]/;

function collectStrings(value: unknown, prefix = ''): Array<{ path: string; text: string }> {
  if (typeof value === 'string') {
    return [{ path: prefix, text: value }];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectStrings(item, `${prefix}[${index}]`));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, val]) =>
      collectStrings(val, prefix ? `${prefix}.${key}` : key),
    );
  }
  return [];
}

describe('divination-ui localization', () => {
  it('provides full English copy without Vietnamese diacritics for Quan Am, Moc Luan, and Guide', () => {
    const en = getDivinationCopy(true) as any;

    expect(en.vietnameseContentNotice).toBeTruthy();
    expect(en.understoodBtn).toBe('Got it');

    // Quan Am section
    expect(en.quanAm).toBeDefined();
    expect(en.quanAm.pageTitle).toContain('Guan Yin Oracle Sticks');
    expect(en.quanAm.prayerSummary).toBe('Prayer & Mindful Preparation');
    expect(en.quanAm.collapse).toBe('Hide');
    expect(en.quanAm.expand).toBe('Show');
    expect(en.quanAm.shakeBtn).toBeTruthy();
    expect(en.quanAm.keoBadge).toBeTruthy();
    expect(en.quanAm.keoShort('thanh')).toBeTruthy();
    expect(en.quanAm.keoLabel('thanh')).toBeTruthy();
    expect(en.quanAm.resultTitle(1, 'Test')).toContain('STICK NO. 1');
    expect(en.quanAm.historyPanelTitle).toBeTruthy();

    for (const topic of QUAN_AM_TOPICS) {
      expect(en.quanAm.topics[topic.id]).toBeTruthy();
      expect(en.quanAm.topics[topic.id]).not.toMatch(VN_DIACRITICS);
    }

    // Moc Luan section
    expect(en.mocLuan).toBeDefined();
    expect(en.mocLuan.pageTitle).toContain('Ksitigarbha Wood Wheels');
    expect(en.mocLuan.step1).toBeTruthy();
    expect(en.mocLuan.step2).toBeTruthy();
    expect(en.mocLuan.step3).toBeTruthy();
    expect(en.mocLuan.ritualSec1).toBeTruthy();
    expect(en.mocLuan.rollTitle).toBeTruthy();
    expect(en.mocLuan.scopeBadge('present_practice')).toBeTruthy();
    expect(en.mocLuan.scopeRole('present_practice')).toBeTruthy();
    expect(en.mocLuan.historyPanelTitle).toBeTruthy();

    // Guide section
    expect(en.guide).toBeDefined();
    expect(en.guide.quanAmTitle).toBeTruthy();
    expect(en.guide.mocLuanTitle).toBeTruthy();
    expect(en.guide.quanAmSteps.length).toBeGreaterThanOrEqual(5);
    expect(en.guide.mocLuanSteps.length).toBeGreaterThanOrEqual(3);

    const allStrings = collectStrings({
      vietnameseContentNotice: en.vietnameseContentNotice,
      understoodBtn: en.understoodBtn,
      quanAm: en.quanAm,
      mocLuan: en.mocLuan,
      guide: en.guide,
    });

    for (const { path, text } of allStrings) {
      expect(text, `Unexpected Vietnamese diacritics at ${path}: ${text}`).not.toMatch(
        VN_DIACRITICS,
      );
    }

    expect(translations.en.header.appTitle).toBe('Buddhist Practice');
    expect(translations.en.header.appTitleLine1).toBe('Buddhist');
    expect(translations.en.header.appTitleLine2).toBe('Practice');
    expect(translations.vi.footer.brandName).toBe('Tu Tập Phật Pháp');
    expect(translations.en.footer.brandName).toBe('Buddhist Practice');

    const mocLuanSrc = readFileSync(
      'src/lib/components/practice/divination/MocLuanDivinationScreen.svelte',
      'utf8',
    );
    const sacredNameCss = mocLuanSrc.match(/\.ml-sacred-name\s*\{[^}]*\}/)?.[0] ?? '';
    expect(sacredNameCss).toContain('white-space: normal');
    expect(sacredNameCss).not.toContain('white-space: nowrap');
  });

  it('preserves Vietnamese copy and leaves vietnameseContentNotice empty in VI mode', () => {
    const vi = getDivinationCopy(false) as any;

    expect(vi.vietnameseContentNotice).toBe('');
    expect(vi.understoodBtn).toBe('Đã hiểu');
    expect(vi.quanAm.prayerSummary).toBe('Lời khấn nguyện & Quy tắc định tâm');
    expect(vi.quanAm.topics.family).toBe('Gia đạo & Bình an');
    expect(vi.mocLuan.step1).toBe('1. Hành nghi thức');
    expect(vi.guide.quanAmTitle).toBe('QUAN ÂM LINH XĂM (100 QUẺ)');
  });

  it('includes English translations for copying toolbar and italic button', () => {
    const map = copyingEn as Record<string, string>;
    expect(map['Công cụ bản chép']).toBe('Copying tools');
    expect(map['Chữ nghiêng']).toBe('Italic');
  });

  it('loads and validates all 100 English Quan Am sticks and matches topics', async () => {
    const enMap = await loadQuanAmSticksEn();
    expect(enMap.size).toBe(100);
    for (const viStick of quanAmVi) {
      const enStick = enMap.get(viStick.id);
      expect(enStick).toBeDefined();
      expect(enStick!.aspects.length).toBe(viStick.aspects.length);
      expect(enStick!.poem.length).toBe(viStick.poem.length);
      expect(enStick!.levelRaw).toBe(viStick.levelRaw);
      expect(enStick!.poemPhonetic).toEqual(viStick.poemPhonetic);
      const { levelRaw: _lr, poemPhonetic: _pp, ...rest } = enStick!;
      expect(JSON.stringify(rest)).not.toMatch(VN_DIACRITICS);
    }
    const stick1 = enMap.get(1)!;
    const careerAspect = findAspectForTopic(stick1, 'career');
    expect(careerAspect).not.toBeNull();
    expect(careerAspect!.value).not.toMatch(VN_DIACRITICS);
  });

  it('loads and validates Moc Luan English ritual and 189 verses', async () => {
    const bundle = await loadMocLuanDatasetEn();
    expect(bundle.verses.size).toBe(189);
    expect(JSON.stringify(bundle.ritual)).not.toMatch(VN_DIACRITICS);
    for (const v of mocLuanVi.verses) {
      const resolved = resolveMocLuanEntryEn(v.id, bundle);
      expect(resolved).not.toBeNull();
      expect(resolved!.text).not.toMatch(VN_DIACRITICS);
      expect(resolved!.deepMeaning).not.toMatch(VN_DIACRITICS);
    }
  });

  it('loads and validates all 120 English Dream Interpretation entries and filtering', async () => {
    const dreamsEn = await loadDreamEntriesEn();
    expect(dreamsEn.length).toBe(120);
    for (let i = 0; i < dreamVi.length; i++) {
      expect(dreamsEn[i].id).toBe(dreamVi[i].id);
      expect(dreamsEn[i].category).toBe(dreamVi[i].category);
      expect(JSON.stringify(dreamsEn[i])).not.toMatch(VN_DIACRITICS);
    }
    const hits = filterDreamEntries('snake', 'all', dreamsEn);
    expect(hits.length).toBeGreaterThan(0);
  });
});
