/**
 * Draws the sample products and writes the SQL that adds them.
 * They only stand in until the shop has real photos.
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const GOLD = ['#F7E3B0', '#D9A95B', '#9C6B28'];
const DARK = ['#5A2A40', '#2A0B17', '#14050B'];

/** Lightens (amount > 0) or darkens (amount < 0) a hex colour. */
function mix(hex, amount) {
  const target = amount > 0 ? 255 : 0;
  const part = Math.abs(amount);
  return `#${[1, 3, 5]
    .map((i) => Number.parseInt(hex.slice(i, i + 2), 16))
    .map((v) => Math.round(v + (target - v) * part).toString(16).padStart(2, '0'))
    .join('')}`;
}
const tones = (hex) => [mix(hex, 0.38), hex, mix(hex, -0.38)];

/** Rounded metal or plastic: a bright line on the left, dark on the right edge. */
const tube = (id, [light, mid, dark]) => `
  <linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0" stop-color="${dark}"/><stop offset=".16" stop-color="${mid}"/>
    <stop offset=".3" stop-color="${light}"/><stop offset=".46" stop-color="${mid}"/>
    <stop offset="1" stop-color="${dark}"/>
  </linearGradient>`;
const slope = (id, [light, mid, dark]) => `
  <linearGradient id="${id}" x1="0" x2=".7" y1="0" y2="1">
    <stop offset="0" stop-color="${light}"/><stop offset=".45" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/>
  </linearGradient>`;
const shadow = (cx, cy, rx, ry = 13) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#2A0B17" opacity=".2" filter="url(#soft)"/>`;

const page = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="800" height="1000">
<defs><filter id="soft" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="9"/></filter>${defs}</defs>
${body}
</svg>
`;

const art = {
  lipstick: (c) =>
    page(
      tube('case', DARK) + tube('gold', GOLD) + tube('wax', tones(c)) + slope('cut', [mix(c, 0.5), mix(c, 0.16), c]),
      `${shadow(152, 428, 62)}${shadow(272, 430, 58)}
      <path d="M126 236V128c0-18 34-46 54-52v160z" fill="url(#wax)"/>
      <path d="M126 130c2-19 34-46 54-54 5 22-30 58-54 66z" fill="url(#cut)"/>
      <rect x="117" y="228" width="72" height="58" rx="4" fill="url(#gold)"/>
      <rect x="117" y="244" width="72" height="3" fill="#7A4F18" opacity=".4"/>
      <rect x="104" y="280" width="98" height="146" rx="8" fill="url(#case)"/>
      <rect x="104" y="280" width="98" height="9" rx="4" fill="url(#gold)"/>
      <g transform="rotate(8 270 330)"><rect x="224" y="222" width="94" height="204" rx="12" fill="url(#case)"/>
      <rect x="224" y="398" width="94" height="12" fill="url(#gold)"/></g>`,
    ),
  gloss: (c) =>
    page(
      tube('gel', tones(c)) + tube('cap', GOLD) + tube('capb', tones(mix(c, -0.35))),
      `${shadow(150, 430, 46)}${shadow(252, 430, 46)}
      <g transform="rotate(-5 150 300)"><rect x="118" y="206" width="66" height="222" rx="16" fill="#fff" opacity=".55"/>
      <rect x="125" y="214" width="52" height="206" rx="12" fill="url(#gel)" opacity=".94"/>
      <rect x="147" y="196" width="8" height="180" rx="4" fill="#fff" opacity=".28"/>
      <rect x="122" y="78" width="58" height="132" rx="10" fill="url(#cap)"/></g>
      <g transform="rotate(7 252 300)"><rect x="220" y="236" width="66" height="192" rx="16" fill="#fff" opacity=".55"/>
      <rect x="227" y="244" width="52" height="176" rx="12" fill="url(#capb)" opacity=".94"/>
      <rect x="224" y="112" width="58" height="128" rx="10" fill="url(#cap)"/></g>`,
    ),
  blush: (c) =>
    page(
      slope('shell', DARK) + slope('gold', GOLD) + slope('mirror', ['#FFFFFF', '#E6DDE4', '#B9A5B2']) + slope('powder', tones(mix(c, 0.18))),
      `${shadow(200, 432, 122, 15)}
      <circle cx="200" cy="168" r="112" fill="url(#shell)"/><circle cx="200" cy="168" r="100" fill="url(#gold)"/>
      <circle cx="200" cy="168" r="95" fill="url(#mirror)"/>
      <path d="M142 206 226 88M168 226l84-118" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".55"/>
      <rect x="168" y="268" width="64" height="18" rx="8" fill="url(#gold)"/>
      <ellipse cx="200" cy="356" rx="124" ry="74" fill="url(#shell)"/><ellipse cx="200" cy="349" rx="118" ry="67" fill="url(#gold)"/>
      <ellipse cx="200" cy="349" rx="108" ry="59" fill="url(#powder)"/>
      <g fill="none" stroke="${mix(c, -0.14)}" stroke-width="3" opacity=".55">
      <path d="M200 316c30 0 30 32 0 32s-30-32 0-32zM200 350c30 0 30 32 0 32s-30-32 0-32zM150 333c28-4 40 16 48 16s20-20 52-16M150 366c28 4 40-16 48-16s20 20 52 16"/></g>`,
    ),
  mascara: (c) =>
    page(
      tube('body', tones(c)) + tube('gold', GOLD) + tube('cap', DARK),
      `${shadow(140, 430, 42)}${shadow(262, 430, 46)}
      <rect x="110" y="176" width="58" height="252" rx="12" fill="url(#body)"/><rect x="118" y="150" width="42" height="30" rx="4" fill="url(#gold)"/>
      <rect x="110" y="196" width="58" height="8" fill="url(#gold)"/>
      <g transform="rotate(14 262 260)"><rect x="234" y="236" width="56" height="190" rx="12" fill="url(#cap)"/>
      <rect x="234" y="236" width="56" height="10" fill="url(#gold)"/><rect x="258" y="164" width="8" height="74" fill="url(#gold)"/>
      <path d="M262 44c14 6 20 34 20 62s-8 56-20 60c-12-4-20-32-20-60s6-56 20-62z" fill="#1A070F"/>
      <g stroke="#1A070F" stroke-width="3.4" stroke-linecap="round">${Array.from({ length: 13 }, (_, i) => {
        const y = 56 + i * 8.6;
        const w = 15 + 13 * Math.sin((Math.PI * (i + 1)) / 14);
        return `<path d="M${262 - w} ${y - 4} ${262 + w} ${y + 4}"/>`;
      }).join('')}</g></g>`,
    ),
  polish: (c) =>
    page(
      tube('cap', DARK) + slope('lac', tones(c)) + tube('gold', GOLD),
      `${shadow(200, 430, 92, 15)}
      <path d="M170 76c0-12 60-12 60 0l8 152h-76z" fill="url(#cap)"/><rect x="160" y="224" width="80" height="16" rx="3" fill="url(#gold)"/>
      <path d="M158 240h84c50 12 66 50 66 98 0 60-22 90-108 90S92 398 92 338c0-48 16-86 66-98z" fill="#fff" opacity=".6"/>
      <path d="M160 254h80c40 10 54 44 54 84 0 52-20 76-94 76s-94-24-94-76c0-40 14-74 54-84z" fill="url(#lac)"/>
      <path d="M128 300c8-18 20-26 34-30" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".6"/>
      <path d="M122 344c-1-6-1-10 0-15" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".45"/>`,
    ),
  'mini-bag': (c) =>
    page(
      slope('lea', tones(c)) + slope('flap', [mix(c, 0.3), mix(c, 0.06), mix(c, -0.22)]) + slope('gold', GOLD),
      `${shadow(200, 432, 142, 15)}
      <path d="M96 250C88 60 312 60 304 250" fill="none" stroke="url(#gold)" stroke-width="9" stroke-dasharray="15 6" stroke-linecap="round"/>
      <path d="M78 246h244c12 0 20 8 22 20l12 134c2 18-10 30-26 30H70c-16 0-28-12-26-30l12-134c2-12 10-20 22-20z" fill="url(#lea)"/>
      <path d="M72 240h256c10 0 18 8 17 18-6 56-68 88-145 88S61 314 55 258c-1-10 7-18 17-18z" fill="url(#flap)"/>
      <path d="M66 262c10 46 64 72 134 72s124-26 134-72" fill="none" stroke="${mix(c, 0.55)}" stroke-width="2.4" stroke-dasharray="7 6" opacity=".8"/>
      <rect x="174" y="318" width="52" height="42" rx="10" fill="url(#gold)"/><rect x="191" y="330" width="18" height="18" rx="9" fill="${mix(c, -0.5)}"/>
      <circle cx="96" cy="250" r="10" fill="url(#gold)"/><circle cx="304" cy="250" r="10" fill="url(#gold)"/>`,
    ),
  tote: (c) =>
    page(
      slope('cloth', tones(c)) + slope('strap', [mix(c, -0.1), mix(c, -0.36), mix(c, -0.56)]) + slope('silk', ['#FFE3D3', '#F2A07F', '#C9583B']),
      `${shadow(200, 432, 134, 15)}
      <path d="M140 212C140 48 260 48 260 212" fill="none" stroke="${mix(c, -0.5)}" stroke-width="13"/>
      <path d="M74 192h252l22 218c1 12-7 20-18 20H70c-11 0-19-8-18-20z" fill="url(#cloth)"/>
      <path d="M74 192h252l3 28H71z" fill="${mix(c, -0.24)}"/>
      <path d="M126 240C126 74 274 74 274 240" fill="none" stroke="url(#strap)" stroke-width="15" stroke-linecap="round"/>
      <circle cx="126" cy="240" r="6" fill="#E7C27A"/><circle cx="274" cy="240" r="6" fill="#E7C27A"/>
      <path d="M274 196c26 6 44 0 52-16-24-12-44-6-52 16zM274 196c-22 14-40 14-52 2 18-20 38-20 52-2z" fill="url(#silk)"/>
      <path d="M270 198c-8 40-2 70-22 100 30-8 42-44 34-100zM278 198c10 30 32 48 48 82-30-4-54-34-56-82z" fill="url(#silk)"/>`,
    ),
  clutch: (c) =>
    page(
      slope('satin', [mix(c, 0.55), c, mix(c, -0.46)]) + slope('gold', GOLD),
      `${shadow(200, 412, 150, 14)}
      <path d="M66 236c-16 22-22 78-12 142 3 18 14 28 32 28h228c18 0 29-10 32-28 10-64 4-120-12-142z" fill="url(#satin)"/>
      ${[102, 136, 170, 230, 264, 298].map((x) => `<path d="M${x} 244c${(x - 200) / 9} 50 ${(x - 200) / 6} 100 ${(x - 200) / 9} 158" stroke="${mix(c, x % 4 ? -0.3 : 0.4)}" stroke-width="5" fill="none" opacity=".4" stroke-linecap="round"/>`).join('')}
      <path d="M62 226c0-10 8-16 18-16h240c10 0 18 6 18 16v12c0 8-6 12-14 12H76c-8 0-14-4-14-12z" fill="url(#gold)"/>
      <path d="M190 206c-14-18-6-38 8-38s20 18 6 38zM210 206c14-18 6-38-8-38" fill="url(#gold)"/>
      <circle cx="187" cy="186" r="14" fill="url(#gold)"/><circle cx="215" cy="186" r="14" fill="#FFF3DC"/><circle cx="210" cy="181" r="4" fill="#fff"/>`,
    ),
  'gift-box': (c) =>
    page(
      slope('box', tones(c)) + slope('lid', [mix(c, 0.42), mix(c, 0.12), mix(c, -0.2)]) + slope('rib', ['#FFF6EC', '#F6D9C2', '#D9A27E']),
      `${shadow(200, 432, 132, 15)}
      <rect x="82" y="242" width="236" height="188" rx="8" fill="url(#box)"/><rect x="68" y="196" width="264" height="60" rx="10" fill="url(#lid)"/>
      <rect x="68" y="250" width="264" height="10" fill="#2A0B17" opacity=".16"/>
      <rect x="180" y="196" width="40" height="234" fill="url(#rib)"/>
      <path d="M200 192C150 188 100 158 116 122c14-32 70 0 84 70zM200 192c50-4 100-34 84-70-14-32-70 0-84 70z" fill="url(#rib)"/>
      <path d="M196 184c-26-6-54-26-52-44 12-6 38 18 52 44zM204 184c26-6 54-26 52-44-12-6-38 18-52 44z" fill="#C98B66" opacity=".55"/>
      <path d="M194 196c-20 26-44 40-66 50l18 10c26-14 46-34 58-58zM206 196c20 26 44 40 66 50l-18 10c-26-14-46-34-58-58z" fill="url(#rib)"/>
      <rect x="183" y="176" width="34" height="32" rx="10" fill="#F9E4D2"/>`,
    ),
  'pouch-set': (c) =>
    page(
      slope('pouch', tones(c)) + tube('gold', GOLD) + tube('wax', tones('#C4123F')) + tube('glass', ['#FFE8EC', '#F29CB0', '#B8486A']) + tube('case', DARK),
      `${shadow(200, 432, 146, 15)}
      <g transform="rotate(-9 136 200)"><path d="M118 156v-44c0-14 22-30 34-34v78z" fill="url(#wax)"/><rect x="112" y="152" width="46" height="26" fill="url(#gold)"/><rect x="104" y="174" width="62" height="120" rx="6" fill="url(#case)"/></g>
      <rect x="182" y="92" width="44" height="84" rx="8" fill="url(#gold)"/><rect x="178" y="172" width="52" height="130" rx="12" fill="url(#glass)"/>
      <g transform="rotate(10 280 200)"><rect x="272" y="150" width="12" height="150" rx="5" fill="url(#gold)"/><path d="M256 152c-6-38 4-66 22-82 18 16 28 44 22 82z" fill="${mix(c, -0.45)}"/><path d="M262 116c2-20 8-34 16-46 8 12 14 26 16 46-10 6-22 6-32 0z" fill="#F7C9B4"/></g>
      <path d="M58 254c-2-10 4-16 14-16h256c10 0 16 6 14 16l14 148c2 18-8 28-24 28H68c-16 0-26-10-24-28z" fill="url(#pouch)"/>
      <path d="M56 258h288" stroke="${mix(c, -0.4)}" stroke-width="8"/><path d="M56 258h288" stroke="#E7C27A" stroke-width="3" stroke-dasharray="5 4"/>
      <path d="M326 258l14 34c2 8-10 12-14 4l-8-34z" fill="url(#gold)"/>
      <path d="M150 360c20-34 40 26 56-6s34 8 46-8" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".75"/>`,
    ),
  earrings: (c) =>
    page(
      slope('gold', GOLD) + slope('gem', [mix(c, 0.6), c, mix(c, -0.45)]) +
        '<radialGradient id="pearl" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#F6E6E4"/><stop offset="1" stop-color="#C9A3A6"/></radialGradient>',
      [126, 274]
        .map(
          (x, i) => `<g transform="translate(${x} ${i ? 28 : 0})">${shadow(6, 398 - i * 14, 44, 10)}
          <circle cy="96" r="22" fill="url(#pearl)"/><path d="M0 118v26" stroke="#D9A95B" stroke-width="5"/>
          <circle cy="200" r="54" fill="none" stroke="url(#gold)" stroke-width="13"/>
          <path d="M0 176 26 206 0 250-26 206z" fill="url(#gem)"/><path d="M0 176 26 206H-26z" fill="#fff" opacity=".32"/>
          <path d="M0 254v22" stroke="#D9A95B" stroke-width="5"/>
          <path d="M0 274c22 32 34 52 34 72a34 34 0 0 1-68 0c0-20 12-40 34-72z" fill="url(#gem)"/>
          <path d="M-16 330c2-10 6-18 12-26" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".65"/></g>`,
        )
        .join(''),
    ),
  scarf: (c) =>
    page(
      slope('silk', tones(c)) + slope('silk2', [mix(c, 0.55), mix(c, 0.22), mix(c, -0.12)]) + slope('gold', GOLD),
      `${shadow(204, 434, 110, 14)}
      <path d="M162 198C104 250 84 346 60 412c42 8 78-2 104-20 22-66 30-130 34-186z" fill="url(#silk)"/>
      <path d="M210 202c10 74 42 150 70 224 26-2 48-14 64-34-22-78-60-150-104-198z" fill="url(#silk)"/>
      <path d="M186 200c-10 80-20 150-14 232 28 6 50 4 70-6-4-80-8-156-28-226z" fill="url(#silk2)"/>
      <path d="M96 122C104 60 300 60 306 124c4 46-52 86-106 86S92 166 96 122zm42 4c0 26 34 44 64 44s62-18 62-44-126-26-126 0z" fill="url(#silk)" fill-rule="evenodd"/>
      <path d="M112 100c40-34 140-36 178-2" stroke="${mix(c, 0.6)}" stroke-width="6" stroke-linecap="round" fill="none" opacity=".6"/>
      <path d="M168 168c18-10 48-10 64 0 14 22 12 50-2 66-18 8-42 8-60 0-14-20-14-46-2-66z" fill="url(#silk2)"/>
      <g fill="#FFF1E4" opacity=".85">${[[96, 372], [122, 318], [146, 262], [196, 300], [204, 356], [194, 404], [292, 352], [266, 290], [312, 392], [128, 92], [274, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.5"/>`).join('')}</g>`,
    ),
};

/** Every text is [French, Arabic, English]. Prices are in dirhams. */
const RED = ['Rouge laqué', 'أحمر لامع', 'Lacquer red'];
const ROSE = ['Rose', 'وردي', 'Rose'];
const TERRACOTTA = ['Terracotta', 'تيراكوتا', 'Terracotta'];
const PLUM = ['Prune', 'برقوقي', 'Plum'];
const BLACK = ['Noir', 'أسود', 'Black'];
const CARAMEL = ['Caramel', 'كراميل', 'Caramel'];

const products = [
  { id: 'velvet-matte-lipstick', art: 'lipstick', colour: '#C4123F', category: 'makeup', price: 120, shade: '#F6C3CD',
    name: ['Rouge à lèvres mat velours', 'أحمر شفاه مخملي مطفي', 'Velvet matte lipstick'],
    text: ['Doux à l’application, mat en une minute. Une couche couvre, deux tiennent jusqu’après le déjeuner.', 'ناعم عند الوضع ومطفي خلال دقيقة. طبقة واحدة تغطي، وطبقتان تدومان إلى ما بعد الغداء.', 'Soft on, matte in a minute. One swipe covers, two last through lunch.'],
    options: [[RED, '#C4123F'], [['Rose sauvage', 'وردي بري', 'Wild rose'], '#B83266'], [TERRACOTTA, '#A8452C'], [PLUM, '#5B1F52']] },
  { id: 'mini-chain-bag', art: 'mini-bag', colour: '#B83266', category: 'bags', price: 349.5, shade: '#F8D0DC',
    name: ['Mini sac à chaîne', 'حقيبة صغيرة بسلسلة', 'Mini chain bag'],
    text: ['Il loge votre téléphone, vos clés, vos cartes et un rouge à lèvres. La chaîne se règle à l’épaule ou en bandoulière.', 'تتسع للهاتف والمفاتيح والبطاقات وأحمر شفاه. تُحمل السلسلة على الكتف أو بشكل متقاطع.', 'Fits your phone, keys, cards and a lipstick. The chain slides to shoulder or crossbody length.'],
    options: [[ROSE, '#B83266'], [BLACK, '#2B2126'], [CARAMEL, '#B0703C']] },
  { id: 'birthday-gift-box', art: 'gift-box', colour: '#8E1F4B', category: 'gift-packs', price: 390, shade: '#EBC3D2',
    name: ['Coffret anniversaire', 'علبة هدية عيد ميلاد', 'Birthday gift box'],
    text: ['Un rouge à lèvres, un gloss et une bougie parfumée, emballés avec un ruban. Indiquez le prénom pour la carte dans la note.', 'أحمر شفاه وملمع شفاه وشمعة معطرة، مغلفة بشريط. اكتبي الاسم المطلوب على البطاقة في الملاحظة.', 'A lipstick, a gloss and a scented candle, wrapped and tied. Tell us the name for the card in your order note.'],
    options: [] },
  { id: 'glass-lip-gloss', art: 'gloss', colour: '#D9506F', category: 'makeup', price: 95, shade: '#FBD3D6',
    name: ['Gloss effet miroir', 'ملمع شفاه زجاجي', 'Glass lip gloss'],
    text: ['Très brillant, sans coller. À porter seul ou sur un rouge à lèvres mat.', 'لمعان عالٍ دون لزوجة. ضعيه وحده أو فوق أحمر شفاه مطفي.', 'High shine without the stick. Wear it alone or over a matte lipstick.'],
    options: [[['Eau de rose', 'ماء الورد', 'Rosewater'], '#D9506F'], [['Pêche', 'خوخي', 'Peach'], '#E58A6B'], [['Fruits rouges', 'توتي', 'Berry'], '#8E1F4B']] },
  { id: 'pearl-drop-earrings', art: 'earrings', colour: '#B5174B', category: 'accessories', price: 149, shade: '#F7DAD3',
    name: ['Boucles d’oreilles perle', 'أقراط لؤلؤ متدلية', 'Pearl drop earrings'],
    text: ['Une perle en haut, une goutte colorée en bas. Assez légères pour toute une soirée.', 'لؤلؤة في الأعلى وقطرة ملونة في الأسفل. خفيفة تكفي لسهرة كاملة.', 'Pearl on top, coloured drop below. Light enough for a whole evening.'],
    options: [[['Rubis', 'ياقوتي', 'Ruby'], '#B5174B'], [['Émeraude', 'زمردي', 'Emerald'], '#1F7A5C']] },
  { id: 'petal-blush-compact', art: 'blush', colour: '#E07A85', category: 'makeup', price: 135, shade: '#FAD5D3',
    name: ['Blush compact pétale', 'أحمر خدود مضغوط', 'Petal blush compact'],
    text: ['Une poudre compacte à moduler, du voile léger au teint rosé. Miroir à l’intérieur.', 'بودرة مضغوطة تتدرج من لمسة خفيفة إلى لون واضح. مرآة في الداخل.', 'Pressed powder that builds from a hint to a flush. Mirror inside.'],
    options: [[['Pivoine', 'فاوانيا', 'Peony'], '#E07A85'], [['Abricot', 'مشمشي', 'Apricot'], '#E8956F']] },
  { id: 'everyday-tote', art: 'tote', colour: '#C98A5E', category: 'bags', price: 420, shade: '#F3DAC6',
    name: ['Cabas de tous les jours', 'حقيبة يومية كبيرة', 'Everyday tote'],
    text: ['De la place pour un ordinateur, un foulard et tout le reste. Le ruban de soie se détache.', 'تتسع لحاسوب ووشاح وكل ما تحتاجينه. الشريط الحريري قابل للنزع.', 'Room for a laptop, a scarf and everything else. The silk ribbon comes off.'],
    options: [[CARAMEL, '#C98A5E'], [BLACK, '#2B2126']] },
  { id: 'first-makeup-set', art: 'pouch-set', colour: '#D98C9B', category: 'gift-packs', price: 360, shade: '#F6D5DA',
    name: ['Premier kit maquillage', 'طقم المكياج الأول', 'First makeup set'],
    text: ['Rouge à lèvres, gloss et pinceau à blush dans une trousse zippée. Parfait pour débuter ou pour voyager.', 'أحمر شفاه وملمع وفرشاة خدود في حقيبة بسحّاب. مناسب للبداية أو للسفر.', 'Lipstick, gloss and a blush brush in a zip pouch. A good first set, or a handy travel one.'],
    options: [] },
  { id: 'lift-mascara', art: 'mascara', colour: '#6B2455', category: 'makeup', price: 109.5, shade: '#E3C6DA',
    name: ['Mascara liftant', 'ماسكارا لرفع الرموش', 'Lift mascara'],
    text: ['Allonge et recourbe, et s’enlève à l’eau tiède.', 'تطيل الرموش وترفعها، وتزول بالماء الدافئ.', 'Lengthens and curls, and comes off with warm water.'],
    options: [] },
  { id: 'silk-feel-scarf', art: 'scarf', colour: '#C2503A', category: 'accessories', price: 159, shade: '#F6CFC2',
    name: ['Foulard toucher soie', 'وشاح بملمس الحرير', 'Silk-feel scarf'],
    text: ['Au cou, dans les cheveux ou noué au sac. 70 × 70 cm.', 'للرقبة أو الشعر أو الحقيبة. 70 × 70 سم.', 'Wear it on your neck, your hair or your bag. 70 by 70 cm.'],
    options: [[['Corail', 'مرجاني', 'Coral'], '#C2503A'], [PLUM, '#6B2455']] },
  { id: 'gel-shine-nail-polish', art: 'polish', colour: '#A3123A', category: 'makeup', price: 59, shade: '#F2BECA',
    name: ['Vernis brillance gel', 'طلاء أظافر بلمعان الجل', 'Gel-shine nail polish'],
    text: ['Deux couches, cinq minutes, sans lampe.', 'طبقتان، خمس دقائق، دون مصباح.', 'Two coats, five minutes, no lamp needed.'],
    options: [[['Cerise', 'كرزي', 'Cherry'], '#A3123A'], [['Nude', 'نيود', 'Nude'], '#D2A08C'], [PLUM, '#5B1F52']] },
  { id: 'satin-evening-clutch', art: 'clutch', colour: '#B98A3E', category: 'bags', price: 289, shade: '#F1DDB4', soldOut: true,
    name: ['Pochette de soirée satin', 'حقيبة سهرة من الساتان', 'Satin evening clutch'],
    text: ['Satin plissé et fermoir perle. Contient un téléphone, des cartes et un rouge à lèvres.', 'ساتان مطوي بمشبك من اللؤلؤ. تتسع لهاتف وبطاقات وأحمر شفاه.', 'Pleated satin with a pearl clasp. Holds a phone, cards and a lipstick.'],
    options: [[['Doré', 'ذهبي', 'Gold'], '#B98A3E'], [['Nuit', 'ليلي', 'Night'], '#2B2340']] },
];

const quote = (value) => `'${String(value).replaceAll("'", "''")}'`;
const text = ([fr, ar, en]) => ({ fr, ar, en });
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const START = 1_798_700_000;

mkdirSync(new URL('public/samples/', root), { recursive: true });
mkdirSync(new URL('db/samples/', root), { recursive: true });
const rows = products.map((product, index) => {
  writeFileSync(new URL(`public/samples/${product.art}.svg`, root), art[product.art](product.colour));
  const time = START - index * 60;
  const options = product.options.map(([name, hex]) => ({ id: slug(name[2]), name: text(name), hex }));
  const before = [product.id, JSON.stringify(text(product.name)), JSON.stringify(text(product.text)), product.category];
  const after = [product.shade, JSON.stringify(options), JSON.stringify([`/samples/${product.art}.svg`])];
  return `(${before.map(quote).join(', ')}, ${Math.round(product.price * 100)}, ${after.map(quote).join(', ')}, ${product.soldOut ? 1 : 0}, ${time}, ${time})`;
});

writeFileSync(
  new URL('db/samples/0002_sample_products.sql', root),
  `-- Written by "npm run art". Adds the sample products in three languages.
INSERT INTO products
  (id, name, description, category, price_cents, shade, options, photos, sold_out, created_at, updated_at)
VALUES
${rows.join(',\n')}
ON CONFLICT (id) DO UPDATE SET
  name = excluded.name, description = excluded.description, category = excluded.category,
  price_cents = excluded.price_cents, shade = excluded.shade, options = excluded.options,
  photos = excluded.photos, sold_out = excluded.sold_out;
`,
);
console.log(`Drew ${rows.length} products.`);
