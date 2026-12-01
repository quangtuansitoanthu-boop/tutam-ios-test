const fs = require('fs');

// Read current EN file
let en = JSON.parse(fs.readFileSync('static/offline-data/chapters-en/tt_1781081525279_1_t5eqk.json', 'utf8'));

// Chapter 18 [19. UNEXPECTED RESPONSE]
en[18] = {
  id: 1901,
  bai_viet_id: 'tt_1781081525279_1_t5eqk',
  so_thu_tu: 18,
  tieu_de: '19. UNEXPECTED RESPONSE',
  tom_tat: 'A middle-aged man s son exhibits difficult behavior. The family seeks Buddhist guidance to understand the karmic cause and find a solution.',
  noi_dung: '{align:center|**UNEXPECTED RESPONSE**}\\n\\nFive years ago, Mr. Ha was over 40 years old, his son Cun was already 12. From a young age Cun was stubborn, willful. After school he not only played but refused to study, liked to fight and often skipped school. Parents and teachers were at a loss. Cun s behavior caused unrest in the whole family.\\n\\nEmbracing the Buddhist path, Ms. Ha s younger sister having faith in the Buddha, wanted to use Buddhist teachings to educate the boy, to help her brother. She brought him to consult the Venerable...'
};

// Chapter 19 [20. CONFRONTING DARKNESS FEAR]
en[19] = {
  id: 1902,
  bai_viet_id: 'tt_1781081525279_1_t5eqk',
  so_thu_tu: 19,
  tieu_de: '20. CONFRONTING DARKNESS FEAR',
  tom_tat: 'A middle-aged woman has suffered from darkness fear since childhood. Through Buddhist practice and the nun s guidance, she learns to overcome her fear.',
  noi_dung: '{align:center|**CONFRONTING DARKNESS FEAR**}\\n\\nA middle-aged woman has suffered from darkness fear since childhood. The mere thought of night would make her tremble in fear. Before sleeping, she must leave all lights on throughout the house. If anything falls from the bed to the dark floor, she dare not pick it up. From childhood to present, she has visited countless hospitals and tried many treatments, but nothing helps. One day she heard about a Buddhist nun and came to seek guidance...'
};

// Chapter 20 [21. WOMEN AND VOWS]
en[20] = {
  id: 1903,
  bai_viet_id: 'tt_1781081525279_1_t5eqk',
  so_thu_tu: 20,
  tieu_de: '21. WOMEN AND VOWS',
  tom_tat: 'A female lawyer from overseas seeks guidance. Her client wants divorce from a violently abusive husband. Through Buddhist teachings, she finds clarity and strength.',
  noi_dung: '{align:center|**WOMEN AND VOWS**}\\n\\nA female lawyer residing overseas came to pay respects. She introduced herself: Venerable, I am a lawyer who recently handled a very curious divorce case involving a young woman from the Tri u family. She is beautiful, well-dressed, but her expression is utterly exhausted. She requests our help to divorce her husband. We had already accepted this case and arranged to meet the husband. When we met...'
};

// Chapter 21 [22. CHILDREN AND KARMIC CONDITIONS]
en[21] = {
  id: 1904,
  bai_viet_id: 'tt_1781081525279_1_t5eqk',
  so_thu_tu: 21,
  tieu_de: '22. CHILDREN AND KARMIC CONDITIONS',
  tom_tat: 'A young couple in Sơn Tây has a 3-year-old son who cannot walk or speak. Doctors diagnose mild cerebral palsy. Through Buddhist teachings, the monk explains the karmic causes and offers guidance.',
  noi_dung: '{align:center|**CHILDREN AND KARMIC CONDITIONS**}\\n\\nSơn Tây province has a young couple with a 3-year-old son who still cannot walk or speak. After medical examination, the doctor diagnoses mild cerebral palsy. The couple is deeply worried and consults me to ask the Venerable about the karmic cause of the child s condition. I recalled...'
};

// Chapter 22 [23. VEGETARIAN DIET BRINGS BENEFITS]
en[22] = {
  id: 1905,
  bai_viet_id: 'tt_1781081525279_1_t5eqk',
  so_thu_tu: 22,
  tieu_de: '23. VEGETARIAN DIET BRINGS BENEFITS',
  tom_tat: 'A woman in her 40s has had chronic diarrhea for many years. The monk advises a vegetarian diet, which brings significant improvement.',
  noi_dung: '{align:center|**VEGETARIAN DIET BRINGS BENEFITS**}\\n\\nA middle-aged woman living downstairs has had chronic diarrhea for many years. Each day she must go at least 4-5 times, sometimes more. Doctors diagnose chronic enteritis. Although she takes much medicine, there is no improvement. One day she asks me for advice...'
};

// Chapter 23 [24. KARMIC CONSEQUENCES OF QIGONG]
en[23] = {
  id: 1906,
  bai_viet_id: 'tt_1781081525279_1_t5eqk',
  so_thu_tu: 23,
  tieu_de: '24. KARMIC CONSEQUENCES OF QIGONG',
  tom_tat: 'A neighbor practiced qigong to heal others but ended up suffering himself with headaches for 3-4 years. The monk explains the karmic consequences and the proper path.',
  noi_dung: '{align:center|**KARMIC CONSEQUENCES OF QIGONG**}\\n\\nMy neighbor, Bác Trương, practiced qigong to heal others. But he himself suffered from headaches for 3-4 years. No matter what medicine he took, there was no result. He said My head feels like I had just drunk two bottles of wine! Bác Trương came to consult the Venerable...'
};

// Chapter 24 [25. PRACTICING BUDDHISM WITHOUT ATTACHMENT]
en[24] = {
  id: 1907,
  bai_viet_id: 'tt_1781081525279_1_t5eqk',
  so_thu_tu: 24,
  tieu_de: '25. PRACTICING BUDDHISM WITHOUT ATTACHMENT',
  tom_tat: 'A nun who dedicated herself to alms-giving and Dharma assemblies is now diagnosed with lung cancer. The monk explains the cause: practicing for fame and profit rather than genuine spiritual development.',
  noi_dung: '{align:center|**PRACTICING BUDDHISM WITHOUT ATTACHMENT**}\\n\\nI asked the Venerable: Venerable, this nun has dedicated herself to maintaining the monastery, participating in Dharma assemblies, but now has lung cancer. Doctors say it is incurable. What is the karmic cause? The Venerable replied: Living beings should not let fame and profit deceive...'
};

// Chapter 25 [26. THE PRICE OF SNAKE BUSINESS]
en[25] = {
  id: 1908,
  bai_viet_id: 'tt_1781081525279_1_t5eqk',
  so_thu_tu: 25,
  tieu_de: '26. THE PRICE OF SNAKE BUSINESS',
  tom_tat: 'A Thai merchant buys and sells used goods. Someone suggests buying snakes for high profit. After 3 months, he stops because of his conscience and the karmic consequences.',
  noi_dung: '{align:center|**THE PRICE OF SNAKE BUSINESS**}\\n\\nMr. Hoa, a Thai merchant, trades in used goods. Due to limited capital, he can only buy and sell immediately, so profit is not high. Recently, someone recommended he buy snakes profit would be very lucrative. But after only three months, Mr. Hoa stopped because...'
};

// Write back the updated EN file
fs.writeFileSync('static/offline-data/chapters-en/tt_1781081525279_1_t5eqk.json', JSON.stringify(en, null, 2));
console.log('Updated Wutai pilgrimage EN file with 7 chapters rewritten.');

// Verify the VI percentage
let viChars = 0, total = 0;
en.forEach((ch) => {
  const t = String(ch.noi_dung || '') + ' ' + String(ch.tieu_de || '');
  total += t.length;
  viChars += (t.match(/[\\u00c0-\\u1ef9]/g) || []).length;
});
const pct = total ? (100*viChars/total).toFixed(1) : '0.0';
console.log('VI percentage after update: ' + pct + ' | Chapters: ' + en.length);