// Generates the PWA icons (purple tile, white rising-arrow mark).
// Pure shapes, no fonts — renders identically anywhere. Run: npm run icons
import sharp from 'sharp';
import { mkdirSync } from 'fs';

const svg = (pad) => `
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${pad ? 0 : 110}" fill="#1a1d29"/>
  <rect x="24" y="24" width="464" height="464" rx="96" fill="#6d5ef2" opacity="0.12"/>
  <path d="M96 352 L208 240 L272 304 L416 160" stroke="#6d5ef2" stroke-width="44"
        stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <path d="M416 160 L416 236 M416 160 L340 160" stroke="#6d5ef2" stroke-width="44"
        stroke-linecap="round" fill="none"/>
  <circle cx="96" cy="352" r="30" fill="#e8eaf2"/>
</svg>`;

mkdirSync('public/icons', { recursive: true });

for (const size of [180, 192, 512]) {
  await sharp(Buffer.from(svg(false))).resize(size, size).png().toFile(`public/icons/icon-${size}.png`);
}
// Maskable: full-bleed background so iOS/Android can crop freely.
await sharp(Buffer.from(svg(true))).resize(512, 512).png().toFile('public/icons/icon-512-maskable.png');
console.log('icons written to public/icons/');
