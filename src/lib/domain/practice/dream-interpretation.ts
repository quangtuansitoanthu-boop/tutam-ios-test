import symbols from '$lib/data/dream-symbols.json';
import { matchesVietnameseSearch, removeVietnameseDiacritics } from '$lib/utils/vietnamese-search';

export interface DreamScenario {
  title: string;
  paragraphs: string[];
}

export interface DreamScripture {
  title: string;
  source: string;
  paragraphs: string[];
  quotation?: boolean;
}

export interface DreamEntry {
  id: string;
  category: string;
  title: string;
  keywords: string[];
  short: string;
  overview: string[];
  scenarioGroups: { title: string; items: DreamScenario[] }[];
  buddhist: string[];
  advice: string[];
  scripture?: DreamScripture[];
}

export const DREAM_TOPICS = [
  { id: 'nguoi-da-khuat', title: 'Mơ về người đã khuất', titleEn: 'Those who have passed', icon: 'candle' },
  { id: 'tam-linh', title: 'Mơ về tâm linh', titleEn: 'Spiritual dreams', icon: 'lotus' },
  { id: 'con-vat', title: 'Mơ thấy con vật', titleEn: 'Animals', icon: 'paw' },
  { id: 'diem-bao', title: 'Điềm báo & Hiện tượng', titleEn: 'Signs & Experiences', icon: 'sparkles' },
  { id: 'tien-bac', title: 'Tiền bạc & Tài sản', titleEn: 'Money & Possessions', icon: 'wallet' },
  { id: 'co-the', title: 'Cơ thể & Sinh nở', titleEn: 'Body & Birth', icon: 'heart' },
  { id: 'thien-nhien', title: 'Thiên nhiên & Cây cối', titleEn: 'Nature & Plants', icon: 'leaf' },
  { id: 'su-viec', title: 'Sự việc & Tình huống', titleEn: 'Events & Situations', icon: 'compass' },
  { id: 'nguoi', title: 'Mơ thấy người', titleEn: 'People', icon: 'users' },
  { id: 'tinh-yeu', title: 'Tình yêu & Hôn nhân', titleEn: 'Love & Marriage', icon: 'rings' },
] as const;

// Đã đối chiếu Phẩm 6/7 của bản kinh trong kho nội dung. Các đoạn dưới là diễn ý.
const deceasedScripture: DreamScripture[] = [
  {
    title: 'Phẩm 6 — Như Lai Tán Thán · Diễn ý',
    source: 'KINH ĐỊA TẠNG BỒ TÁT BỔN NGUYỆN · HT. Thích Trí Tịnh Việt dịch',
    quotation: false,
    paragraphs: [
      'Trong đoạn nói với Bồ Tát Phổ Quảng, kinh có nhắc đến chuyện nằm mộng thấy quỷ thần hoặc người thân quá vãng hiện về với dáng vẻ buồn khổ, sợ sệt. Lời Phật dạy không nhằm làm người ở lại hoang mang, mà chỉ rõ con đường thiết thực nhất để giúp quyến thuộc là phát tâm làm phước rồi hồi hướng công đức cho họ.',
      'Kinh khuyên người nhà đối trước tôn tượng chư Phật, chư Bồ Tát, giữ lòng chí thành tự tụng hoặc thỉnh người tụng Kinh Địa Tạng đủ ba biến hay bảy biến. Đây là lời tóm lược theo tinh thần đoạn kinh ấy để bạn có chỗ nương tựa thực hành, chứ không nên vì một giấc mộng buồn mà vội đoán định cảnh giới của người đã khuất.',
    ],
  },
  {
    title: 'Phẩm 7 — Lợi Ích Kẻ Còn Người Mất · Diễn ý',
    source: 'KINH ĐỊA TẠNG BỒ TÁT BỔN NGUYỆN · HT. Thích Trí Tịnh Việt dịch',
    quotation: false,
    paragraphs: [
      'Phẩm kinh này khuyên thân quyến vì người mới mất mà siêng tạo phước lành, nhất là trong vòng bốn mươi chín ngày. Cốt lõi lời dạy đặt ở tấm lòng hiếu kính, giữ nếp sống thiện lành và làm những việc lợi ích thiết thực để cả người mất lẫn người đang sống đều được an ổn.',
      'Kinh dùng hình ảnh bảy phần công đức để nhắc giá trị của sự tu tạo: người đã khuất nhận được một phần, sáu phần còn lại quay về chính người phát tâm làm lành. Việc tụng kinh, niệm Phật, bố thí hay cúng dường đều tùy theo hoàn cảnh mà làm bằng tâm thành — còn thời hạn bốn mươi chín ngày là dịp nhắc nhớ tưởng niệm và vun bồi phước đức, không phải cứ hễ mơ thấy là điềm báo chẳng lành.',
    ],
  },
];

const deceasedScriptureEn: DreamScripture[] = [
  {
    title: 'Chapter 6 — The Tathagata’s Praises · Paraphrase',
    source: 'KSITIGARBHA BODHISATTVA PURVAPRANIDHANA SUTRA · Paraphrased from Ven. Thich Tri Tinh’s Vietnamese translation',
    quotation: false,
    paragraphs: [
      'In the passage addressed to Bodhisattva Samantabhadra, the sutra mentions dreaming of spirits or departed relatives appearing sorrowful or frightened. The Buddha’s teaching is not meant to frighten those who remain, but to point out the most practical way to help departed loved ones: cultivate wholesome deeds and dedicate the merit to them.',
      'The sutra encourages family members to stand before the images of the Buddhas and Bodhisattvas with a sincere heart and recite — or invite others to recite — the Ksitigarbha Sutra three or seven times. This summary follows the spirit of that passage to offer a steady practice, rather than judging a departed loved one’s realm from a single sad dream.',
    ],
  },
  {
    title: 'Chapter 7 — Benefiting the Living and the Departed · Paraphrase',
    source: 'KSITIGARBHA BODHISATTVA PURVAPRANIDHANA SUTRA · Paraphrased from Ven. Thich Tri Tinh’s Vietnamese translation',
    quotation: false,
    paragraphs: [
      'This chapter encourages relatives of the newly departed to diligently cultivate wholesome deeds, especially during the forty-nine days after passing. The heart of the teaching lies in filial respect, living virtuously, and doing practical good so that both the departed and the living find peace.',
      'The sutra uses the image of seven parts of merit to highlight the value of practice: the departed receives one part, while six parts return to the one who generates wholesome deeds. Reciting sutras, chanting the Buddha’s name, giving, or making offerings may be done according to one’s means with sincerity — and the forty-nine-day period is a reminder to honor memory and nurture merit, not a sign that every dream is an ill omen.',
    ],
  },
];

export const DREAM_ENTRIES: readonly DreamEntry[] = (symbols as DreamEntry[]).map(entry =>
  entry.category === 'nguoi-da-khuat' || entry.id === 'ban-tho'
    ? { ...entry, scripture: deceasedScripture }
    : entry,
);

export const DREAM_ENTRY_COUNT = DREAM_ENTRIES.length;

const entriesById = new Map(DREAM_ENTRIES.map(entry => [entry.id, entry]));

let dreamEntriesEnCache: readonly DreamEntry[] | null = null;
let dreamEntriesEnPromise: Promise<readonly DreamEntry[]> | null = null;

export async function loadDreamEntriesEn(): Promise<readonly DreamEntry[]> {
  if (dreamEntriesEnCache) return dreamEntriesEnCache;
  if (!dreamEntriesEnPromise) {
    dreamEntriesEnPromise = import('$lib/data/dream-symbols-en.json').then((mod) => {
      const raw = (mod.default ?? mod) as readonly DreamEntry[];
      dreamEntriesEnCache = raw.map((entry) =>
        entry.category === 'nguoi-da-khuat' || entry.id === 'ban-tho'
          ? { ...entry, scripture: deceasedScriptureEn }
          : entry,
      );
      return dreamEntriesEnCache;
    });
  }
  return dreamEntriesEnPromise;
}

export const POPULAR_DREAM_IDS = [
  'nguoi-mat',
  'ran-bi-can',
  'rung-rang',
  'mo-thay-tien',
  'vo-guong',
  'phat-bo-tat',
  'nuoc-lua',
  'dam-cuoi',
  'gap-ma',
  'cho',
] as const;

export function getDreamEntry(id: string, entries: readonly DreamEntry[] = DREAM_ENTRIES): DreamEntry | undefined {
  if (entries === DREAM_ENTRIES) return entriesById.get(id);
  return entries.find(entry => entry.id === id);
}

/** Trả về tối đa `limit` giấc mơ tiêu biểu cho danh sách tra cứu nhiều mặc định. */
export function getPopularDreamEntries(limit = 10, entries: readonly DreamEntry[] = DREAM_ENTRIES): DreamEntry[] {
  const map = entries === DREAM_ENTRIES ? entriesById : new Map(entries.map(entry => [entry.id, entry]));
  const picked: DreamEntry[] = [];
  const seen = new Set<string>();
  for (const id of POPULAR_DREAM_IDS) {
    const entry = map.get(id);
    if (entry && !seen.has(entry.id)) {
      picked.push(entry);
      seen.add(entry.id);
      if (picked.length >= limit) return picked;
    }
  }
  for (const entry of entries) {
    if (!seen.has(entry.id)) {
      picked.push(entry);
      seen.add(entry.id);
      if (picked.length >= limit) break;
    }
  }
  return picked;
}

export function filterDreamEntries(query: string, category = 'all', entries: readonly DreamEntry[] = DREAM_ENTRIES): DreamEntry[] {
  const normalizePhrase = (value: string) => removeVietnameseDiacritics(value).replace(/\s+/g, ' ');
  const phrase = normalizePhrase(query);
  const rank = (entry: DreamEntry): number => {
    if (!phrase) return 0;
    if (normalizePhrase(entry.title).includes(phrase)) return 2;
    return Number(entry.keywords.some(keyword => normalizePhrase(keyword) === phrase)
      || entry.scenarioGroups.some(group => group.items.some(scenario => normalizePhrase(scenario.title) === phrase)));
  };
  return entries.filter(entry =>
    (category === 'all' || entry.category === category)
    && matchesVietnameseSearch([
      entry.title, entry.short, ...entry.keywords,
      ...entry.scenarioGroups.flatMap(group => group.items.map(scenario => scenario.title)),
    ], query),
  ).sort((left, right) => rank(right) - rank(left));
}
