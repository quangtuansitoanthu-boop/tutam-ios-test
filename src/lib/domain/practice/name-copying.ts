import { ROSARY_PHRASE_EN, ROSARY_PHRASES, type RosaryPhrase } from './guided-sessions';

export const NAME_COPYING_ROUND_SIZE = 108;
export const NAME_COPYING_MANTRA_LEGACY_LABELS = ['Om Mani Pad Me Hum', 'Om Mani PAD ME HUM'];
type RosaryName = Extract<RosaryPhrase, `Nam mô ${string}`>;
export type NameCopyingPhrase = RosaryName | 'Ôm Ma Ni Pát Mê Hùm';
export const NAME_COPYING_PHRASES: NameCopyingPhrase[] = [
  ...ROSARY_PHRASES.filter((phrase): phrase is RosaryName => phrase.startsWith('Nam mô ')),
  'Ôm Ma Ni Pát Mê Hùm'
];

export function nameCopyingPhraseForLocale(phrase: NameCopyingPhrase, locale: 'vi' | 'en' = 'vi'): string {
  if (locale !== 'en') return phrase;
  if (phrase === 'Ôm Ma Ni Pát Mê Hùm') return 'Om Mani Padme Hum';
  return ROSARY_PHRASE_EN[phrase] ?? phrase;
}

export function nameCopyingChoiceId(phrase: NameCopyingPhrase): string {
  return phrase.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-');
}

export function matchesNameCopyingPhrase(line: string, phrase: NameCopyingPhrase, locale?: 'vi' | 'en'): boolean {
  const normalize = (text: string, lang: 'vi' | 'en') =>
    text.normalize('NFC').trim().replace(/\s+/gu, ' ').toLocaleUpperCase(lang === 'en' ? 'en-US' : 'vi-VN');
  if (locale === 'vi') return normalize(line, 'vi') === normalize(phrase, 'vi');
  if (locale === 'en') return normalize(line, 'en') === normalize(nameCopyingPhraseForLocale(phrase, 'en'), 'en');
  return normalize(line, 'vi') === normalize(phrase, 'vi')
    || normalize(line, 'en') === normalize(nameCopyingPhraseForLocale(phrase, 'en'), 'en');
}

function foldVietnameseWord(word: string): string {
  return word.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/gu, 'd').toLowerCase();
}

/**
 * Khớp từ đã chốt với danh hiệu mẫu; giữ nguyên âm tiết đang nhập để bộ gõ
 * Telex/VNI còn hoàn thiện dấu. Từ cuối chỉ tự chốt khi đủ đúng dấu và thanh,
 * hoặc khi người dùng xác nhận bằng khoảng trắng/Enter/Tab/blur.
 */
export function reconcileNameCopyingInput(
  phrase: NameCopyingPhrase,
  incoming: string,
  commit = false,
  locale: 'vi' | 'en' = 'vi'
): string {
  if (!incoming.trim()) return incoming;

  const upperLocale = locale === 'en' ? 'en-US' : 'vi-VN';
  const targetPhrase = nameCopyingPhraseForLocale(phrase, locale);
  const targetWords = targetPhrase.normalize('NFC').trim().split(/\s+/u).map((w) => w.toLocaleUpperCase(upperLocale));
  const hasTrailingSpace = /\s$/u.test(incoming);
  const trimmedStart = incoming.trimStart();
  const leadingSpace = incoming.slice(0, incoming.length - trimmedStart.length);
  const tokens = trimmedStart.trimEnd().split(/(\s+)/u);

  let wordIdx = 0;
  const wordCount = Math.ceil(tokens.length / 2);

  const rebuilt = tokens.map((token, tokenIdx) => {
    if (tokenIdx % 2 === 1) return token; // whitespace separator
    const idx = wordIdx++;
    const targetWord = targetWords[idx];
    if (!targetWord) return token;
    const isLastTypedWord = idx === wordCount - 1;
    const isCompletedWord = !isLastTypedWord || hasTrailingSpace || commit;
    if (foldVietnameseWord(token) !== foldVietnameseWord(targetWord)) return token;
    const exactFinalWord = isLastTypedWord && idx === targetWords.length - 1
      && token.normalize('NFC').toLocaleUpperCase(upperLocale) === targetWord;
    if (isCompletedWord || exactFinalWord) {
      return targetWord;
    }
    return token;
  });

  const joined = leadingSpace + rebuilt.join('');
  // Trim trailing space once the complete phrase is matched so validation triggers cleanly.
  if (hasTrailingSpace) {
    if (wordCount === targetWords.length && matchesNameCopyingPhrase(joined, phrase, locale)) {
      return targetWords.join(' ');
    }
    return `${joined} `;
  }
  return joined;
}

export function isNameCopyingNextKey(key: string, keyCode?: number): boolean {
  return key === 'Enter' || key === 'Tab' || keyCode === 13 || keyCode === 9;
}

export interface ShouldAdvanceKeyParams {
  key: string;
  keyCode?: number;
  isComposing?: boolean;
  currentLine?: string;
  target?: NameCopyingPhrase;
  lastAdvanceTime: number;
  now?: number;
  cooldownMs?: number;
}

export function shouldAdvanceNameCopyingKey({
  key,
  keyCode,
  isComposing = false,
  lastAdvanceTime,
  now = Date.now(),
  cooldownMs = 400
}: ShouldAdvanceKeyParams): boolean {
  if (!isNameCopyingNextKey(key, keyCode)) return false;
  if (isComposing) return false;
  if (now - lastAdvanceTime < cooldownMs) return false;
  return true;
}
