// Menu catalog. Cosmetics only; the guns trade stats against each other (every row sums to 180) so the duel stays fair.
// Names marked "مؤقت" are placeholders until real items exist.
export const CHARS = [
  { name: 'القنّاص', c: '#1b2430', price: 0 }, { name: 'الصقر', c: '#4a5a2a', price: 400 }, { name: 'الظل', c: '#2b2a4a', price: 600 },
  { name: 'الحارس', c: '#6b5a3a', price: 800 }, { name: 'شخصية 5', c: '#8a8f94', price: 800 }, { name: 'شخصية 6', c: '#7a2a1e', price: 1000 },
];
export const OUTFITS = [
  { name: 'كاب غامق', c: '#2a2118', price: 0 }, { name: 'شماغ أحمر', c: '#9a2f22', price: 150 }, { name: 'جاكيت كحلي', c: '#1b2430', price: 0 },
  { name: 'زيتي', c: '#4a5a2a', price: 200 }, { name: 'رمادي', c: '#8a8f94', price: 200 }, { name: 'رملي', c: '#b99a66', price: 250 },
];
export const GUNS = [
  { name: 'دراجونوف SVD', price: 0, v: [70, 50, 60], img: true },
  { name: 'بندقية 2 (اسم مؤقت)', price: 400, v: [55, 70, 55] },
  { name: 'بندقية 3 (اسم مؤقت)', price: 400, v: [60, 45, 75] },
];
export const STAT_LABELS = ['المدى', 'سرعة التعبئة', 'ثبات اليد'];
export const START = { loadout: { char: 0, outfit: 0, weapon: 0 }, owned: { char: [0], outfit: [0, 2], weapon: [0] } };
