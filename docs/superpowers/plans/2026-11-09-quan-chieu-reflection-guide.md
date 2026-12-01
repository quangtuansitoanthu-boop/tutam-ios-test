# Quán Chiếu Thiện Ác & Hướng Dẫn Sám Hối - Tùy Hỷ Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nâng cấp toàn diện giao diện Quán chiếu việc thiện ác trong ngày: bổ sung trang/khối hướng dẫn trang nghiêm ban đầu (tương tự tính năng Chép kinh) tích hợp giáo lý Phật giáo sâu sắc (Phát lồ sám hối, tốc độ tiêu nghiệp khi sám hối bằng Pháp danh/Địa chỉ thật, Tùy hỷ công đức theo Kinh Tứ Thập Nhị Chương mồi ngọn đuốc nhân phước vô lượng, cấu trúc 4 phần của một bài quán chiếu "đủ ý") và bộ đếm từ thời gian thực với ràng buộc tối thiểu 50 từ trước khi chia sẻ đại chúng.

**Architecture:** 
- Tách bạch logic nghiệp vụ thuần túy và từ điển nội dung sang domain/i18n (`src/lib/i18n/reflection-guide.ts` và `src/lib/domain/practice/personal-practice.ts`), có unit test kiểm thử độc lập.
- Tạo component `ReflectionGuide.svelte` kế thừa phong cách thiết kế an tịnh của `CopyingPreparation.svelte`, dùng tokens từ `tokens.css`, hỗ trợ chuyển bước (stepper), đóng mở nội dung và ghi nhớ trạng thái đã đọc vào storage cục bộ.
- Cải tiến `PersonalJournal.svelte`: tích hợp nút mở lại hướng dẫn bất cứ lúc nào, bộ đếm từ thông minh theo thời gian thực (50 từ tối thiểu), hiển thị thanh trạng thái màu hổ phách khi chưa đủ từ và màu xanh thanh tịnh khi đạt chuẩn; vô hiệu hóa nút gửi đại chúng nếu bài viết chưa đủ 50 từ; giữ nguyên 100% cơ chế lưu bản nháp riêng tư `preserveDraft()` và contract chia sẻ `createMindfulPost`.
- Ngân sách D1: 0 HTTP API, 0 D1 queries mới, 0 rows cho giao diện và logic client.

**Tech Stack:** Svelte 5 (Runes `$state`, `$derived`, `$props`), TypeScript 5 (Strict mode), CSS Tokens (`tokens.css`), Vitest.

**Spec:** Yêu cầu từ người dùng ngày 2026-11-09, kết hợp quy chuẩn `getdesign.md`, `tokens.css`, `AGENTS.md` (Mục 3b) và `GEMINI.md` (Mục 4.1).

## Global Constraints

- Không sửa, xóa, ghi đè hoặc gây ảnh hưởng đến thư mục/dự án `tutam-main`.
- Tối ưu tài nguyên: 0 HTTP API requests mới, 0 câu SQL D1 mới, 0 rows mới cho UI.
- Tuân thủ Mobile UX: Safe-area insets (`env(safe-area-inset-*)`), touch target tối thiểu 44×44px, hiển thị tốt ở cả Light Mode và Dark Mode (`data-theme="dark"`), tương thích màn hình 375px và desktop.
- 100% cú pháp Svelte 5 Runes; tuyệt đối không dùng cú pháp Svelte 4 (`export let`, `$:`) trong component mới.
- Không tự ý cài đặt thêm thư viện phụ thuộc bên ngoài (dependencies).
- Đếm từ chuẩn tiếng Việt: Tách từ theo khoảng trắng (`\s+`), hỗ trợ Unicode NFC, không tính khoảng trắng thừa đầu đuôi.

## Review Focus

1. **Chuẩn hóa đếm từ tiếng Việt**: Văn bản có nhiều khoảng trắng thừa, xuống dòng liên tiếp (`\n\n`), ký tự dấu câu dính liền từ -> Hàm đếm từ phải tính chính xác số từ thực tế, không đếm chuỗi rỗng.
2. **Ràng buộc ngưỡng 50 từ**: Người dùng nhập 49 từ -> nút "Gửi đại chúng" phải bị disabled, hiển thị thông báo cần thêm 1 từ để hoàn thiện bài quán chiếu; khi đạt đủ 50 từ -> nút sáng lên và cho phép gửi.
3. **Trải nghiệm lần đầu & Xem lại hướng dẫn**: Lần đầu vào sổ quán chiếu hiển thị trang hướng dẫn trang nghiêm; khi bấm "Tôi đã hiểu" thì ghi nhớ trạng thái; nút "📖 Hướng dẫn" ở đầu trang luôn cho phép mở lại xem bất cứ lúc nào.
4. **Bảo toàn bản nháp (Anti-loss)**: Khi chuyển giữa màn hình hướng dẫn và màn hình viết sổ, hoặc chuyển ngày -> bản nháp đang gõ dở không bị mất (`preserveDraft()` hoạt động trơn tru).
5. **Giao diện Responsive & Dark Mode**: Bố cục trên màn hình nhỏ (375px) không bị tràn ngang, các thẻ trích dẫn và ô nhập co giãn hài hòa, màu chữ và nền tương phản rõ ràng theo tokens.

---

### Task 1: Domain & i18n — Bộ Đếm Từ & Nội Dung Hướng Dẫn Giáo Lý

**Files:**
- Create: `src/lib/i18n/reflection-guide.ts`
- Modify: `src/lib/domain/practice/personal-practice.ts`
- Modify: `src/lib/i18n/personal-practice-copy.ts`
- Test: `tests/unit/practice/reflection-word-count.test.ts`

**Interfaces:**
- Produces:
  - `countReflectionWords(text: string): number` trong `src/lib/domain/practice/personal-practice.ts`
  - `REFLECTION_MINIMUM_WORDS = 50`
  - `REFLECTION_GUIDE_SECTIONS` trong `src/lib/i18n/reflection-guide.ts` chứa đầy đủ 4 phần:
    1. Phát Lồ Sám Hối & ý nghĩa tiêu nghiệp trước đại chúng; tốc độ tiêu nghiệp khi sám hối bằng Pháp danh thật & Địa chỉ thật cụ thể.
    2. Tùy Hỷ Công Đức & dụ ngôn Ngọn Đuốc Mồi Lửa trong Kinh Tứ Thập Nhị Chương (Chương 10) nhân phước vô lượng.
    3. Cấu trúc bài Quán chiếu "Đủ ý" (4 phần cho Sám hối, 3 phần cho Việc thiện kèm ví dụ mẫu).
    4. Tự nguyện & Bảo mật dữ liệu trên thiết bị.

- [ ] **Step 1: Viết test thất bại cho hàm đếm từ `countReflectionWords`**

Tạo file `tests/unit/practice/reflection-word-count.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { countReflectionWords, REFLECTION_MINIMUM_WORDS } from '$lib/domain/practice/personal-practice';

describe('countReflectionWords', () => {
  it('returns 0 for empty or whitespace-only strings', () => {
    expect(countReflectionWords('')).toBe(0);
    expect(countReflectionWords('   \n\t  ')).toBe(0);
  });

  it('counts words accurately across spaces, tabs, and newlines', () => {
    const text = 'Hôm nay con quán chiếu lại ba nghiệp Thân Khẩu Ý';
    expect(countReflectionWords(text)).toBe(10);
  });

  it('handles multiple consecutive spaces and punctuation gracefully', () => {
    const text = '  Nam   Mô   A   Di   Đà   Phật!  \n\n  Nguyện   an lành.  ';
    expect(countReflectionWords(text)).toBe(8);
  });

  it('verifies standard minimum threshold is 50 words', () => {
    expect(REFLECTION_MINIMUM_WORDS).toBe(50);
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận test FAIL**

Chạy: `npx vitest run tests/unit/practice/reflection-word-count.test.ts`  
Kỳ vọng: FAIL vì `countReflectionWords` và `REFLECTION_MINIMUM_WORDS` chưa được định nghĩa.

- [ ] **Step 3: Triển khai `countReflectionWords` và `REFLECTION_MINIMUM_WORDS` trong `src/lib/domain/practice/personal-practice.ts`**

```typescript
export const REFLECTION_MINIMUM_WORDS = 50;

export function countReflectionWords(text: string): number {
  if (typeof text !== 'string') return 0;
  const trimmed = text.normalize('NFC').trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/u).filter(Boolean).length;
}
```

- [ ] **Step 4: Tạo file dữ liệu song ngữ `src/lib/i18n/reflection-guide.ts`**

Định nghĩa cấu trúc dữ liệu cho trang hướng dẫn với đầy đủ các trích dẫn kinh điển, lời dạy của chư Phật, chư Tổ, phân tích chi tiết về Pháp danh thật / Địa chỉ thật và cấu trúc bài quán chiếu "đủ ý".

- [ ] **Step 5: Bổ sung các thông báo mới vào `src/lib/i18n/personal-practice-copy.ts`**

Bổ sung: `guideTitle`, `openGuide`, `closeGuide`, `wordsCount`, `wordsMinimumHint`, `wordsReached`, `nameTipPhapDanh`.

- [ ] **Step 6: Chạy test để xác nhận PASS**

Chạy: `npx vitest run tests/unit/practice/reflection-word-count.test.ts`  
Kỳ vọng: PASS 100%.

---

### Task 2: Component UI — `ReflectionGuide.svelte` (Trang Hướng Dẫn Quán Chiếu Trang Nghiêm)

**Files:**
- Create: `src/lib/components/practice/personal/ReflectionGuide.svelte`
- Test: `tests/unit/practice/reflection-guide.test.ts`

**Interfaces:**
- Consumes:
  - `REFLECTION_GUIDE_SECTIONS` từ `$lib/i18n/reflection-guide`
  - `getLocaleContext` từ `$lib/stores/locale.svelte`
- Props:
  - `onDismiss?: () => void` (sự kiện khi người dùng bấm "Tôi đã đọc, Tiếp tục quán chiếu")
  - `embedded?: boolean` (chế độ nhúng xem lại bên trong sổ quán chiếu hoặc màn hình độc lập)

- [ ] **Step 1: Viết test cho component `ReflectionGuide`**

Tạo `tests/unit/practice/reflection-guide.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { REFLECTION_GUIDE_SECTIONS } from '$lib/i18n/reflection-guide';

describe('Reflection Guide Content', () => {
  it('contains sections for repentance, rejoicing in merit, 4-part structure, and privacy', () => {
    expect(REFLECTION_GUIDE_SECTIONS.vi.length).toBeGreaterThanOrEqual(4);
    const titles = REFLECTION_GUIDE_SECTIONS.vi.map(s => s.title);
    expect(titles.some(t => t.includes('Sám Hối') || t.includes('Phát Lồ'))).toBe(true);
    expect(titles.some(t => t.includes('Tùy Hỷ') || t.includes('Đuốc'))).toBe(true);
    expect(titles.some(t => t.includes('Cấu Trúc') || t.includes('Đủ Ý'))).toBe(true);
  });

  it('contains specific guidance about true Dharma name and true address', () => {
    const allText = JSON.stringify(REFLECTION_GUIDE_SECTIONS.vi);
    expect(allText).toContain('pháp danh thật');
    expect(allText).toContain('địa chỉ thật');
  });

  it('contains scripture quotation from Kinh Tứ Thập Nhị Chương', () => {
    const allText = JSON.stringify(REFLECTION_GUIDE_SECTIONS.vi);
    expect(allText).toContain('Tứ Thập Nhị Chương');
    expect(allText).toContain('ngọn đuốc');
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận test PASS cho content**

Chạy: `npx vitest run tests/unit/practice/reflection-guide.test.ts`  
Kỳ vọng: PASS.

- [ ] **Step 3: Triển khai `ReflectionGuide.svelte`**

Xây dựng giao diện trang nghiêm theo `CopyingPreparation.svelte`:
- Stepper 3 bước: `1. Chuẩn bị & Hướng dẫn` -> `2. Quán chiếu Thân-Khẩu-Ý` -> `3. Lưu trữ & Tùy duyên chia sẻ`.
- Khối trích dẫn lời Phật dạy trong thẻ parchment sang trọng, font `var(--font-reader)`.
- 4 phần hướng dẫn chi tiết dạng thẻ trực quan (card/accordion có thể bấm thu gọn/mở rộng).
- Hộp ví dụ minh họa trực quan: Bài mẫu Sám hối (4 ý) và Bài mẫu Việc thiện lành (3 ý).
- Nút CTA `[Tôi đã hiểu, Tiếp tục quán chiếu →]` cùng checkbox `[x] Đã hiểu hướng dẫn này (lần sau mở thẳng vào sổ)`.
- Sử dụng toàn bộ token chuẩn từ `tokens.css` (`--bg`, `--card`, `--gold`, `--gold-light`, `--border`, `--font-reader`, `--font-app`).

---

### Task 3: Component UI — Nâng Cấp `PersonalJournal.svelte` (Bộ Đếm Từ & Tích Hợp Hướng Dẫn)

**Files:**
- Modify: `src/lib/components/practice/personal/PersonalJournal.svelte`
- Test: `tests/unit/practice/personal-journal-word-limit.test.ts`

**Interfaces:**
- Consumes:
  - `countReflectionWords`, `REFLECTION_MINIMUM_WORDS` từ `$lib/domain/practice/personal-practice`
  - `ReflectionGuide` từ `./ReflectionGuide.svelte`
  - `personalPracticeCopy` từ `$lib/i18n/personal-practice-copy`

- [ ] **Step 1: Viết test kiểm tra logic điều kiện chia sẻ với ngưỡng 50 từ**

Tạo `tests/unit/practice/personal-journal-word-limit.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { countReflectionWords, REFLECTION_MINIMUM_WORDS } from '$lib/domain/practice/personal-practice';

describe('Personal Journal Validation Logic', () => {
  it('rejects public share if content has fewer than 50 words', () => {
    const shortContent = 'Hôm nay con nóng giận với bạn đồng nghiệp.';
    const words = countReflectionWords(shortContent);
    expect(words).toBeLessThan(REFLECTION_MINIMUM_WORDS);
    const canShare = words >= REFLECTION_MINIMUM_WORDS;
    expect(canShare).toBe(false);
  });

  it('allows public share when content reaches 50 words or more', () => {
    const fullContent = 'Trưa nay trong bữa cơm gia đình, vì công việc áp lực nên con đã không kiềm chế được cơn giận, lớn tiếng gắt gỏng với mẹ khiến mẹ buồn lòng. Con nhận thấy đây là khẩu nghiệp do tâm sân và thiếu chánh niệm. Con xin chí thành phát lồ sám hối trước Tam Bảo và đại chúng, nguyện từ nay thực tập ái ngữ, giữ tâm nhu hòa.';
    const words = countReflectionWords(fullContent);
    expect(words).toBeGreaterThanOrEqual(REFLECTION_MINIMUM_WORDS);
    const canShare = words >= REFLECTION_MINIMUM_WORDS;
    expect(canShare).toBe(true);
  });
});
```

- [ ] **Step 2: Chạy test xác nhận PASS**

Chạy: `npx vitest run tests/unit/practice/personal-journal-word-limit.test.ts`

- [ ] **Step 3: Cập nhật `PersonalJournal.svelte`**

1. Thêm state quản lý hiển thị hướng dẫn:
   - `let showGuide = $state(false);`
   - Khởi tạo trong `onMount`: kiểm tra `localStorage.getItem('tt_reflection_guide_seen_v1') !== '1'`. Nếu chưa xem -> `showGuide = true`.
2. Thêm thanh điều khiển trên cùng:
   - Nút `[📖 Hướng dẫn quán chiếu]` để bật/tắt trang hướng dẫn bất cứ lúc nào.
3. Tích hợp bộ đếm từ thời gian thực:
   - `const repentanceWords = $derived(countReflectionWords(repentance));`
   - `const goodDeedsWords = $derived(countReflectionWords(goodDeeds));`
   - Hiển thị thanh đếm từ ngay dưới mỗi ô textarea:
     - Dưới 50 từ: Hiển thị biểu tượng ⚠️ cùng thanh tiến trình màu vàng sa-frăng: `Đã nhập: ${count} / 50 từ (Cần thêm ${50 - count} từ để ghi rõ bối cảnh & lời nguyện)`.
     - Từ 50 từ trở lên: Hiển thị biểu tượng ✓ màu xanh thanh tịnh: `Đã nhập: ${count} từ (Đạt tiêu chuẩn quán chiếu sâu sắc)`.
4. Ràng buộc nút bấm:
   - Nút "Gửi cộng đồng sám hối": `disabled={(!onShare && !onSignIn) || busy || repentanceWords < REFLECTION_MINIMUM_WORDS}`
   - Nút "Chia sẻ việc lành": `disabled={(!onShare && !onSignIn) || busy || goodDeedsWords < REFLECTION_MINIMUM_WORDS}`
   - Nút "Lưu riêng tư": Cho phép lưu bất cứ lúc nào khi có nội dung để không làm mất bản ghi của người dùng.
5. Cập nhật gợi ý danh xưng:
   - Thêm text gợi ý ấm áp: *"Có thể dùng Biệt danh ẩn danh, hoặc ghi rõ Pháp danh thật & Địa chỉ thật để tăng tốc độ tiêu trừ nghiệp chướng"*.

---

### Task 4: Kiểm Thử Toàn Diện & Verification Gate

**Files:**
- Run gate check và mobile sync

- [ ] **Step 1: Chạy kiểm tra kiểu dữ liệu (TypeScript & Svelte)**

Chạy: `npm run check`  
Kỳ vọng: Không có lỗi TypeScript, Svelte check pass 100%.

- [ ] **Step 2: Chạy unit test suite**

Chạy: `npm run test:unit`  
Kỳ vọng: Toàn bộ test unit pass 100%.

- [ ] **Step 3: Chạy build web để xác minh SSR và bundle**

Chạy: `npm run build`  
Kỳ vọng: Build thành công không có cảnh báo nghiêm trọng.

- [ ] **Step 4: Đồng bộ Native Android & iOS theo quy tắc Rule 0.12 / 5.6**

Chạy: `npm run build:mobile`  
Kỳ vọng: Đồng bộ toàn bộ mã nguồn web đã nâng cấp vào thư mục native `android/app/src/main/assets/public/` và `ios/App/App/public/`.

- [ ] **Step 5: Cập nhật Session Log**

Ghi nhận kết quả thực thi, bằng chứng kiểm thử thành công vào `docs/session-logs/2026-11-09_07-48-00_quan-chieu-ui-research.txt`.

---
