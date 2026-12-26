'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Resvg } = require('@resvg/resvg-js');

function escXml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapLines(text, maxChars) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length <= maxChars) {
      cur = (cur + ' ' + w).trim();
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

function renderMouthSvg(viseme, cx, cy) {
  switch (viseme) {
    case 'A':
      return `<ellipse cx="${cx}" cy="${cy + 3}" rx="12" ry="10" fill="#B91C1C" stroke="#1F2937" stroke-width="3"/>
              <ellipse cx="${cx}" cy="${cy + 8}" rx="7" ry="4" fill="#FCA5A5"/>`;
    case 'O':
      return `<circle cx="${cx}" cy="${cy + 3}" r="9" fill="#B91C1C" stroke="#1F2937" stroke-width="3"/>`;
    case 'E':
      return `<path d="M${cx - 13} ${cy} Q${cx} ${cy + 14} ${cx + 13} ${cy} Z" fill="#B91C1C" stroke="#1F2937" stroke-width="3"/>`;
    case 'I':
      return `<rect x="${cx - 12}" y="${cy - 1}" width="24" height="8" rx="4" fill="#FFFFFF" stroke="#1F2937" stroke-width="3"/>`;
    case 'U':
      return `<circle cx="${cx}" cy="${cy + 3}" r="6" fill="#B91C1C" stroke="#1F2937" stroke-width="3"/>`;
    default:
      return `<path d="M${cx - 10} ${cy + 1} Q${cx} ${cy + 9} ${cx + 10} ${cy + 1}" fill="none" stroke="#1F2937" stroke-width="3.5" stroke-linecap="round"/>`;
  }
}

function renderCharacterSvg(name, x, y, scale, bobY, isBlinking, viseme, isActive) {
  const eyeSvg = isBlinking
    ? `<path d="M-24 -6 Q-18 -1 -12 -6" fill="none" stroke="#1F2937" stroke-width="4" stroke-linecap="round"/>
       <path d="M12 -6 Q18 -1 24 -6" fill="none" stroke="#1F2937" stroke-width="4" stroke-linecap="round"/>`
    : `<circle cx="-18" cy="-6" r="7" fill="#1F2937"/><circle cx="-15" cy="-9" r="2.5" fill="#FFFFFF"/>
       <circle cx="18" cy="-6" r="7" fill="#1F2937"/><circle cx="21" cy="-9" r="2.5" fill="#FFFFFF"/>`;

  const mouth = renderMouthSvg(isActive ? viseme : 'REST', 0, 14);
  const glow = isActive ? `<circle cx="0" cy="10" r="84" fill="#FFFFFF" opacity="0.16"/>` : '';

  if (name === 'Kiki') {
    // Cute pastel bunny
    return `
      <g transform="translate(${x}, ${y + bobY}) scale(${scale})">
        ${glow}
        <ellipse cx="-24" cy="-78" rx="15" ry="42" fill="#FFF1F2" stroke="#1F2937" stroke-width="4" transform="rotate(-10 -24 -78)"/>
        <ellipse cx="-24" cy="-76" rx="7" ry="28" fill="#FDA4AF" transform="rotate(-10 -24 -78)"/>
        <ellipse cx="24" cy="-78" rx="15" ry="42" fill="#FFF1F2" stroke="#1F2937" stroke-width="4" transform="rotate(10 24 -78)"/>
        <ellipse cx="24" cy="-76" rx="7" ry="28" fill="#FDA4AF" transform="rotate(10 24 -78)"/>
        <ellipse cx="0" cy="78" rx="44" ry="48" fill="#38BDF8" stroke="#1F2937" stroke-width="4"/>
        <circle cx="0" cy="0" r="54" fill="#FFF1F2" stroke="#1F2937" stroke-width="4"/>
        <circle cx="-30" cy="8" r="9" fill="#FDA4AF" opacity="0.7"/>
        <circle cx="30" cy="8" r="9" fill="#FDA4AF" opacity="0.7"/>
        ${eyeSvg}
        <ellipse cx="0" cy="4" rx="5" ry="3.5" fill="#FB7185"/>
        ${mouth}
      </g>`;
  }

  if (name === 'Bobo') {
    // Cute warm teddy bear
    return `
      <g transform="translate(${x}, ${y + bobY}) scale(${scale})">
        ${glow}
        <circle cx="-40" cy="-42" r="20" fill="#B45309" stroke="#1F2937" stroke-width="4"/>
        <circle cx="-40" cy="-42" r="10" fill="#FDE68A"/>
        <circle cx="40" cy="-42" r="20" fill="#B45309" stroke="#1F2937" stroke-width="4"/>
        <circle cx="40" cy="-42" r="10" fill="#FDE68A"/>
        <ellipse cx="0" cy="78" rx="48" ry="48" fill="#92400E" stroke="#1F2937" stroke-width="4"/>
        <rect x="-36" y="42" width="72" height="16" rx="8" fill="#EF4444" stroke="#1F2937" stroke-width="3"/>
        <circle cx="0" cy="0" r="54" fill="#B45309" stroke="#1F2937" stroke-width="4"/>
        <ellipse cx="0" cy="14" rx="26" ry="20" fill="#FEF3C7"/>
        ${eyeSvg}
        <ellipse cx="0" cy="3" rx="7" ry="5" fill="#1F2937"/>
        ${mouth}
      </g>`;
  }

  // Default: Mochi (cute golden-cream kitten)
  return `
    <g transform="translate(${x}, ${y + bobY}) scale(${scale})">
      ${glow}
      <polygon points="-48,-24 -38,-72 -6,-42" fill="#FBBF24" stroke="#1F2937" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="-40,-30 -35,-58 -16,-40" fill="#FCA5A5"/>
      <polygon points="48,-24 38,-72 6,-42" fill="#FBBF24" stroke="#1F2937" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="40,-30 35,-58 16,-40" fill="#FCA5A5"/>
      <ellipse cx="0" cy="78" rx="46" ry="48" fill="#10B981" stroke="#1F2937" stroke-width="4"/>
      <circle cx="0" cy="54" r="9" fill="#FBBF24" stroke="#1F2937" stroke-width="3"/>
      <circle cx="0" cy="0" r="56" fill="#FDE68A" stroke="#1F2937" stroke-width="4"/>
      <path d="M-12 -52 L-12 -36 M0 -55 L0 -35 M12 -52 L12 -36" stroke="#D97706" stroke-width="5" stroke-linecap="round"/>
      <circle cx="-32" cy="10" r="9" fill="#FB7185" opacity="0.55"/>
      <circle cx="32" cy="10" r="9" fill="#FB7185" opacity="0.55"/>
      <path d="M-58 4 L-40 6 M-56 14 L-40 13 M58 4 L40 6 M56 14 L40 13" stroke="#1F2937" stroke-width="3" stroke-linecap="round"/>
      ${eyeSvg}
      <polygon points="-5,2 5,2 0,8" fill="#F43F5E"/>
      ${mouth}
    </g>`;
}

function renderBackgroundSvg(bgAssetId, w, h, t) {
  const cloudShift = (t * 22) % (w + 180);

  if (bgAssetId === 'pr_2') {
    // Dapur Hangat Pastel
    return `
      <rect width="${w}" height="${h}" fill="#FEF3C7"/>
      <rect x="0" y="${Math.round(h * 0.62)}" width="${w}" height="${Math.round(h * 0.38)}" fill="#FDE68A"/>
      <rect x="${Math.round(w * 0.1)}" y="${Math.round(h * 0.1)}" width="${Math.round(w * 0.35)}" height="${Math.round(h * 0.28)}" rx="14" fill="#BAE6FD" stroke="#92400E" stroke-width="6"/>
      <line x1="${Math.round(w * 0.275)}" y1="${Math.round(h * 0.1)}" x2="${Math.round(w * 0.275)}" y2="${Math.round(h * 0.38)}" stroke="#92400E" stroke-width="5"/>
      <line x1="${Math.round(w * 0.1)}" y1="${Math.round(h * 0.24)}" x2="${Math.round(w * 0.45)}" y2="${Math.round(h * 0.24)}" stroke="#92400E" stroke-width="5"/>
      <rect x="0" y="${Math.round(h * 0.62)}" width="${w}" height="14" fill="#D97706"/>
    `;
  }

  if (bgAssetId === 'pr_3') {
    // Living Room Cozy Fort
    return `
      <rect width="${w}" height="${h}" fill="#312E81"/>
      <rect x="0" y="${Math.round(h * 0.64)}" width="${w}" height="${Math.round(h * 0.36)}" fill="#4338CA"/>
      <polygon points="${Math.round(w * 0.08)},${Math.round(h * 0.64)} ${Math.round(w * 0.5)},${Math.round(h * 0.18)} ${Math.round(w * 0.92)},${Math.round(h * 0.64)}" fill="#6366F1" opacity="0.55" stroke="#C7D2FE" stroke-width="5"/>
      <circle cx="${Math.round(w * 0.22)}" cy="${Math.round(h * 0.14)}" r="7" fill="#FDE047"/>
      <circle cx="${Math.round(w * 0.42)}" cy="${Math.round(h * 0.11)}" r="7" fill="#FDE047"/>
      <circle cx="${Math.round(w * 0.62)}" cy="${Math.round(h * 0.11)}" r="7" fill="#FDE047"/>
      <circle cx="${Math.round(w * 0.80)}" cy="${Math.round(h * 0.14)}" r="7" fill="#FDE047"/>
    `;
  }

  // Default pr_1: Taman Kompleks Siang (Bright Pastel Park)
  return `
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#38BDF8"/>
        <stop offset="100%" stop-color="#E0F2FE"/>
      </linearGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#sky)"/>
    <circle cx="${Math.round(w * 0.84)}" cy="${Math.round(h * 0.12)}" r="${Math.round(Math.min(w, h) * 0.08)}" fill="#FDE047" opacity="0.95"/>
    <g transform="translate(${Math.round(cloudShift - 120)}, ${Math.round(h * 0.10)})" opacity="0.92">
      <ellipse cx="45" cy="24" rx="40" ry="18" fill="#FFFFFF"/>
      <circle cx="32" cy="16" r="18" fill="#FFFFFF"/>
      <circle cx="58" cy="18" r="15" fill="#FFFFFF"/>
    </g>
    <g transform="translate(${Math.round(((cloudShift + w * 0.48) % (w + 180)) - 120)}, ${Math.round(h * 0.20)})" opacity="0.82">
      <ellipse cx="45" cy="24" rx="34" ry="15" fill="#FFFFFF"/>
      <circle cx="34" cy="17" r="15" fill="#FFFFFF"/>
      <circle cx="54" cy="18" r="12" fill="#FFFFFF"/>
    </g>
    <ellipse cx="${Math.round(w * 0.25)}" cy="${Math.round(h * 0.72)}" rx="${Math.round(w * 0.55)}" ry="${Math.round(h * 0.18)}" fill="#4ADE80"/>
    <ellipse cx="${Math.round(w * 0.78)}" cy="${Math.round(h * 0.75)}" rx="${Math.round(w * 0.55)}" ry="${Math.round(h * 0.19)}" fill="#22C55E"/>
    <rect x="0" y="${Math.round(h * 0.72)}" width="${w}" height="${Math.round(h * 0.28)}" fill="#16A34A"/>
  `;
}

/**
 * Render an entire sequence of 2.5D illustrated PNG frames synced to dialogue segments & visemes.
 */
function renderCartoonFrames({ width, height, fps = 12, totalDurationSec, segments, episode, framesDir }) {
  fs.mkdirSync(framesDir, { recursive: true });
  const totalFrames = Math.max(12, Math.ceil(totalDurationSec * fps));
  const isVertical = height > width;
  const charScale = isVertical ? (width / 480) * 1.12 : (height / 480) * 1.05;
  const companionName = episode.channelId === 'ch_en' ? 'Bobo' : 'Kiki';

  for (let f = 0; f < totalFrames; f++) {
    const t = f / fps;
    const activeSeg = segments.find(s => t >= s.startSec && t < s.endSec) || segments[segments.length - 1];
    const localT = activeSeg ? Math.max(0, t - activeSeg.startSec) : 0;

    // Pick viseme from active segment timeline
    let viseme = 'REST';
    if (activeSeg && activeSeg.visemes && activeSeg.visemes.length) {
      for (let i = activeSeg.visemes.length - 1; i >= 0; i--) {
        if (localT >= activeSeg.visemes[i].t) {
          viseme = activeSeg.visemes[i].v;
          break;
        }
      }
    }

    const activeSpeaker = activeSeg?.speaker || 'Mochi';
    const mochiActive = activeSpeaker === 'Mochi' || activeSpeaker === 'Visual';
    const compActive = activeSpeaker === companionName;

    const bobMochi = Math.sin(t * 4.2) * (mochiActive ? 8 : 3);
    const bobComp = Math.sin(t * 3.8 + 1.2) * (compActive ? 8 : 3);
    const blinkMochi = (f % 38) === 0 || (f % 38) === 1;
    const blinkComp = ((f + 17) % 44) === 0;

    const charY = Math.round(height * (isVertical ? 0.56 : 0.58));
    const mochiX = Math.round(width * (isVertical ? 0.34 : 0.36));
    const compX = Math.round(width * (isVertical ? 0.68 : 0.64));

    const subText = activeSeg?.text || episode.title;
    const subLines = wrapLines(subText, isVertical ? 28 : 48);
    const subBoxH = 30 + subLines.length * (isVertical ? 26 : 24);
    const subBoxY = height - subBoxH - Math.round(height * 0.05);
    const fontSize = isVertical ? 20 : 19;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
        ${renderBackgroundSvg(episode.bgAssetId || 'pr_1', width, height, t)}

        <!-- Top Episode Pill -->
        <rect x="18" y="18" width="${Math.min(width - 36, 320)}" height="34" rx="17" fill="#0F1115" opacity="0.72"/>
        <text x="34" y="40" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" font-weight="bold" fill="#FDE68A">${escXml(episode.id)} • ${escXml(episode.title.slice(0, 28))}</text>

        <!-- Characters -->
        ${renderCharacterSvg('Mochi', mochiX, charY, charScale, bobMochi, blinkMochi, viseme, mochiActive)}
        ${renderCharacterSvg(companionName, compX, charY, charScale * 0.96, bobComp, blinkComp, viseme, compActive)}

        <!-- Subtitle Box -->
        <rect x="${Math.round(width * 0.05)}" y="${subBoxY}" width="${Math.round(width * 0.90)}" height="${subBoxH}" rx="14" fill="#0F1115" opacity="0.82"/>
        <rect x="${Math.round(width * 0.08)}" y="${subBoxY - 14}" width="110" height="24" rx="12" fill="${episode.channelId === 'ch_en' ? '#6366F1' : '#10B981'}"/>
        <text x="${Math.round(width * 0.08) + 55}" y="${subBoxY + 3}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" font-weight="bold" fill="#FFFFFF">${escXml(activeSpeaker)}</text>
        ${subLines.map((line, i) =>
          `<text x="${Math.round(width * 0.5)}" y="${subBoxY + 32 + i * (fontSize + 5)}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="${fontSize}" font-weight="bold" fill="#FFFFFF">${escXml(line)}</text>`
        ).join('')}
      </svg>
    `;

    const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: width } });
    const pngData = resvg.render().asPng();
    const frameFile = path.join(framesDir, `frame_${String(f).padStart(5, '0')}.png`);
    fs.writeFileSync(frameFile, pngData);
  }

  return { totalFrames, fps };
}

module.exports = {
  renderCartoonFrames
};
