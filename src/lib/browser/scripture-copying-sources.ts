import type { CopyBook, CopyBookId } from '$lib/domain/practice/scripture-copying';
import type { CopyEdition } from './scripture-copying-book-runs';

const legacyDiaTangVersion = 'nfc-v1-9200da84a127a286b52e';
/** Keep unrelated sutras and legacy text out of the selected current book chunk. */
export async function loadCopyBook(id: CopyBookId, version?: string, locale: 'vi' | 'en' = 'vi'): Promise<CopyBook | undefined> {
  const useEnglish = version !== undefined ? version.startsWith('en-') : locale === 'en';
  const sources = useEnglish
    ? {
        'dia-tang': () => import('$lib/data/scripture-copying/dia-tang-en.json'),
        'phap-hoa': () => import('$lib/data/scripture-copying/phap-hoa-en.json'),
        'lang-nghiem': () => import('$lib/data/scripture-copying/lang-nghiem-en.json'),
        'duoc-su': () => import('$lib/data/scripture-copying/duoc-su-en.json'),
      }
    : {
        'dia-tang': () => import('$lib/data/scripture-copying/dia-tang.json'),
        'phap-hoa': () => import('$lib/data/scripture-copying/phap-hoa.json'),
        'lang-nghiem': () => import('$lib/data/scripture-copying/lang-nghiem.json'),
        'duoc-su': () => import('$lib/data/scripture-copying/duoc-su.json'),
      };
  const book = !useEnglish && id === 'dia-tang' && version === legacyDiaTangVersion
    ? (await import('$lib/data/scripture-copying/dia-tang-legacy.json')).default
    : (await sources[id]()).default;
  return version === undefined || book.version === version ? book : undefined;
}
/** Selection needs old keys only; fetch the legacy source only if it is selected. */
export function copyBookEditionKeys(current: CopyBook): CopyEdition[] {
  return current.id === 'dia-tang' && !current.version.startsWith('en-')
    ? [current, { id: current.id, version: legacyDiaTangVersion,
        chapters: current.chapters.map(({ number }) => ({ number })) }]
    : [current];
}
