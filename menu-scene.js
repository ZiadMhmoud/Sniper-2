// Dusk rooftops behind the menu: pure SVG/CSS, drawn once. Seeded so the lit windows never change.
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const FAR = [[0,92,56],[52,78,50],[98,100,64],[158,84,48],[204,96,70],[270,86,44],[310,98,60],[366,80,52],[414,94,66],[476,76,48],[520,90,62],[580,82,54],[630,98,60],[686,80,50],[732,92,62],[790,84,54]];
const MID = [[0,118,70],[74,100,56],[134,124,62],[280,112,58],[344,128,50],[398,106,70],[472,122,54],[530,100,66],[600,120,58],[662,104,64],[730,124,52],[786,108,58]];
const NEAR = [[0,150,64],[68,140,52],[124,158,70],[198,148,56],[258,160,66],[330,146,60],[394,160,56],[454,142,70],[528,156,58],[590,144,64],[658,160,52],[714,146,66],[784,156,60]];

const rects = (list, fill, op) =>
  `<g fill="${fill}" opacity="${op}">${list.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${200 - y}"/>`).join('')}</g>`;

function windows(list, n) {
  let s = '<g fill="#f0b45e" opacity=".6">';
  for (const [x, y, w] of list)
    for (let i = 0; i < n; i++)
      if (rnd() < .5) s += `<rect x="${(x + 6 + rnd() * (w - 16)) | 0}" y="${(y + 8 + rnd() * (180 - y)) | 0}" width="5" height="8"/>`;
  return s + '</g>';
}

const SKY = `
<div class="sky"></div>
<svg class="fill" viewBox="0 0 844 390" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs><filter id="bl"><feGaussianBlur stdDeviation="7"/></filter><filter id="bs"><feGaussianBlur stdDeviation="1.4"/></filter></defs>
<g fill="#fff" opacity=".6"><circle cx="60" cy="30" r=".9"/><circle cx="170" cy="60" r=".7"/><circle cx="260" cy="22" r=".8"/><circle cx="380" cy="48" r=".7"/><circle cx="520" cy="26" r=".9"/><circle cx="640" cy="58" r=".7"/><circle cx="760" cy="34" r=".8"/><circle cx="810" cy="80" r=".6"/></g>
<g filter="url(#bl)"><ellipse cx="170" cy="184" rx="170" ry="7" fill="#e08b52" opacity=".4"/><ellipse cx="690" cy="166" rx="190" ry="8" fill="#e08b52" opacity=".36"/><ellipse cx="430" cy="136" rx="260" ry="9" fill="#0a1018" opacity=".5"/><ellipse cx="120" cy="96" rx="200" ry="10" fill="#0a1018" opacity=".55"/><ellipse cx="720" cy="120" rx="170" ry="9" fill="#0a1018" opacity=".5"/></g>
<g filter="url(#bs)"><circle cx="422" cy="236" r="15" fill="#fff0cf"/></g>
<rect x="162" y="235" width="520" height="2" fill="#ffe2b0" opacity=".55" filter="url(#bs)"/>
<g fill="none" stroke="#0b0e12" stroke-width="1.3" stroke-linecap="round" opacity=".85"><path d="M520 150q4-5 8 0q4-5 8 0"/><path d="M548 140q3-4 6 0q3-4 6 0"/><path d="M536 166q3-4 6 0q3-4 6 0"/><path d="M300 126q3-4 6 0q3-4 6 0"/></g>
<g fill="#ffe2b0" opacity=".4" filter="url(#bs)"><circle cx="90" cy="250" r="2"/><circle cx="200" cy="210" r="1.5"/><circle cx="340" cy="260" r="2.5"/><circle cx="470" cy="200" r="1.5"/><circle cx="600" cy="240" r="2"/><circle cx="710" cy="215" r="1.8"/><circle cx="780" cy="270" r="2.4"/><circle cx="150" cy="300" r="1.6"/></g>
</svg>`;

const SKYLINE = `
<svg class="skyline" viewBox="0 0 844 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="hz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e69c5e" stop-opacity="0"/><stop offset="1" stop-color="#e69c5e" stop-opacity=".42"/></linearGradient></defs>
${rects(FAR, '#6a4f45', .6)}<rect x="0" y="70" width="844" height="130" fill="url(#hz)"/>
<g fill="#2b2427" opacity=".92">${MID.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${200 - y}"/>`).join('')}<path d="M196 200V140a31 31 0 0 1 62 0v60z"/><rect x="264" y="56" width="9" height="144"/><path d="M261 56h15l-7.500-20z"/><circle cx="268.500" cy="30" r="3.500"/></g>
${windows(MID, 4)}
<rect x="0" y="150" width="844" height="50" fill="url(#hz)" opacity=".35"/>
${rects(NEAR, '#0d1013', 1)}${windows(NEAR, 2)}
<g fill="#0d1013" stroke="#0d1013"><rect x="10" y="136" width="18" height="14"/><path d="M84 140v-16M78 124h12" stroke-width="1.5" fill="none"/><path d="M140 158v-10a8 8 0 0 1 14 0" stroke-width="2" fill="none"/><rect x="470" y="130" width="16" height="12"/><path d="M606 144v-20M600 130h12M603 136h6" stroke-width="1.5" fill="none"/></g>
<path d="M194 154Q226 166 258 154" fill="none" stroke="#0d1013" stroke-width="1.3"/><g opacity=".8"><rect x="206" y="160" width="7" height="11" fill="#7a2a1e"/><rect x="222" y="164" width="7" height="11" fill="#3a5a7a"/><rect x="238" y="161" width="7" height="11" fill="#b99a66"/></g>
<rect x="0" y="184" width="844" height="16" fill="#06080a"/>
</svg>`;

const GRAIN = `<svg class="fill grain" aria-hidden="true"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter="url(#g)"/></svg>`;
const HUD = '<i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i>';

export function mountScene(el) {
  el.innerHTML = SKY + SKYLINE + GRAIN + '<div class="finish"></div>' + HUD;
}
