// Renders app icon / splash / adaptive icons from SVG using @resvg/resvg-js.
// Concept: cream "home" outline with 3 ledger lines (the register) on green.
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

const OUT = path.join(__dirname, '..', 'assets', 'images');
const GREEN_TOP = '#23795A';
const GREEN_BOT = '#134F38';
const GREEN_SOLID = '#1B6B4C';
const CREAM = '#F3ECD9';

// House outline + ledger lines, drawn in a 1024 box (spans x 312..712, y 296..712)
function house(color) {
  return `
  <g fill="none" stroke="${color}" stroke-width="50" stroke-linejoin="round" stroke-linecap="round">
    <path d="M312 714 L312 452 L512 296 L712 452 L712 714 Z"/>
  </g>
  <g stroke="${color}" stroke-width="30" stroke-linecap="round">
    <line x1="392" y1="512" x2="636" y2="512"/>
    <line x1="392" y1="576" x2="636" y2="576"/>
    <line x1="392" y1="640" x2="560" y2="640"/>
  </g>`;
}

function wrap(scale, inner) {
  return `<g transform="translate(512 512) scale(${scale}) translate(-512 -512)">${inner}</g>`;
}

// full-bleed icon: green gradient + house
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${GREEN_TOP}"/><stop offset="1" stop-color="${GREEN_BOT}"/>
  </linearGradient></defs>
  <rect width="1024" height="1024" fill="url(#g)"/>
  ${wrap(1.18, house(CREAM))}
</svg>`;

// adaptive foreground: transparent, house scaled into safe zone
const fgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  ${wrap(1.30, house(CREAM))}
</svg>`;

// adaptive monochrome: transparent, white house
const monoSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  ${wrap(1.30, house('#FFFFFF'))}
</svg>`;

// adaptive background: solid green
const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="${GREEN_SOLID}"/>
</svg>`;

// splash: transparent, cream house (shown small on green splash bg)
const splashSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  ${wrap(1.05, house(CREAM))}
</svg>`;

// favicon: green + house
const favSvg = iconSvg;

function render(svg, file, width) {
  const r = new Resvg(svg, { fitTo: { mode: 'width', value: width }, background: 'rgba(0,0,0,0)' });
  fs.writeFileSync(path.join(OUT, file), r.render().asPng());
  console.log('wrote', file, width + 'px');
}

render(iconSvg, 'icon.png', 1024);
render(fgSvg, 'android-icon-foreground.png', 1024);
render(monoSvg, 'android-icon-monochrome.png', 1024);
render(bgSvg, 'android-icon-background.png', 1024);
render(splashSvg, 'splash-icon.png', 1024);
render(favSvg, 'favicon.png', 196);
console.log('done');
