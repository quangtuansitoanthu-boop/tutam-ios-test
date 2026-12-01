import type { KeoKind, MocLuanScopeId } from '$lib/domain/practice/divination';

interface DivinationShortcutCopy {
  title: readonly [string, string];
  activity: string;
  count: string;
}

export interface QuanAmUiCopy {
  pageTitle: string;
  prayerSummary: string;
  collapse: string;
  expand: string;
  prayerChant: string;
  dailyVowNote: string;
  topicLabel: string;
  topics: Record<string, string>;
  customNoteLabel: string;
  optionalTag: string;
  customNotePlaceholder: string;
  dailyGuardBeforeTopic: string;
  dailyGuardMid: (stickNumber: number) => string;
  dailyGuardAfter: string;
  dailyGuardViewBtn: string;
  shakingCaption: string;
  idleCaptionBefore: string;
  idleCaptionCount: string;
  idleCaptionAfter: string;
  shakeBtn: string;
  shakingBtn: string;
  alreadyDrawnBtn: string;
  keoBadge: string;
  stickTitle: (id: number) => string;
  keoSub: string;
  keoRoundsAria: string;
  roundLabel: (idx: number) => string;
  keoShort: (kind: KeoKind) => string;
  keoLabel: (kind: KeoKind) => string;
  tossingCoins: string;
  keoNeedsRedrawPrefix: string;
  keoNeedsRedrawWord: string;
  keoNeedsRedrawMid: string;
  keoNeedsRedrawAction: string;
  keoNeedsRedrawSuffix: string;
  keoApprovedPrefix: string;
  keoApprovedWord: string;
  keoApprovedSuffix: string;
  keoRoundResult: (round: number) => string;
  keoPromptFirst: string;
  redrawBtn: string;
  referenceStickBtn: (id: number) => string;
  tossingBtn: string;
  tossBtn: (round: number) => string;
  resultTitle: (id: number, title: string) => string;
  historyTitle: (id: number, title: string) => string;
  topicMetaLabel: string;
  phoneticSummary: string;
  matchedTopicHeading: (topic: string) => string;
  analysisHeading: string;
  ancientCommentLabel: string;
  storySummary: (story: string) => string;
  storyLabel: string;
  omenLabel: string;
  aspectsHeading: string;
  cultivationHeading: string;
  drawAnotherBtn: string;
  historyPanelTitle: string;
}

export interface MocLuanUiCopy {
  pageTitle: string;
  stepperAria: string;
  step1: string;
  step2: string;
  step3: string;
  ritualSec1: string;
  ritualSec2: string;
  ritualPostureKneel: string;
  ritualSec3: string;
  petitionLabel: string;
  petitionOptional: string;
  petitionPlaceholder: string;
  ritualSec4: string;
  ritualPostureChant: string;
  chantCountBtn: (count: number) => string;
  resetBtn: string;
  ritualPostureBow: string;
  confirmCheckboxText: string;
  confirmProceedBtn: string;
  rollEyebrow: string;
  rollTitle: string;
  castingInstruction: string;
  roundLabel: (r: number) => string;
  wheelsMeta: string;
  totalLabel: (total: number) => string;
  wheelName: (idx: number) => string;
  wheelEmpty: string;
  wheelFace: (face: number) => string;
  zeroSumTitle: string;
  zeroSumBodyBefore: string;
  zeroSumSutra: string;
  zeroSumBodyAfter: string;
  redrawBtn: string;
  rollingBtn: (round: number) => string;
  rollBtn: (round: number) => string;
  resultTitle: (paddedId: string) => string;
  historyTitle: (id: number, roundSummary: string) => string;
  scopeBadge: (scopeId: MocLuanScopeId) => string;
  scopeRole: (scopeId: MocLuanScopeId) => string;
  roundChip: (r: number) => string;
  canonQuotationEyebrow: string;
  canonParaphraseEyebrow: string;
  canonSource: (id: number, quotation: boolean) => string;
  topicEchoHeading: string;
  topicGuide: string;
  sec1HeadingBefore: string;
  sec1HeadingNote: string;
  sec2Heading: string;
  guidanceLabel: string;
  sec3Heading: string;
  completionNote: string;
  newRoundBtn: string;
  viewRitualBtn: string;
  historyPanelTitle: string;
}

export interface DivinationGuideUiCopy {
  quanAmEyebrow: string;
  quanAmTitle: string;
  quanAmLead: string;
  quanAmSteps: readonly string[];
  mocLuanEyebrow: string;
  mocLuanTitle: string;
  mocLuanLead: string;
  mocLuanSteps: readonly string[];
}

export interface DivinationUiCopy {
  groupTitle: string;
  hubQuanAmTitle: string;
  hubQuanAmDesc: string;
  hubMocLuanTitle: string;
  hubMocLuanDesc: string;
  homeQuanAm: DivinationShortcutCopy;
  homeMocLuan: DivinationShortcutCopy;
  homeBiorhythm: DivinationShortcutCopy;
  homeDream: DivinationShortcutCopy;
  hubBiorhythmTitle: string;
  hubBiorhythmDesc: string;
  hubDreamTitle: string;
  hubDreamDesc: string;
  backToPractice: string;
  backToHome: string;
  guideBtn: string;
  closeLabel: string;
  understoodBtn: string;
  saveHistoryBtn: string;
  savedHistoryToast: string;
  storageErrorToast: string;
  clearHistoryBtn: string;
  historyEmpty: string;
  historyLocalNote: string;
  clearedHistoryToast: string;
  noTopicChoice: string;
  noTopic: string;
  privateWish: string;
  noNote: string;
  referenceOnly: string;
  phoneticOnly: string;
  vietnameseContentNotice: string;
  oracleStickLanded: (number: number) => string;
  coinFaceUp: string;
  coinFaceDown: string;
  quanAm: QuanAmUiCopy;
  mocLuan: MocLuanUiCopy;
  guide: DivinationGuideUiCopy;
}

const viHome = {
  quanAm: { title: ['Quan Âm', 'Linh Xăm'], activity: 'Xin xăm', count: '100 quẻ' },
  mocLuan: { title: ['Mộc Luân', 'Chiêm Sát'], activity: 'Chiêm sát', count: '189 tướng' },
} as const;

const vi: DivinationUiCopy = {
  groupTitle: 'Cảm ứng tâm linh',
  hubQuanAmTitle: viHome.quanAm.title.join(' '),
  hubQuanAmDesc: 'Xem các công việc thường ngày: xuất hành, đi xa, cầu tài, cầu con…',
  hubMocLuanTitle: viHome.mocLuan.title.join(' '),
  hubMocLuanDesc:
    'Kiểm chứng công phu tu tập, sám hối & soi xét nhân quả ba đời (việc đạo, an cư, bệnh tật, vãng sinh…)',
  homeQuanAm: viHome.quanAm,
  homeMocLuan: viHome.mocLuan,
  homeBiorhythm: { title: ['Nhịp', 'Sinh Học'], activity: 'Chu kỳ', count: '3 đường sóng' },
  homeDream: { title: ['Giải', 'Mộng'], activity: 'Tra cứu', count: '120+ giấc mơ' },
  hubBiorhythmTitle: 'Nhịp Sinh Học',
  hubBiorhythmDesc: 'Khám phá chu kỳ thể chất, tình cảm và trí tuệ theo ngày sinh',
  hubDreamTitle: 'Giải Mộng',
  hubDreamDesc: 'Tra cứu giấc mơ, góc nhìn Phật giáo và lời khuyên an tâm',
  backToPractice: 'Quay lại Tu Tập',
  backToHome: 'Quay lại Trang chủ',
  guideBtn: 'Hướng dẫn',
  closeLabel: 'Đóng',
  understoodBtn: 'Đã hiểu',
  saveHistoryBtn: 'Lưu nhật ký',
  savedHistoryToast: 'Đã lưu vào nhật ký trên thiết bị',
  storageErrorToast: 'Không thể lưu vào bộ nhớ thiết bị.',
  clearHistoryBtn: 'Xóa lịch sử',
  historyEmpty: 'Chưa có lượt gieo nào được lưu trên thiết bị này.',
  historyLocalNote: 'Lịch sử chỉ lưu trên thiết bị này. Gỡ ứng dụng hoặc xóa dữ liệu ứng dụng sẽ mất lịch sử.',
  clearedHistoryToast: 'Đã xóa lịch sử trên thiết bị.',
  noTopicChoice: 'Không chọn sự việc',
  noTopic: 'Không chọn sự việc',
  privateWish: 'Việc tâm nguyện riêng',
  noNote: 'Không ghi chú',
  referenceOnly: 'Kết quả tham khảo, không lưu vào lịch sử.',
  phoneticOnly: 'Bản phiên âm Hán–Việt',
  vietnameseContentNotice: '',
  oracleStickLanded: (number) => `Thẻ xăm số ${number} đã rơi ra.`,
  coinFaceUp: 'Mặt ngửa',
  coinFaceDown: 'Mặt sấp',
  quanAm: {
    pageTitle: 'Quan Âm Linh Xăm · Tu Tập Phật Pháp',
    prayerSummary: 'Lời khấn nguyện & Quy tắc định tâm',
    collapse: 'Thu gọn',
    expand: 'Mở xem',
    prayerChant: 'Nam mô Đại Từ Đại Bi, Tầm Thanh Cứu Khổ Cứu Nạn, Linh Cảm Ứng Quán Thế Âm Bồ Tát (3 lần).',
    dailyVowNote:
      'Mỗi ngày xin 1 việc gì thì chỉ gieo đúng 1 lần; sau khi niệm danh hiệu Đức Quán Thế Âm Bồ Tát (3 lần), tâm phải chí thành xin gia hộ thì kết quả mới ứng nghiệm đúng.',
    topicLabel: 'Chọn 1 việc cần thỉnh ý hôm nay',
    topics: {
      family: 'Gia đạo & Bình an',
      career: 'Công danh & Sự nghiệp',
      wealth: 'Cầu tài & Kinh doanh',
      travel: 'Xuất hành & Đi xa',
      marriage: 'Hôn nhân & Tình duyên',
      children: 'Cầu tự (Cầu con)',
      health: 'Bệnh tật & Sức khỏe',
      lost: 'Tìm người / Vật thất lạc',
      legal: 'Kiện tụng & Tranh chấp',
      practice: 'Hướng tu tập & Tự thân',
      other: 'Việc khác (tự ghi chú)…',
    },
    customNoteLabel: 'Ghi chú việc cần cầu',
    optionalTag: '(không bắt buộc)',
    customNotePlaceholder: 'Ví dụ: Xin hỏi thuận duyên cho việc học tập, công việc mới…',
    dailyGuardBeforeTopic: 'Hôm nay bạn đã xin quẻ cho việc ',
    dailyGuardMid: (stickNumber) => ` (Quẻ số ${stickNumber}). `,
    dailyGuardAfter: 'Mỗi ngày xin 1 việc gì chỉ nên gieo đúng 1 lần để giữ tâm chí thành thanh tịnh.',
    dailyGuardViewBtn: 'Xem lại quẻ đã xin hôm nay →',
    shakingCaption: 'Đang thành tâm lắc ống tre…',
    idleCaptionBefore: 'Sau khi niệm danh hiệu Đức Quán Thế Âm Bồ Tát ',
    idleCaptionCount: '(3 lần)',
    idleCaptionAfter: ', bấm nút dưới để lắc xăm.',
    shakeBtn: 'Thành tâm lắc ống tre',
    shakingBtn: 'Đang lắc ống tre…',
    alreadyDrawnBtn: 'Hôm nay đã gieo cho việc này',
    keoBadge: 'BƯỚC 2 · XIN KEO ÂM DƯƠNG XÁC CHỨNG',
    stickTitle: (id) => `THẺ XĂM SỐ ${id}`,
    keoSub:
      'Tung 2 đồng tiền cổ tối đa (3 lần); cần ít nhất (1 lần Thánh keo) — tức 1 mặt Sấp (Âm) và 1 mặt Ngửa (Dương) — để Bồ Tát chuẩn y quẻ này.',
    keoRoundsAria: 'Kết quả 3 lần xin keo',
    roundLabel: (idx) => `Lần ${idx}`,
    keoShort: (kind) => (kind === 'thanh' ? 'Thánh keo' : kind === 'am' ? 'Âm keo' : 'Tiếu keo'),
    keoLabel: (kind) =>
      kind === 'thanh'
        ? 'Thánh keo (1 Sấp · 1 Ngửa)'
        : kind === 'am'
          ? 'Âm keo (2 Sấp)'
          : 'Tiếu keo (2 Ngửa)',
    tossingCoins: 'Đang tung 2 đồng tiền cổ…',
    keoNeedsRedrawPrefix: 'Cả 3 lần đều chưa có ',
    keoNeedsRedrawWord: 'Thánh keo',
    keoNeedsRedrawMid: ' (0/3). Theo lệ xin xăm, hãy tĩnh tâm bấm ',
    keoNeedsRedrawAction: 'Gieo lại',
    keoNeedsRedrawSuffix: ' từ đầu.',
    keoApprovedPrefix: 'Đã ứng ',
    keoApprovedWord: 'Thánh keo',
    keoApprovedSuffix: ' — đang mở lời giải quẻ…',
    keoRoundResult: (round) => `Kết quả Lần ${round}:`,
    keoPromptFirst: 'Bấm nút dưới để tung 2 đồng tiền (Lần 1 / 3).',
    redrawBtn: 'Gieo lại',
    referenceStickBtn: (id) => `Xem nội dung Quẻ số ${id} để tham khảo (không lưu vào lượt hôm nay)`,
    tossingBtn: 'Đang tung đồng tiền…',
    tossBtn: (round) => `Tung đồng tiền (Lần ${Math.min(3, round)} / 3)`,
    resultTitle: (id, title) => `QUẺ SỐ ${id} — ${title}`,
    historyTitle: (id, title) => `Quẻ số ${id} — ${title}`,
    topicMetaLabel: 'Việc thỉnh ý:',
    phoneticSummary: 'Xem nguyên văn phiên âm Hán – Việt',
    matchedTopicHeading: (topic) => `Đối chiếu việc bạn đã khấn (${topic})`,
    analysisHeading: 'Phân tích mở rộng từ thơ xăm & Lời bàn',
    ancientCommentLabel: 'Lời bàn cổ nhân:',
    storySummary: (story) => `Điển tích cổ & Điềm quẻ ứng (${story})`,
    storyLabel: 'Tích cổ:',
    omenLabel: 'Điềm quẻ ứng:',
    aspectsHeading: 'Chi tiết từng phương diện',
    cultivationHeading: 'Hướng tu tâm & chuyển hóa theo quẻ',
    drawAnotherBtn: 'Gieo quẻ khác',
    historyPanelTitle: 'Lịch sử Quan Âm Linh Xăm (trên máy)',
  },
  mocLuan: {
    pageTitle: 'Mộc Luân Chiêm Sát · Tu Tập Phật Pháp',
    stepperAria: 'Tiến trình Chiêm Luân Tướng Pháp',
    step1: '1. Hành nghi thức',
    step2: '2. Gieo Mộc Luân',
    step3: '3. Kết quả 189',
    ritualSec1: 'I. ĐẢNH LỄ TAM BẢO VÀ ĐỊA TẠNG BỒ TÁT',
    ritualSec2: 'II. QUÁN TƯỞNG CÚNG DƯỜNG',
    ritualPostureKneel: '(Quỳ gối, chắp tay)',
    ritualSec3: 'III. NHẤT TÂM TÁC BẠCH',
    petitionLabel: 'Nội dung sự việc cần thỉnh thị',
    petitionOptional: '(tùy chọn, giúp đối chiếu kết quả)',
    petitionPlaceholder: 'Ghi một sự việc cần chiêm sát…',
    ritualSec4: 'IV. XƯNG NIỆM VÀ THỈNH NGUYỆN',
    ritualPostureChant: '(Quỳ gối, nhất tâm xưng niệm)',
    chantCountBtn: (count) => `Đếm câu niệm (${count}/1.000)`,
    resetBtn: 'Đặt lại',
    ritualPostureBow: '(Hướng về Tôn Tượng Địa Tạng Bồ Tát, chắp tay thành kính)',
    confirmCheckboxText:
      'Tôi xác nhận đã hành lễ, cúng dường, tác bạch, xưng niệm 1.000 câu và đọc lời thỉnh nguyện.',
    confirmProceedBtn: 'Xác nhận xong — Vào gieo Mộc Luân →',
    rollEyebrow: 'BỘ MỘC LUÂN THỨ BA · 6 BÁNH XE GỖ HƯƠNG',
    rollTitle: 'GIEO 3 LẦN CỘNG TỔNG (1 – 189)',
    castingInstruction: '',
    roundLabel: (r) => `Lần ${r}`,
    wheelsMeta: '6 khối Mộc Luân (3 mặt số + 1 mặt trống)',
    totalLabel: (total) => `Tổng: ${total}`,
    wheelName: (idx) => `Luân ${idx}`,
    wheelEmpty: 'Trống (0)',
    wheelFace: (face) => `Mặt số ${face}`,
    zeroSumTitle: 'Tổng 3 lần bằng 0 (Tướng Vô sở hữu):',
    zeroSumBodyBefore: ' Cả 3 lần đều rơi vào 6 mặt trống. Theo ',
    zeroSumSutra: 'Kinh Chiêm Sát',
    zeroSumBodyAfter:
      ', hành giả nên tạm dừng, chí thành sám hối nghiệp chướng và lễ bái Bồ Tát Địa Tạng rồi mới gieo lại lượt mới.',
    redrawBtn: 'Gieo lại',
    rollingBtn: (round) => `Đang gieo 6 thanh gỗ (Lần ${round} / 3)…`,
    rollBtn: (round) => `Gieo 6 Mộc Luân (Lần ${Math.min(3, round)} / 3)`,
    resultTitle: (paddedId) => `TƯỚNG CHIÊM SÁT SỐ ${paddedId}`,
    historyTitle: (id, roundSummary) => `Số ${id}${roundSummary}`,
    scopeBadge: (scopeId) => {
      if (scopeId === 'present_practice') return 'ĐỜI HIỆN TẠI · CÔNG PHU TU TẬP (1 – 49)';
      if (scopeId === 'present_life') return 'ĐỜI HIỆN TẠI · NHÂN DUYÊN & ĐỜI SỐNG (50 – 160)';
      if (scopeId === 'past_life') return 'ĐỜI QUÁ KHỨ (161 – 171)';
      return 'ĐỜI TƯƠNG LAI (172 – 189)';
    },
    scopeRole: (scopeId) => {
      if (scopeId === 'present_practice') return 'Kiểm chứng tín tâm, giới hạnh, thiền định & chánh pháp';
      if (scopeId === 'present_life') return 'Quả báo & sự việc đang diễn ra ở đời hiện tại';
      if (scopeId === 'past_life') return 'Nghiệp nhân và cội nguồn tái sinh từ đời trước';
      return 'Quả báo và hướng chuyển sinh sau khi xả báo thân';
    },
    roundChip: (r) => `Lần ${r}:`,
    canonQuotationEyebrow: 'NGUYÊN VĂN KINH CHIÊM SÁT',
    canonParaphraseEyebrow: 'DIỄN Ý CÂU KINH CHIÊM SÁT',
    canonSource: (id, quotation) =>
      `Kinh Chiêm Sát Thiện Ác Nghiệp Báo · Quyển Thượng · Câu số ${id} / 189${quotation ? ' · Chuyển ngữ: Như Hòa' : ' · Đối chiếu bản Hán T0839'}`,
    topicEchoHeading: 'Đối chiếu với sự việc bạn đã tác bạch',
    topicGuide:
      'Đối chiếu ý chính của câu kinh với đúng việc đã tác bạch. Nếu hai việc khác nhau, hãy đọc kết quả như một lời nhắc tu học chung.',
    sec1HeadingBefore: 'I. Tóm lược lời giảng ',
    sec1HeadingNote: '(HT. Thích Mộng Tham)',
    sec2Heading: 'II. Phân tích chuyên sâu & Ứng dụng tu học',
    guidanceLabel: 'Điều nên giữ & Điều cần thận trọng',
    sec3Heading: 'III. Pháp hành trì, Sám hối & Hoàn mãn',
    completionNote:
      'Sau khi chiêm sát, hãy thành tâm tri ân Tam Bảo và Đức Địa Tạng Bồ Tát. Trở về với chánh niệm, giữ ngũ giới và thực hành thập thiện để chuyển hóa nghiệp duyên.',
    newRoundBtn: 'Gieo lượt mới',
    viewRitualBtn: 'Xem nghi thức',
    historyPanelTitle: 'Lịch sử Mộc Luân Chiêm Sát (trên máy)',
  },
  guide: {
    quanAmEyebrow: 'HƯỚNG DẪN XIN XĂM',
    quanAmTitle: 'QUAN ÂM LINH XĂM (100 QUẺ)',
    quanAmLead:
      'Quan Âm Linh Xăm dùng để thỉnh ý các công việc thường nhật trong đời sống (gia đạo, công danh, cầu tài, xuất hành, hôn nhân, cầu tự, bệnh tật, kiện tụng, tìm vật…).',
    quanAmSteps: [
      'Quy tắc mỗi ngày một việc: Mỗi ngày xin 1 việc gì thì chỉ gieo đúng (1 lần); sau khi niệm danh hiệu Ngài Quán Thế Âm Bồ Tát (3 lần), tâm phải chí thành xin gia hộ thì kết quả mới ứng nghiệm đúng.',
      'Chọn rõ việc & khấn nguyện: Định tâm đúng 1 việc duy nhất trong danh sách, xưng niệm danh hiệu Quán Thế Âm Bồ Tát trước khi lắc ống tre.',
      'Bước 1 — Lắc ống tre: Bấm nút lắc ống tre chậm rãi để rút ngẫu nhiên (1 thẻ quẻ từ 1 đến 100).',
      'Bước 2 — Xin keo âm dương (đủ 3 lần): Tung 2 đồng tiền cổ tối đa (3 lần). Mỗi lần có 1 Sấp 1 Ngửa là Thánh keo. Chỉ cần ít nhất (1 lần Thánh keo) trong 3 lần tung thì quẻ được chuẩn y. Nếu cả 3 lần không được Thánh keo, bấm Gieo lại để lắc quẻ mới.',
      'Đọc giải nghĩa & tu tâm: Đối chiếu thơ xăm, lời bàn, điển tích và phương diện đã chọn; giữ lòng thiện lành, làm việc phước đức để chuyển hóa nhân duyên.',
    ],
    mocLuanEyebrow: 'HƯỚNG DẪN CHIÊM SÁT',
    mocLuanTitle: 'MỘC LUÂN CHIÊM SÁT (189 TƯỚNG)',
    mocLuanLead:
      'Theo Kinh Chiêm Sát Thiện Ác Nghiệp Báo · Quyển Thượng, pháp Mộc Luân Chiêm Sát là phương tiện Đức Địa Tạng Bồ Tát dạy giúp người tu thời Mạt Pháp kiểm chứng tín tâm, sám hối diệt tội và soi xét nhân quả ba đời (1 – 189).',
    mocLuanSteps: [
      'Chuẩn bị & hành nghi thức trước khi gieo: Thực hành đầy đủ nghi thức Chiêm Luân Tướng Pháp: dâng hương cúng nước, đảnh lễ Tam Bảo và Bồ Tát Địa Tạng, đọc kệ và văn quán tưởng cúng dường, tác bạch sự việc cần thỉnh, nhất tâm xưng niệm (1.000 câu) danh hiệu Nam Mô Địa Tạng Bồ Tát Ma Ha Tát, đọc lời thỉnh nguyện rồi tích xác nhận.',
      'Cấu tạo Bộ Mộc Luân Thứ Ba (6 khối gỗ): Mỗi khối gỗ vát 4 mặt gồm 3 mặt khắc số chữ Hán (từ 1–3 trên Luân 1 đến 16–18 trên Luân 6) và 1 mặt trống giá trị (0).',
      'Gieo 3 lần cộng tổng (0 – 189): Tổng 3 lần bằng 0 là tướng Vô sở hữu — kinh khuyên tạm dừng, chí thành sám hối rồi gieo lại. Từ 1 – 160 xét việc đời hiện tại (nhóm 1–49 xét công phu tu tập; 50–160 xét nhân duyên đời sống); từ 161 – 171 soi gốc đời quá khứ; từ 172 – 189 soi hướng chuyển sinh đời tương lai.',
    ],
  },
};

const enHome = {
  quanAm: { title: ['Guan Yin', 'Oracle Sticks'], activity: 'Draw a stick', count: '100 sticks' },
  mocLuan: { title: ['Ksitigarbha', 'Wood Wheels'], activity: 'Cast the wheels', count: '189 outcomes' },
} as const;

const en: DivinationUiCopy = {
  groupTitle: 'Spiritual Divination',
  hubQuanAmTitle: enHome.quanAm.title.join(' '),
  hubQuanAmDesc: 'Seek guidance on daily matters: travel, work, wealth, family, health…',
  hubMocLuanTitle: enHome.mocLuan.title.join(' '),
  hubMocLuanDesc:
    'Verify cultivation, repentance & karmic causes across three lifetimes (practice, dwelling, illness, rebirth…)',
  homeQuanAm: enHome.quanAm,
  homeMocLuan: enHome.mocLuan,
  homeBiorhythm: { title: ['Biorhythm', 'Cycles'], activity: 'Cycles', count: '3 waves' },
  homeDream: { title: ['Dream', 'Interpretation'], activity: 'Explore', count: '120+ dreams' },
  hubBiorhythmTitle: 'Biorhythms',
  hubBiorhythmDesc: 'Explore physical, emotional and intellectual cycles by birth date',
  hubDreamTitle: 'Dream Interpretation',
  hubDreamDesc: 'Explore dreams, Buddhist perspectives and reassuring guidance',
  backToPractice: 'Back to Practice',
  backToHome: 'Back to Home',
  guideBtn: 'Guide',
  closeLabel: 'Close',
  understoodBtn: 'Got it',
  saveHistoryBtn: 'Save to journal',
  savedHistoryToast: 'Saved to local device journal',
  storageErrorToast: 'Unable to save to device storage.',
  clearHistoryBtn: 'Clear history',
  historyEmpty: 'No entries saved on this device yet.',
  historyLocalNote: 'History stays on this device. Uninstalling the app or clearing its data deletes your history.',
  clearedHistoryToast: 'History cleared on this device.',
  noTopicChoice: 'No topic selected',
  noTopic: 'No topic selected',
  privateWish: 'Personal wish',
  noNote: 'No note',
  referenceOnly: 'For reference only. This result is not saved.',
  phoneticOnly: 'Sino-Vietnamese reading',
  vietnameseContentNotice:
    'The oracle verses, commentaries, and ritual scriptures are currently available in Vietnamese.',
  oracleStickLanded: (number) => `Oracle stick no. ${number} has fallen.`,
  coinFaceUp: 'Inscribed side',
  coinFaceDown: 'Reverse side',
  quanAm: {
    pageTitle: 'Guan Yin Oracle Sticks · Buddhist Practice',
    prayerSummary: 'Prayer & Mindful Preparation',
    collapse: 'Hide',
    expand: 'Show',
    prayerChant:
      'Namo Greatly Compassionate, Sound-Hearing Savior, Responsive Guan Yin Bodhisattva (3 times).',
    dailyVowNote:
      'Draw only once per day for each specific matter; after reciting the name of Guan Yin Bodhisattva (3 times), pray with sincere concentration so the guidance resonates clearly.',
    topicLabel: 'Choose one matter to seek guidance on today',
    topics: {
      family: 'Family & Peace',
      career: 'Career & Endeavors',
      wealth: 'Wealth & Business',
      travel: 'Travel & Journeys',
      marriage: 'Marriage & Relationships',
      children: 'Children & Offspring',
      health: 'Health & Illness',
      lost: 'Missing Person / Lost Item',
      legal: 'Disputes & Legal Matters',
      practice: 'Spiritual Practice & Self-Cultivation',
      other: 'Other matter (add a note)…',
    },
    customNoteLabel: 'Note on your matter',
    optionalTag: '(optional)',
    customNotePlaceholder: 'Example: Seeking clarity for studies or a new job…',
    dailyGuardBeforeTopic: 'Today you have already drawn a stick for ',
    dailyGuardMid: (stickNumber) => ` (Stick no. ${stickNumber}). `,
    dailyGuardAfter: 'To keep a sincere and calm mind, draw only once per day for each matter.',
    dailyGuardViewBtn: 'View today’s oracle stick →',
    shakingCaption: 'Shaking the bamboo container mindfully…',
    idleCaptionBefore: 'After reciting the name of Guan Yin Bodhisattva ',
    idleCaptionCount: '(3 times)',
    idleCaptionAfter: ', tap below to shake the oracle container.',
    shakeBtn: 'Shake the oracle container',
    shakingBtn: 'Shaking container…',
    alreadyDrawnBtn: 'Already drawn for this topic today',
    keoBadge: 'STEP 2 · CAST THE DIVINATION COINS',
    stickTitle: (id) => `ORACLE STICK NO. ${id}`,
    keoSub:
      'Toss the 2 ancient coins up to (3 times); at least (1 Holy Toss) — one reverse (Yin) and one inscribed (Yang) — is needed to confirm this stick.',
    keoRoundsAria: 'Results of 3 coin tosses',
    roundLabel: (idx) => `Toss ${idx}`,
    keoShort: (kind) => (kind === 'thanh' ? 'Holy Toss' : kind === 'am' ? 'Yin Toss' : 'Yang Toss'),
    keoLabel: (kind) =>
      kind === 'thanh'
        ? 'Holy Toss (1 Reverse · 1 Inscribed)'
        : kind === 'am'
          ? 'Yin Toss (2 Reverse)'
          : 'Yang Toss (2 Inscribed)',
    tossingCoins: 'Tossing the 2 ancient coins…',
    keoNeedsRedrawPrefix: 'All 3 tosses had no ',
    keoNeedsRedrawWord: 'Holy Toss',
    keoNeedsRedrawMid: ' (0/3). By tradition, calm your mind and tap ',
    keoNeedsRedrawAction: 'Draw again',
    keoNeedsRedrawSuffix: ' from the beginning.',
    keoApprovedPrefix: 'Confirmed with ',
    keoApprovedWord: 'Holy Toss',
    keoApprovedSuffix: ' — opening the oracle reading…',
    keoRoundResult: (round) => `Toss ${round} result:`,
    keoPromptFirst: 'Tap below to toss the 2 coins (Toss 1 / 3).',
    redrawBtn: 'Draw again',
    referenceStickBtn: (id) => `View Stick no. ${id} for reference only (not saved today)`,
    tossingBtn: 'Tossing coins…',
    tossBtn: (round) => `Toss coins (Toss ${Math.min(3, round)} / 3)`,
    resultTitle: (id, title) => `STICK NO. ${id} — ${title}`,
    historyTitle: (id, title) => `Stick no. ${id} — ${title}`,
    topicMetaLabel: 'Matter consulted:',
    phoneticSummary: 'View Sino-Vietnamese transliteration',
    matchedTopicHeading: (topic) => `Guidance for your selected matter (${topic})`,
    analysisHeading: 'Extended Analysis & Commentary',
    ancientCommentLabel: 'Traditional commentary:',
    storySummary: (story) => `Classical Story & Omen (${story})`,
    storyLabel: 'Classical story:',
    omenLabel: 'Omen:',
    aspectsHeading: 'Details by Life Aspect',
    cultivationHeading: 'Mindful Cultivation & Transformation',
    drawAnotherBtn: 'Draw another stick',
    historyPanelTitle: 'Guan Yin Oracle History (on this device)',
  },
  mocLuan: {
    pageTitle: 'Ksitigarbha Wood Wheels · Buddhist Practice',
    stepperAria: 'Wood Wheel Divination Steps',
    step1: '1. Ritual',
    step2: '2. Cast Wheels',
    step3: '3. Outcome (189)',
    ritualSec1: 'I. HOMAGE TO THE TRIPLE GEM AND KSITIGARBHA BODHISATTVA',
    ritualSec2: 'II. CONTEMPLATIVE OFFERING',
    ritualPostureKneel: '(Kneel and join palms)',
    ritualSec3: 'III. SINCERE PETITION',
    petitionLabel: 'Matter you wish to inquire about',
    petitionOptional: '(optional, helps compare the outcome)',
    petitionPlaceholder: 'Write a matter to examine…',
    ritualSec4: 'IV. RECITATION & SUPPLICATION',
    ritualPostureChant: '(Kneel and recite single-mindedly)',
    chantCountBtn: (count) => `Count recitations (${count}/1,000)`,
    resetBtn: 'Reset',
    ritualPostureBow: '(Face the image of Ksitigarbha Bodhisattva with joined palms)',
    confirmCheckboxText:
      'I confirm that I have performed the homage, offering, petition, 1,000 recitations, and closing supplication.',
    confirmProceedBtn: 'Confirmed — Proceed to Cast Wood Wheels →',
    rollEyebrow: 'THIRD SET OF WOOD WHEELS · 6 FRAGRANT WOODEN WHEELS',
    rollTitle: 'CAST 3 TIMES AND SUM (1 – 189)',
    castingInstruction:
      'Cast all 6 wooden wheels three times and add the numbers together (1–189) to reveal the karmic sign.',
    roundLabel: (r) => `Cast ${r}`,
    wheelsMeta: '6 Wood Wheels (3 numbered faces + 1 blank face)',
    totalLabel: (total) => `Total: ${total}`,
    wheelName: (idx) => `Wheel ${idx}`,
    wheelEmpty: 'Blank (0)',
    wheelFace: (face) => `Face ${face}`,
    zeroSumTitle: 'Total of 3 casts is 0 (Sign of Non-attainment):',
    zeroSumBodyBefore: ' All 3 casts landed on 6 blank faces. According to the ',
    zeroSumSutra: 'Sutra on Divining Good and Evil Karmic Retribution',
    zeroSumBodyAfter:
      ', the practitioner should pause, repent sincerely, and pay homage to Ksitigarbha Bodhisattva before casting again.',
    redrawBtn: 'Cast again',
    rollingBtn: (round) => `Casting 6 wooden wheels (Cast ${round} / 3)…`,
    rollBtn: (round) => `Cast 6 Wood Wheels (Cast ${Math.min(3, round)} / 3)`,
    resultTitle: (paddedId) => `DIVINATION OUTCOME NO. ${paddedId}`,
    historyTitle: (id, roundSummary) => `No. ${id}${roundSummary}`,
    scopeBadge: (scopeId) => {
      if (scopeId === 'present_practice') return 'PRESENT LIFE · SPIRITUAL PRACTICE (1 – 49)';
      if (scopeId === 'present_life') return 'PRESENT LIFE · CONDITIONS & EVENTS (50 – 160)';
      if (scopeId === 'past_life') return 'PAST LIFE (161 – 171)';
      return 'FUTURE LIFE (172 – 189)';
    },
    scopeRole: (scopeId) => {
      if (scopeId === 'present_practice') return 'Verifying faith, precepts, meditation & right Dharma';
      if (scopeId === 'present_life') return 'Karmic results & unfolding situations in the present life';
      if (scopeId === 'past_life') return 'Past-life karmic roots and origins of rebirth';
      return 'Future retribution and direction of rebirth after this life';
    },
    roundChip: (r) => `Cast ${r}:`,
    canonQuotationEyebrow: 'CANONICAL SUTRA VERSE',
    canonParaphraseEyebrow: 'SUTRA VERSE PARAPHRASE',
    canonSource: (id, quotation) =>
      `Sutra on Divining Good and Evil Karmic Retribution · Upper Fascicle · Outcome ${id} / 189${quotation ? ' · Translated by Nhu Hoa' : ' · Taisho T0839 reference'}`,
    topicEchoHeading: 'Comparison with your petition',
    topicGuide:
      'Compare the core meaning of the sutra outcome with your petition. If they differ, read the outcome as general spiritual guidance.',
    sec1HeadingBefore: 'I. Summary of Commentary ',
    sec1HeadingNote: '(Ven. Master Mengcan)',
    sec2Heading: 'II. In-depth Analysis & Practical Application',
    guidanceLabel: 'What to uphold & What to be mindful of',
    sec3Heading: 'III. Practice, Repentance & Dedication',
    completionNote:
      'After divination, give thanks sincerely to the Triple Gem and Ksitigarbha Bodhisattva. Return to mindfulness, uphold the Five Precepts, and practice the Ten Wholesome Deeds to transform karmic conditions.',
    newRoundBtn: 'Cast a new round',
    viewRitualBtn: 'View ritual',
    historyPanelTitle: 'Wood Wheel Divination History (on this device)',
  },
  guide: {
    quanAmEyebrow: 'ORACLE STICK GUIDE',
    quanAmTitle: 'GUAN YIN ORACLE STICKS (100 STICKS)',
    quanAmLead:
      'Guan Yin Oracle Sticks offer guidance on everyday life matters (family, career, wealth, travel, marriage, children, health, lost items, disputes…).',
    quanAmSteps: [
      'One matter per day rule: Draw only (1 time) per day for a given matter; after reciting the name of Guan Yin Bodhisattva (3 times), pray with sincerity so the guidance is clear.',
      'Choose a clear matter & pray: Focus on 1 specific matter from the list and recite Guan Yin Bodhisattva’s name before shaking the bamboo container.',
      'Step 1 — Shake the container: Tap to gently shake and draw (1 stick numbered from 1 to 100).',
      'Step 2 — Cast the divination coins (up to 3 times): Toss 2 ancient coins up to (3 times). One reverse and one inscribed side is a Holy Toss. At least (1 Holy Toss) in 3 tries confirms the stick. If none appear, tap Draw again.',
      'Read & cultivate: Reflect on the verse, commentary, classical story, and your chosen aspect; nurture kindness and wholesome deeds to transform conditions.',
    ],
    mocLuanEyebrow: 'DIVINATION GUIDE',
    mocLuanTitle: 'KSITIGARBHA WOOD WHEELS (189 OUTCOMES)',
    mocLuanLead:
      'According to the Sutra on Divining Good and Evil Karmic Retribution (Upper Fascicle), the Wood Wheel practice taught by Ksitigarbha Bodhisattva helps practitioners verify faith, repent offenses, and examine karmic causes across three lifetimes (1 – 189).',
    mocLuanSteps: [
      'Prepare & perform the ritual first: Complete the Wood Wheel Ritual — offer incense and water, pay homage to the Triple Gem and Ksitigarbha Bodhisattva, recite the contemplative offering, state your petition, recite (1,000 times) Namo Ksitigarbha Bodhisattva Mahasattva, read the closing supplication, and check the confirmation box.',
      'Structure of the Third Set of Wood Wheels (6 wheels): Each 4-sided wooden block has 3 numbered faces in Chinese numerals (1–3 on Wheel 1 up to 16–18 on Wheel 6) and 1 blank face valued at (0).',
      'Cast 3 times and sum (0 – 189): A total of 0 is the sign of Non-attainment — pause, repent sincerely, and cast again. Outcomes 1 – 160 address the present life (1–49 for cultivation; 50–160 for daily conditions); 161 – 171 reveal past-life roots; 172 – 189 indicate future rebirth directions.',
    ],
  },
};

export function getDivinationCopy(isEn: boolean): DivinationUiCopy {
  return isEn ? en : vi;
}
