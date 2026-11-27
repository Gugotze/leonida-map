import sharp from 'sharp';

const art = (pad) => {
  const s = 512, r = 150 - pad * 0.25, cx = 256, cy = 300 - pad * 0.1;
  const stripes = [0, 1, 2, 3].map(i => `<rect x="0" y="${cy + 18 + i * 26}" width="${s}" height="${8 + i * 3}" fill="#0B2430"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}">
  <defs>
    <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F7C948"/><stop offset="0.55" stop-color="#FF6A4D"/><stop offset="1" stop-color="#FF8EB8"/>
    </linearGradient>
    <clipPath id="c"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
  </defs>
  <rect width="${s}" height="${s}" fill="#0B2430"/>
  <g clip-path="url(#c)"><rect x="0" y="0" width="${s}" height="${s}" fill="url(#sun)"/>${stripes}</g>
  <path d="M0 ${cy + r * 0.62} Q128 ${cy + r * 0.45} 256 ${cy + r * 0.62} T512 ${cy + r * 0.62} V512 H0Z" fill="#12343F"/>
  <path d="M0 ${cy + r * 0.62} Q128 ${cy + r * 0.45} 256 ${cy + r * 0.62} T512 ${cy + r * 0.62}" fill="none" stroke="#4FD1C5" stroke-width="6"/>
</svg>`;
};

const out = [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['apple-touch-icon.png', 180, 0], ['icon-maskable-512.png', 512, 60]];
for (const [name, size, pad] of out) await sharp(Buffer.from(art(pad))).resize(size, size).png().toFile(`public/icons/${name}`);
console.log('icons ok');
