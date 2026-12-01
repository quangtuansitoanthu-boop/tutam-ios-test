import diaTang from '../../data/scripture-copying/dia-tang.json';
import diaTangLegacy from '../../data/scripture-copying/dia-tang-legacy.json';
import diaTangEn from '../../data/scripture-copying/dia-tang-en.json';
import phapHoa from '../../data/scripture-copying/phap-hoa.json';
import phapHoaEn from '../../data/scripture-copying/phap-hoa-en.json';
import langNghiem from '../../data/scripture-copying/lang-nghiem.json';
import langNghiemEn from '../../data/scripture-copying/lang-nghiem-en.json';
import duocSu from '../../data/scripture-copying/duoc-su.json';
import duocSuEn from '../../data/scripture-copying/duoc-su-en.json';
import type { CopyBook } from './scripture-copying';

const viEditions: CopyBook[] = [diaTang, diaTangLegacy, phapHoa, langNghiem, duocSu];
const enEditions: CopyBook[] = [diaTangEn, phapHoaEn, langNghiemEn, duocSuEn];
const allEditions: CopyBook[] = [...viEditions, ...enEditions];

/** Current edition first; old drafts always resolve by their immutable version. */
export function getCopyBookEditions(id: string, locale: 'vi' | 'en' = 'vi'): CopyBook[] {
  const pool = locale === 'en' ? enEditions : viEditions;
  return pool.filter((book, index) => book.id === id && pool.findIndex(other => other.id === id && other.version === book.version) === index);
}
export function getCopyBook(id: string, version?: string, locale: 'vi' | 'en' = 'vi'): CopyBook | undefined {
  if (version !== undefined) return allEditions.find(book => book.id === id && book.version === version);
  return getCopyBookEditions(id, locale)[0];
}
