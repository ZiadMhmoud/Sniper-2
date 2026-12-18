// عدّل الخريطة من هنا. المقاسات بالمتر، و y = 0 هو أرضية السطح.
// المجسمات من assets/retro-town/models (صورهم كلهم في assets/retro-town/docs/all-models.jpg)

export const ROOF = { x: 7.2, z: 6.2 };   // نص مقاس السطح
export const ROOF_GAP = 34;               // المسافة بين مركزي السطحين
export const STREET_Y = -10;
// كوبري حبال على الشمال لسطح العمارة اللي جنبك (والسطح التاني بياخده معكوس).
// z مكان الكوبري، half نص عرض الممر اللي بيمشي عليه الجسم، door نص فتحة السور
export const BRIDGE = { z: -1, half: .55, door: 1.2 };
// سطح العمارة اللي جنبك: بيبقى أعلى من سطحك بـ y متر. المقاسات بتطابق مجسم العمارة في egypt.js
export const PERCH = { x0: -20.5, x1: -14.5, z0: -2.9, z1: 4.9, y: 1.2 };

// السواتر، والسطح التاني بياخدها معكوسة. wood: الرصاصة بتعدي منه. model: شكله (اختياري)
export const COVER = [
  { x: -6,   z: 2,   w: 2,   h: 2.2, d: 2,   color: 0x34414d, look: 'tank' },   // خزان
  { x: 0,    z: 3,   w: 1.2, h: 1,   d: 1.2, wood: true, model: 'pallet_with_boxes' },
  { x: 1.3,  z: 3,   w: 1,   h: .7,  d: 1,   wood: true, model: 'pallet_with_boxes' },
  { x: -2.5, z: -1,  w: 3,   h: 1.2, d: .4,  color: 0x9c5a44, look: 'wall' },                 // سور قصير
  { x: 3.5,  z: 1.5, w: .4,  h: 1.4, d: 2.5, color: 0x9c5a44, look: 'wall' },
  { x: 2.8,  z: -2.4, w: 2.2, h: 2.2, d: 2.2, color: 0x2f5fa8, look: 'tank' },
  { x: -3.5, z: 2.4,  w: 2.4, h: 1.4, d: 1.6, color: 0xb9a27f, look: 'store' },          // صندرة
];

// أوضة السلم: غرفة تدخلها من الباب اللي ورا (ناحية بعيد عن الخصم) وفيها شباك صغير ناحية الخصم.
// u = مكان على عرض الغرفة (x) من نصها. الشباك: من sill لـ sill+high فوق الأرض، فلما تقف تشوف منه وإنت منبطح لأ
export const ROOM = { x: 5.5, z: -2, w: 3, d: 2.5, h: 2.6, t: .2, ceiling: .15,
  door:   { u: -.7, wide: 1.1, high: 2.1 },
  window: { u: .7,  wide: .6,  sill: 1.3, high: .5 } };

// منظر بس (من غير تصادم). turn بالدرجات.
export const SCENERY = [
  { x: -10, z: 10.4 },     // نخل
  { x: 10,  z: 23.6 },
];
