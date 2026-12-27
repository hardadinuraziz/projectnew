'use strict';

/**
 * KartunStudio Browser 2.5D Cartoon Video Renderer (100% Free, Zero Backend, Works on Android Chrome)
 * Renders illustrated 2.5D cartoon characters (Mochi, Kiki, Bobo), parallax backgrounds,
 * blinking eyes, 6-shape lip-sync mouths, subtitles, and cheerful procedural BGM/SFX
 * directly into a playable & downloadable MP4/WebM video + .srt subtitle file.
 */
(function (global) {
  function wrapText(ctx, text, maxWidth) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width <= maxWidth) {
        cur = test;
      } else {
        if (cur) lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines.slice(0, 3);
  }

  function buildVisemes(text, durationSec) {
    const clean = String(text || '').toUpperCase().replace(/[^A-Z ]/g, '');
    const map = { A: 'A', E: 'E', I: 'I', O: 'O', U: 'U', M: 'M', B: 'M', P: 'M', ' ': 'REST' };
    const chars = clean.split('');
    if (!chars.length) return [{ t: 0, v: 'REST' }];
    const step = durationSec / chars.length;
    return chars.map((ch, idx) => ({ t: idx * step, v: map[ch] || (idx % 2 === 0 ? 'A' : 'E') }));
  }

  function formatSrtTime(sec) {
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(Math.floor(sec % 60)).padStart(2, '0');
    const ms = String(Math.floor((sec % 1) * 1000)).padStart(3, '0');
    return `${h}:${m}:${s},${ms}`;
  }

  function buildSrtBlobUrl(segments) {
    const srtText = segments.map((seg, idx) =>
      `${idx + 1}\n${formatSrtTime(seg.startSec)} --> ${formatSrtTime(Math.max(seg.startSec + 0.2, seg.endSec - 0.08))}\n${seg.speaker ? `${seg.speaker}: ` : ''}${seg.text}\n`
    ).join('\n');
    return URL.createObjectURL(new Blob([srtText], { type: 'text/plain;charset=utf-8' }));
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBackground(ctx, bgAssetId, w, h, t) {
    const cloudShift = (t * 28) % (w + 180);

    if (bgAssetId === 'beach') {
      const grad = ctx.createLinearGradient(0, 0, 0, h * 0.68);
      grad.addColorStop(0, '#FB923C'); grad.addColorStop(0.55, '#FDE68A'); grad.addColorStop(1, '#38BDF8');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FEF08A'; ctx.beginPath(); ctx.arc(w * 0.78, h * 0.22, Math.min(w, h) * 0.085, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0284C7'; ctx.fillRect(0, h * 0.54, w, h * 0.16);
      ctx.fillStyle = '#FCD34D'; ctx.fillRect(0, h * 0.68, w, h * 0.32);
      return;
    }

    if (bgAssetId === 'forest') {
      ctx.fillStyle = '#BAE6FD'; ctx.fillRect(0, 0, w, h);
      const cols = ['#EF4444', '#F59E0B', '#FACC15', '#22C55E', '#3B82F6', '#A855F7'];
      cols.forEach((c, i) => {
        ctx.strokeStyle = c; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(w * 0.5, h * 0.66, Math.min(w, h) * 0.45 - i * 8, Math.PI, 0); ctx.stroke();
      });
      ctx.fillStyle = '#15803D'; ctx.fillRect(0, h * 0.66, w, h * 0.34);
      for (const tx of [0.12, 0.86]) {
        ctx.fillStyle = '#78350F'; ctx.fillRect(w * tx - 8, h * 0.54, 16, h * 0.14);
        ctx.fillStyle = '#16A34A'; ctx.beginPath(); ctx.arc(w * tx, h * 0.48, 34, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }

    if (bgAssetId === 'classroom') {
      ctx.fillStyle = '#FEF9C3'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#14532D'; ctx.strokeStyle = '#92400E'; ctx.lineWidth = 7;
      drawRoundedRect(ctx, w * 0.12, h * 0.12, w * 0.76, h * 0.34, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FDE68A'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('A B C  •  1 2 3', w * 0.5, h * 0.30);
      ctx.fillStyle = '#FDBA74'; ctx.fillRect(0, h * 0.66, w, h * 0.34);
      return;
    }

    if (bgAssetId === 'night_park') {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#0F172A'); grad.addColorStop(0.65, '#1E1B4B'); grad.addColorStop(1, '#064E3B');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FEF08A'; ctx.beginPath(); ctx.arc(w * 0.80, h * 0.14, 28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F172A'; ctx.beginPath(); ctx.arc(w * 0.80 + 10, h * 0.14 - 4, 24, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = `rgba(254, 240, 138, ${0.45 + 0.5 * Math.sin(t * 3 + i)})`;
        ctx.beginPath(); ctx.arc((w * (i * 0.073 + 0.05)) % w, h * (0.08 + (i % 5) * 0.08), 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#065F46'; ctx.fillRect(0, h * 0.70, w, h * 0.30);
      return;
    }

    if (bgAssetId === 'clouds') {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#60A5FA'); grad.addColorStop(1, '#FCE7F3');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        const cx = ((cloudShift + i * (w * 0.25)) % (w + 160)) - 80;
        const cy = h * (0.68 + (i % 2) * 0.08);
        ctx.beginPath(); ctx.ellipse(cx, cy, 70, 32, 0, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }

    if (bgAssetId === 'pr_2') {
      // Dapur Hangat Pastel
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(0, h * 0.62, w, h * 0.38);
      ctx.fillStyle = '#BAE6FD';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 5;
      drawRoundedRect(ctx, w * 0.1, h * 0.1, w * 0.35, h * 0.26, 12);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.275, h * 0.1); ctx.lineTo(w * 0.275, h * 0.36);
      ctx.moveTo(w * 0.1, h * 0.23); ctx.lineTo(w * 0.45, h * 0.23);
      ctx.stroke();
      ctx.fillStyle = '#D97706';
      ctx.fillRect(0, h * 0.62, w, 12);
      return;
    }

    if (bgAssetId === 'pr_3') {
      // Living Room Cozy Fort
      ctx.fillStyle = '#312E81';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#4338CA';
      ctx.fillRect(0, h * 0.64, w, h * 0.36);
      ctx.fillStyle = 'rgba(99, 102, 241, 0.55)';
      ctx.strokeStyle = '#C7D2FE';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w * 0.08, h * 0.64);
      ctx.lineTo(w * 0.5, h * 0.18);
      ctx.lineTo(w * 0.92, h * 0.64);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const lights = [[0.22, 0.14], [0.42, 0.11], [0.62, 0.11], [0.80, 0.14]];
      for (const [lx, ly] of lights) {
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(w * lx, h * ly, 6 + Math.sin(t * 4 + lx * 10) * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    // Default pr_1: Taman Kompleks Siang
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#38BDF8');
    grad.addColorStop(0.65, '#E0F2FE');
    grad.addColorStop(1, '#16A34A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Sun
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(w * 0.84, h * 0.12, Math.min(w, h) * 0.075, 0, Math.PI * 2);
    ctx.fill();

    // Clouds
    const drawCloud = (cx, cy, sc) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath(); ctx.ellipse(45, 24, 38, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(32, 16, 17, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(58, 18, 14, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    drawCloud(cloudShift - 120, h * 0.10, 1);
    drawCloud(((cloudShift + w * 0.5) % (w + 180)) - 120, h * 0.20, 0.82);

    // Hills
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath(); ctx.ellipse(w * 0.25, h * 0.72, w * 0.55, h * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath(); ctx.ellipse(w * 0.78, h * 0.75, w * 0.55, h * 0.19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
  }

  function drawMouth(ctx, viseme, y) {
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#1F2937';
    if (viseme === 'A') {
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath(); ctx.ellipse(0, y + 3, 11, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FCA5A5';
      ctx.beginPath(); ctx.ellipse(0, y + 7, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    } else if (viseme === 'O') {
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath(); ctx.arc(0, y + 3, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (viseme === 'E') {
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath(); ctx.moveTo(-12, y); ctx.quadraticCurveTo(0, y + 14, 12, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (viseme === 'I') {
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, -11, y - 1, 22, 8, 4); ctx.fill(); ctx.stroke();
    } else if (viseme === 'U') {
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath(); ctx.arc(0, y + 3, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-10, y + 1); ctx.quadraticCurveTo(0, y + 9, 10, y + 1); ctx.stroke();
    }
  }

  function drawEyes(ctx, isBlinking) {
    ctx.strokeStyle = '#1F2937';
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    if (isBlinking) {
      ctx.beginPath(); ctx.moveTo(-24, -6); ctx.quadraticCurveTo(-18, -1, -12, -6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, -6); ctx.quadraticCurveTo(18, -1, 24, -6); ctx.stroke();
    } else {
      for (const ex of [-18, 18]) {
        ctx.fillStyle = '#1F2937';
        ctx.beginPath(); ctx.arc(ex, -6, 6.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(ex + 2.5, -9, 2.3, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawCharacter(ctx, name, x, y, scale, t, isBlinking, viseme, isActive, phaseOffset = 0) {
    const phase = t * (isActive ? 4.4 : 2.6) + phaseOffset;
    const hop = isActive ? Math.abs(Math.sin(phase)) * 18 : Math.abs(Math.sin(phase)) * 4;
    const stretchY = isActive ? 1 + 0.07 * Math.sin(phase * 2 - 0.6) : 1 + 0.02 * Math.sin(phase * 2);
    const squashX = 1 / Math.sqrt(stretchY);
    const tilt = isActive ? Math.sin(t * 3.1 + phaseOffset) * 0.09 : Math.sin(t * 1.4 + phaseOffset) * 0.03;
    const armWave = isActive ? Math.sin(t * 9.5 + phaseOffset) * 0.45 : Math.sin(t * 2.2 + phaseOffset) * 0.1;

    ctx.save();
    // Soft ground shadow that shrinks as character hops
    const shadowScale = Math.max(0.65, 1 - hop / 60);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y + 116 * scale, 48 * scale * shadowScale, 12 * scale * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(x, y - hop);
    ctx.rotate(tilt);
    ctx.scale(scale * squashX, scale * stretchY);

    if (isActive) {
      ctx.fillStyle = 'rgba(255,255,255,0.20)';
      ctx.beginPath(); ctx.arc(0, 10, 86, 0, Math.PI * 2); ctx.fill();
    }

    // Animated waving arms behind/beside body
    ctx.strokeStyle = '#1F2937';
    ctx.lineWidth = 4;
    const armColor = name === 'Kiki' ? '#FFF1F2' : name === 'Bobo' ? '#B45309' : name === 'fox' ? '#F97316' : name === 'penguin' ? '#1E293B' : name === 'dino' ? '#4ADE80' : name === 'panda' ? '#111827' : name === 'robot' ? '#7DD3FC' : '#FDE68A';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 40, 62);
      ctx.rotate(side * (0.45 + armWave * (side === 1 ? 1 : 0.5)));
      ctx.fillStyle = armColor;
      ctx.beginPath();
      ctx.ellipse(side * 12, 8, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Cute wagging tail for cat/fox/dino
    if (name === 'Mochi' || name === 'fox' || name === 'dino') {
      ctx.save();
      ctx.translate(-36, 92);
      ctx.rotate(Math.sin(t * 7 + phaseOffset) * 0.35);
      ctx.strokeStyle = name === 'fox' ? '#EA580C' : name === 'dino' ? '#22C55E' : '#F59E0B';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-26, -12, -32, -34);
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = '#1F2937';
    ctx.lineWidth = 4;

    if (name === 'fox') {
      for (const s of [-1, 1]) {
        ctx.fillStyle = '#EA580C';
        ctx.beginPath(); ctx.moveTo(s * 46, -24); ctx.lineTo(s * 40, -76); ctx.lineTo(s * 8, -42); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath(); ctx.moveTo(s * 38, -32); ctx.lineTo(s * 35, -60); ctx.lineTo(s * 16, -42); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#EA580C'; ctx.beginPath(); ctx.ellipse(0, 76, 44, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F97316'; ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF7ED'; ctx.beginPath(); ctx.ellipse(0, 18, 36, 22, 0, 0, Math.PI * 2); ctx.fill();
      drawEyes(ctx, isBlinking);
      ctx.fillStyle = '#1F2937'; ctx.beginPath(); ctx.arc(0, 4, 5.5, 0, Math.PI * 2); ctx.fill();
      drawMouth(ctx, isActive ? viseme : 'REST', 16);
    } else if (name === 'penguin') {
      ctx.fillStyle = '#1E293B'; ctx.beginPath(); ctx.ellipse(0, 76, 46, 48, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.ellipse(0, 76, 28, 36, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1E293B'; ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.ellipse(0, 8, 38, 34, 0, 0, Math.PI * 2); ctx.fill();
      drawEyes(ctx, isBlinking);
      ctx.fillStyle = '#F97316'; ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(10, 4); ctx.lineTo(0, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
      drawMouth(ctx, isActive ? viseme : 'REST', 20);
    } else if (name === 'dino') {
      for (let i = -1; i <= 1; i++) {
        ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(i * 18, -54 + Math.abs(i) * 6, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#22C55E'; ctx.beginPath(); ctx.ellipse(0, 76, 46, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4ADE80'; ctx.beginPath(); ctx.arc(0, 0, 55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawEyes(ctx, isBlinking);
      drawMouth(ctx, isActive ? viseme : 'REST', 15);
    } else if (name === 'panda') {
      for (const ex of [-40, 40]) {
        ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(ex, -42, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.ellipse(0, 76, 46, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1F2937';
      ctx.beginPath(); ctx.ellipse(-18, -6, 14, 11, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(18, -6, 14, 11, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(-17, -7, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(17, -7, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.ellipse(0, 5, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
      drawMouth(ctx, isActive ? viseme : 'REST', 16);
    } else if (name === 'chick') {
      ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.ellipse(0, 76, 42, 42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FDE047'; ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.moveTo(-8, -52); ctx.lineTo(0, -70); ctx.lineTo(8, -52); ctx.closePath(); ctx.fill(); ctx.stroke();
      drawEyes(ctx, isBlinking);
      ctx.fillStyle = '#F97316'; ctx.beginPath(); ctx.moveTo(-9, 3); ctx.lineTo(9, 3); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      drawMouth(ctx, isActive ? viseme : 'REST', 19);
    } else if (name === 'robot') {
      ctx.strokeStyle = '#1F2937'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(0, -74); ctx.stroke();
      ctx.fillStyle = '#F43F5E'; ctx.beginPath(); ctx.arc(0, -78, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38BDF8'; drawRoundedRect(ctx, -44, 42, 88, 72, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7DD3FC'; drawRoundedRect(ctx, -52, -50, 104, 92, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A'; drawRoundedRect(ctx, -38, -28, 76, 42, 10); ctx.fill();
      ctx.fillStyle = '#34D399';
      ctx.beginPath(); ctx.arc(-16, -8, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(16, -8, 7, 0, Math.PI * 2); ctx.fill();
      drawMouth(ctx, isActive ? viseme : 'REST', 24);
    } else if (name === 'Kiki') {
      // Ears
      for (const [ex, rot] of [[-24, -0.18], [24, 0.18]]) {
        ctx.save(); ctx.translate(ex, -76); ctx.rotate(rot);
        ctx.fillStyle = '#FFF1F2'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 40, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FDA4AF'; ctx.beginPath(); ctx.ellipse(0, 2, 7, 26, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      // Body & Head
      ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.ellipse(0, 76, 43, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF1F2'; ctx.beginPath(); ctx.arc(0, 0, 53, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(253,164,175,0.75)';
      ctx.beginPath(); ctx.arc(-30, 8, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(30, 8, 9, 0, Math.PI * 2); ctx.fill();
      drawEyes(ctx, isBlinking);
      ctx.fillStyle = '#FB7185'; ctx.beginPath(); ctx.ellipse(0, 4, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      drawMouth(ctx, isActive ? viseme : 'REST', 14);
    } else if (name === 'Bobo') {
      for (const ex of [-40, 40]) {
        ctx.fillStyle = '#B45309'; ctx.beginPath(); ctx.arc(ex, -42, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FDE68A'; ctx.beginPath(); ctx.arc(ex, -42, 9.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#92400E'; ctx.beginPath(); ctx.ellipse(0, 76, 46, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#EF4444'; drawRoundedRect(ctx, -35, 42, 70, 15, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#B45309'; ctx.beginPath(); ctx.arc(0, 0, 53, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FEF3C7'; ctx.beginPath(); ctx.ellipse(0, 14, 25, 19, 0, 0, Math.PI * 2); ctx.fill();
      drawEyes(ctx, isBlinking);
      ctx.fillStyle = '#1F2937'; ctx.beginPath(); ctx.ellipse(0, 3, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
      drawMouth(ctx, isActive ? viseme : 'REST', 15);
    } else {
      // Mochi (cute golden kitten)
      const drawEar = (s) => {
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath(); ctx.moveTo(s * 48, -24); ctx.lineTo(s * 38, -72); ctx.lineTo(s * 6, -42); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FCA5A5';
        ctx.beginPath(); ctx.moveTo(s * 40, -30); ctx.lineTo(s * 35, -58); ctx.lineTo(s * 16, -40); ctx.closePath(); ctx.fill();
      };
      drawEar(-1); drawEar(1);
      ctx.fillStyle = '#10B981'; ctx.beginPath(); ctx.ellipse(0, 76, 45, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FBBF24'; ctx.beginPath(); ctx.arc(0, 52, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FDE68A'; ctx.beginPath(); ctx.arc(0, 0, 55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Stripes
      ctx.strokeStyle = '#D97706'; ctx.lineWidth = 4.5;
      for (const sx of [-12, 0, 12]) {
        ctx.beginPath(); ctx.moveTo(sx, -52); ctx.lineTo(sx, -35); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(251,113,133,0.55)';
      ctx.beginPath(); ctx.arc(-32, 10, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(32, 10, 9, 0, Math.PI * 2); ctx.fill();
      // Whiskers
      ctx.strokeStyle = '#1F2937'; ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-56, 4); ctx.lineTo(-39, 6); ctx.moveTo(-54, 14); ctx.lineTo(-39, 13);
      ctx.moveTo(56, 4); ctx.lineTo(39, 6); ctx.moveTo(54, 14); ctx.lineTo(39, 13);
      ctx.stroke();
      drawEyes(ctx, isBlinking);
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath(); ctx.moveTo(-5, 2); ctx.lineTo(5, 2); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
      drawMouth(ctx, isActive ? viseme : 'REST', 15);
    }

    ctx.restore();
  }

  const BUILTIN_3D_CHARS = {
    Mochi: 'assets/char_mochi.png',
    char_mochi: 'assets/char_mochi.png',
    Kiki: 'assets/char_kiki.png',
    char_kiki: 'assets/char_kiki.png',
    Bobo: 'assets/char_bobo.png',
    char_bobo: 'assets/char_bobo.png',
    dino: 'assets/char_dino.png',
    Dino: 'assets/char_dino.png'
  };

  const BUILTIN_3D_BGS = {
    pr_1: 'assets/bg_park.jpg',
    pr_2: 'assets/bg_kitchen.jpg',
    pr_3: 'assets/bg_kitchen.jpg'
  };

  function resolve3dCharUrl(key) {
    const k = String(key || '').toLowerCase();
    if (k.includes('dino')) return 'assets/char_dino.png';
    if (k.includes('kiki')) return 'assets/char_kiki.png';
    if (k.includes('bobo')) return 'assets/char_bobo.png';
    if (k.includes('mochi')) return 'assets/char_mochi.png';
    return BUILTIN_3D_CHARS[key] || null;
  }

  const imageCache = new Map();
  function loadImageSafe(src) {
    if (!src) return Promise.resolve(null);
    if (imageCache.has(src)) return imageCache.get(src);
    const p = new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    imageCache.set(src, p);
    return p;
  }

  function draw3dSpritePuppet(ctx, img, x, y, targetH, t, isActive, phaseOffset = 0, facingDir = 1) {
    const breath = Math.sin(t * 2.2 + phaseOffset);
    const bounceRaw = Math.sin(t * (isActive ? 4.2 : 2.1) + phaseOffset);
    // Smooth eased hop (cubic feel instead of sharp sine bounce)
    const hopNorm = Math.pow(Math.abs(bounceRaw), 1.4);
    const hop = isActive ? hopNorm * 16 : hopNorm * 3;
    const stretchY = isActive ? 1 + 0.055 * Math.cos(t * 8.4 + phaseOffset) : 1 + 0.015 * breath;
    const squashX = 1 / Math.sqrt(stretchY);
    const swayX = isActive ? Math.sin(t * 2.1 + phaseOffset) * 7 : Math.sin(t * 1.1 + phaseOffset) * 2;
    const tilt = isActive ? Math.sin(t * 2.6 + phaseOffset) * 0.065 * facingDir : Math.sin(t * 1.1 + phaseOffset) * 0.018;

    const aspect = img.width / Math.max(1, img.height);
    const dw = targetH * aspect;
    const dh = targetH;

    // Ground contact shadow
    const shadowScale = Math.max(0.66, 1 - hop / 60);
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
    ctx.beginPath();
    ctx.ellipse(x + swayX, y + dh * 0.44, dw * 0.34 * shadowScale, dh * 0.06 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Active speaker warm rim glow
    if (isActive) {
      const glow = ctx.createRadialGradient(x + swayX, y - hop, dw * 0.08, x + swayX, y - hop, dw * 0.56);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.32)');
      glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x + swayX, y - hop, dw * 0.56, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(x + swayX, y + dh * 0.44 - hop);
    ctx.rotate(tilt);
    ctx.scale(squashX, stretchY);
    ctx.drawImage(img, -dw / 2, -dh * 0.94, dw, dh);
    ctx.restore();
  }

  function drawCoverImage(ctx, img, w, h) {
    const ir = img.width / img.height;
    const cr = w / h;
    let dw = w, dh = h, dx = 0, dy = 0;
    if (ir > cr) {
      dh = h; dw = h * ir; dx = (w - dw) / 2;
    } else {
      dw = w; dh = w / ir; dy = (h - dh) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function drawDefaultProp(ctx, propId, w, h, t) {
    if (!propId) return;
    const px = w * 0.50;
    const py = h * 0.67 + Math.sin(t * 3.5) * 5;
    ctx.save();
    ctx.translate(px, py);
    ctx.strokeStyle = '#1F2937';
    ctx.lineWidth = 3;

    if (propId === 'balloons') {
      const bs = [[-22, -32, '#EF4444'], [0, -44, '#FACC15'], [22, -30, '#38BDF8']];
      for (const [bx, by, col] of bs) {
        ctx.beginPath(); ctx.moveTo(bx, by + 16); ctx.lineTo(0, 18); ctx.stroke();
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(bx, by, 14, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    } else if (propId === 'icecream') {
      ctx.fillStyle = '#D97706'; ctx.beginPath(); ctx.moveTo(-16, -4); ctx.lineTo(16, -4); ctx.lineTo(0, 32); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F472B6'; ctx.beginPath(); ctx.arc(-8, -12, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#34D399'; ctx.beginPath(); ctx.arc(8, -12, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FDE047'; ctx.beginPath(); ctx.arc(0, -24, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (propId === 'birthday_cake') {
      ctx.fillStyle = '#F472B6'; drawRoundedRect(ctx, -28, -12, 56, 32, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-28, -4, 56, 8);
      ctx.fillStyle = '#38BDF8'; ctx.fillRect(-4, -28, 8, 16); ctx.strokeRect(-4, -28, 8, 16);
      ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(0, -34, 6, 0, Math.PI * 2); ctx.fill();
    } else if (propId === 'rocket') {
      ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.ellipse(0, -10, 14, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.moveTo(-14, -18); ctx.lineTo(0, -42); ctx.lineTo(14, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(0, -10, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.moveTo(-8, 18); ctx.lineTo(0, 34); ctx.lineTo(8, 18); ctx.closePath(); ctx.fill();
    } else if (propId === 'rainbow_star') {
      ctx.fillStyle = '#FDE047'; ctx.beginPath(); ctx.arc(0, -10, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1F2937'; ctx.beginPath(); ctx.arc(-6, -13, 2.5, 0, Math.PI * 2); ctx.arc(6, -13, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (propId === 'gift_box') {
      ctx.fillStyle = '#A855F7'; drawRoundedRect(ctx, -24, -14, 48, 36, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FACC15'; ctx.fillRect(-5, -14, 10, 36); ctx.fillRect(-24, -2, 48, 10);
    } else {
      // Default pr_4: Cute Cake & Mango Juice
      ctx.fillStyle = '#F59E0B';
      drawRoundedRect(ctx, -36, -12, 34, 28, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(-36, -4, 34, 8);
      ctx.fillStyle = '#EF4444';
      ctx.beginPath(); ctx.arc(-19, -16, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FACC15';
      drawRoundedRect(ctx, 8, -22, 24, 38, 5);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#EC4899';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(22, -22); ctx.lineTo(28, -36); ctx.stroke();
    }
    ctx.restore();
  }

  async function scheduleCheerfulAudio(audioCtx, dest, totalDurationSec, episode, customAudioUrl) {
    const masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.75;
    masterGain.connect(dest);

    const bgmVol = (Number(episode.bgmVol ?? 35) / 100) * (episode.ducking ? 0.25 : 0.45);

    if (customAudioUrl) {
      try {
        const resp = await fetch(customAudioUrl);
        const arrBuf = await resp.arrayBuffer();
        const audioBuf = await audioCtx.decodeAudioData(arrBuf);
        const src = audioCtx.createBufferSource();
        src.buffer = audioBuf;
        src.loop = true;
        const g = audioCtx.createGain();
        g.gain.value = Math.max(0.05, bgmVol);
        src.connect(g);
        g.connect(masterGain);
        src.start(audioCtx.currentTime + 0.05);
        src.stop(audioCtx.currentTime + 0.05 + totalDurationSec);
        return;
      } catch (_) {}
    }

    const synthVol = (Number(episode.bgmVol ?? 35) / 100) * (episode.ducking ? 0.14 : 0.22);
    const notes = [261.63, 293.66, 329.63, 392.00, 440.00, 392.00, 329.63, 293.66];
    const startT = audioCtx.currentTime + 0.05;
    let step = 0;

    for (let t = 0; t < totalDurationSec; t += 0.42) {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[step % notes.length], startT + t);
      g.gain.setValueAtTime(0.001, startT + t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.01, synthVol), startT + t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, startT + t + 0.36);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(startT + t);
      osc.stop(startT + t + 0.38);
      step++;
    }
  }

  function pickRecorderMime() {
    const candidates = [
      { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
      { mime: 'video/mp4', ext: 'mp4' },
      { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
      { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
      { mime: 'video/webm', ext: 'webm' }
    ];
    if (typeof MediaRecorder === 'undefined') return null;
    for (const c of candidates) {
      if (MediaRecorder.isTypeSupported(c.mime)) return c;
    }
    return { mime: '', ext: 'webm' };
  }

  function drawSparkles(ctx, w, h, t) {
    for (let i = 0; i < 6; i++) {
      const sx = ((w * (0.14 + i * 0.16)) + Math.sin(t * 1.3 + i) * 18) % w;
      const sy = h * (0.24 + (i % 3) * 0.14) - ((t * 18 + i * 30) % 45);
      const alpha = 0.35 + 0.45 * Math.abs(Math.sin(t * 2.5 + i));
      const r = 4 + 2.5 * Math.sin(t * 4 + i);
      ctx.fillStyle = `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1.5, r), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderFullCartoonFrame(ctx, {
    width, height, elapsedSec, segments, episode, customAssets, customBgImg, customCharImg, companionImg, customPropImg,
    camMode = 'wide', showSrt = true
  }) {
    const isVertical = height > width;
    const companionName = episode.channelId === 'ch_en' ? 'Bobo' : 'Kiki';
    const charScale = isVertical ? (width / 480) * 1.06 : (height / 480) * 1.0;

    const activeSeg = segments.find(s => elapsedSec >= s.startSec && elapsedSec < s.endSec) || segments[segments.length - 1];
    const localT = activeSeg ? Math.max(0, elapsedSec - activeSeg.startSec) : 0;
    let viseme = 'REST';
    if (activeSeg && activeSeg.visemes) {
      for (let i = activeSeg.visemes.length - 1; i >= 0; i--) {
        if (localT >= activeSeg.visemes[i].t) { viseme = activeSeg.visemes[i].v; break; }
      }
    }

    const activeSpeaker = activeSeg?.speaker || 'Mochi';
    const mochiActive = activeSpeaker === 'Mochi' || activeSpeaker === 'Visual';
    const compActive = activeSpeaker === companionName;

    const frameIdx = Math.floor(elapsedSec * 30);
    const blinkMochi = (frameIdx % 95) < 4;
    const blinkComp = ((frameIdx + 40) % 110) < 4;

    const camZoom = camMode === 'closeup' ? 1.24 : camMode === 'medium' ? 1.11 : 1.03 + Math.sin(elapsedSec * 0.6) * 0.025;
    const camPanX = Math.sin(elapsedSec * 0.75) * (camMode === 'wide' ? 8 : 14);

    ctx.save();
    ctx.translate(width / 2 + camPanX, height / 2);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-width / 2, -height / 2);

    if (customBgImg) {
      drawCoverImage(ctx, customBgImg, width, height);
      if ((customAssets.bgPreset || episode.bgAssetId) === 'pr_3') {
        // Warm cozy twilight tint for Living Room Fort
        ctx.fillStyle = 'rgba(30, 27, 75, 0.45)';
        ctx.fillRect(0, 0, width, height);
      }
    } else {
      drawBackground(ctx, customAssets.bgPreset || episode.bgAssetId || 'pr_1', width, height, elapsedSec);
    }

    drawSparkles(ctx, width, height, elapsedSec);

    const charY = height * (isVertical ? 0.58 : 0.56);
    const spriteH = height * (isVertical ? 0.34 : 0.56);

    if (customCharImg) {
      draw3dSpritePuppet(ctx, customCharImg, width * (isVertical ? 0.31 : 0.34), charY, spriteH, elapsedSec, mochiActive, 0, 1);
    } else {
      drawCharacter(ctx, customAssets.charPreset || 'Mochi', width * (isVertical ? 0.34 : 0.36), charY, charScale, elapsedSec, blinkMochi, viseme, mochiActive, 0);
    }

    if (companionImg) {
      draw3dSpritePuppet(ctx, companionImg, width * (isVertical ? 0.70 : 0.66), charY, spriteH * 0.96, elapsedSec, compActive, 1.5, -1);
    } else {
      drawCharacter(ctx, companionName, width * (isVertical ? 0.68 : 0.64), charY, charScale * 0.95, elapsedSec, blinkComp, viseme, compActive, 1.4);
    }

    if (customPropImg) {
      const pw = width * (isVertical ? 0.26 : 0.16);
      const ph = pw * (customPropImg.height / Math.max(1, customPropImg.width));
      ctx.drawImage(customPropImg, width * 0.5 - pw / 2, height * 0.64 + Math.sin(elapsedSec * 3.5) * 6, pw, ph);
    } else if (customAssets.propPreset || episode.propAssetId) {
      drawDefaultProp(ctx, customAssets.propPreset || episode.propAssetId, width, height, elapsedSec);
    }

    ctx.restore();

    // Top Episode Pill
    ctx.fillStyle = 'rgba(15, 17, 21, 0.72)';
    drawRoundedRect(ctx, 14, 14, Math.min(width - 28, 320), 32, 16);
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    ctx.font = 'bold 13px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${episode.id} • ${String(episode.title || '').slice(0, 26)}`, 26, 35);

    // Subtitle Box
    if (showSrt) {
      const fontSize = Math.round(isVertical ? width * 0.042 : height * 0.044);
      ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
      const subLines = wrapText(ctx, activeSeg?.text || episode.title, width * 0.82);
      const subBoxH = 26 + subLines.length * (fontSize + 7);
      const subBoxY = height - subBoxH - height * 0.045;

      ctx.fillStyle = 'rgba(15, 17, 21, 0.82)';
      drawRoundedRect(ctx, width * 0.05, subBoxY, width * 0.90, subBoxH, 14);
      ctx.fill();

      ctx.fillStyle = episode.channelId === 'ch_en' ? '#6366F1' : '#10B981';
      drawRoundedRect(ctx, width * 0.08, subBoxY - 13, 108, 24, 12);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 13px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(activeSpeaker, width * 0.08 + 54, subBoxY + 3);

      ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      subLines.forEach((line, idx) => {
        ctx.fillText(line, width * 0.5, subBoxY + 28 + idx * (fontSize + 6));
      });
    }
  }

  const DRAMA_ID_ASSETS = {
    ibu: 'assets/ind_ibu_daster.png',
    bapak: 'assets/ind_bapak_kemeja.png',
    peci: 'assets/ind_bapak_peci.png',
    bgTeras: 'assets/ind_bg_teras.jpg',
    bgRuangTamu: 'assets/ind_bg_ruangtamu.jpg'
  };

  const MOCHI_SAGARA_ASSETS = {
    mochi: 'assets/sagara_mochi.png',
    kiki: 'assets/sagara_kiki.png',
    bobo: 'assets/sagara_bobo.png',
    bgTaman: 'assets/sagara_bg_taman.jpg',
    bgDapur: 'assets/sagara_bg_dapur.jpg'
  };

  function drawViralIndonesianSubtitles(ctx, text, w, h) {
    const isVertical = h > w;
    const fontSize = Math.round(isVertical ? w * 0.056 : h * 0.062);
    ctx.font = `900 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    const lines = wrapText(ctx, text, w * 0.84);
    const startY = h * (isVertical ? 0.72 : 0.78) - ((lines.length - 1) * (fontSize + 8)) / 2;

    lines.forEach((line, lineIdx) => {
      const y = startY + lineIdx * (fontSize + 9);
      const words = line.split(' ');
      const isLastLine = lineIdx === lines.length - 1;
      const highlightIdx = isLastLine && words.length > 1 ? words.length - 1 : -1;

      // Measure full line to render each word with black outline + yellow highlight on keyword
      const totalW = ctx.measureText(line).width;
      let curX = (w - totalW) / 2;

      words.forEach((word, wIdx) => {
        const piece = wIdx < words.length - 1 ? word + ' ' : word;
        const pw = ctx.measureText(piece).width;
        const cx = curX + pw / 2;

        ctx.lineWidth = Math.max(5, Math.round(fontSize * 0.24));
        ctx.strokeStyle = '#0A0A0A';
        ctx.strokeText(piece, cx, y);

        ctx.fillStyle = wIdx === highlightIdx ? '#FACC15' : '#FFFFFF';
        ctx.fillText(piece, cx, y);
        curX += pw;
      });
    });
  }

  function drawDramaCutoutPuppet(ctx, img, x, y, targetH, t, isActive, phase = 0, flipX = false) {
    const breath = Math.sin(t * 2.1 + phase);
    const talkBob = isActive ? Math.abs(Math.sin(t * 5.2 + phase)) * 5.5 : 0;
    const tilt = isActive ? Math.sin(t * 2.6 + phase) * 0.028 : Math.sin(t * 1.1 + phase) * 0.008;
    const scaleY = 1 + (isActive ? 0.016 * Math.sin(t * 4.4 + phase) : 0.008 * breath);
    const scaleX = (flipX ? -1 : 1) * (1 / Math.sqrt(scaleY));

    const aspect = img.width / Math.max(1, img.height);
    const dw = targetH * aspect;
    const dh = targetH;

    ctx.save();
    ctx.translate(x, y + dh * 0.5 - talkBob);
    ctx.rotate(tilt);
    ctx.scale(scaleX, scaleY);
    if (!isActive) {
      ctx.filter = 'brightness(0.88)';
    }
    ctx.drawImage(img, -dw / 2, -dh, dw, dh);
    ctx.filter = 'none';
    ctx.restore();
  }

  function renderDrama2dFrame(ctx, {
    width, height, elapsedSec, segments, episode, dramaImgs, camMode = 'wide', showSrt = true
  }) {
    const isVertical = height > width;
    let segIdx = segments.findIndex(s => elapsedSec >= s.startSec && elapsedSec < s.endSec);
    if (segIdx < 0) segIdx = segments.length - 1;
    const activeSeg = segments[segIdx];
    const segDur = Math.max(1, activeSeg.endSec - activeSeg.startSec);
    const segProgress = Math.min(1, Math.max(0, (elapsedSec - activeSeg.startSec) / segDur));

    const leftActive = segIdx % 2 === 0;
    // Automatic cinematic shot cuts like sagara.studios1:
    // Seg 0 = Wide 2-shot, Seg 1 = Medium Close-up on right speaker, Seg 2 = Dramatic Close-up!
    const shotType = camMode !== 'wide'
      ? camMode
      : (segIdx === 0 ? 'wide' : segIdx === 1 ? 'medium' : 'closeup');

    const bgImg = segIdx % 2 === 0 ? dramaImgs.bgTeras : dramaImgs.bgRuangTamu;
    const leftImg = dramaImgs.bapak;
    const rightImg = dramaImgs.ibu;

    // Smooth Ken Burns zoom per shot
    const kbZoom = shotType === 'closeup'
      ? 1.18 + segProgress * 0.08
      : shotType === 'medium'
        ? 1.08 + segProgress * 0.06
        : 1.02 + segProgress * 0.04;
    const panX = shotType === 'wide' ? Math.sin(elapsedSec * 0.4) * 5 : (leftActive ? 14 : -14);

    ctx.save();
    ctx.translate(width / 2 + panX, height / 2);
    ctx.scale(kbZoom, kbZoom);
    ctx.translate(-width / 2, -height / 2);

    if (bgImg) {
      drawCoverImage(ctx, bgImg, width, height);
    } else {
      ctx.fillStyle = '#3F4A3C';
      ctx.fillRect(0, 0, width, height);
    }

    // Characters framed by shot type
    if (shotType === 'closeup') {
      const heroImg = leftActive ? leftImg : rightImg;
      if (heroImg) {
        drawDramaCutoutPuppet(ctx, heroImg, width * 0.50, height * (isVertical ? 0.62 : 0.66), height * (isVertical ? 0.72 : 0.92), elapsedSec, true, 0, false);
      }
    } else if (shotType === 'medium') {
      const heroImg = leftActive ? leftImg : rightImg;
      const fgImg = leftActive ? rightImg : leftImg;
      if (heroImg) {
        drawDramaCutoutPuppet(ctx, heroImg, width * 0.46, height * (isVertical ? 0.58 : 0.60), height * (isVertical ? 0.58 : 0.78), elapsedSec, true, 0, false);
      }
      // Over-the-shoulder foreground listener silhouette/cutout
      if (fgImg) {
        ctx.save();
        ctx.globalAlpha = 0.92;
        drawDramaCutoutPuppet(ctx, fgImg, width * 0.86, height * (isVertical ? 0.74 : 0.78), height * (isVertical ? 0.55 : 0.72), elapsedSec, false, 1.5, false);
        ctx.restore();
      }
    } else {
      // Wide two-shot: Bapak on left, Ibu on right
      const charH = height * (isVertical ? 0.48 : 0.68);
      const baseY = height * (isVertical ? 0.58 : 0.60);
      if (leftImg) drawDramaCutoutPuppet(ctx, leftImg, width * (isVertical ? 0.28 : 0.33), baseY, charH, elapsedSec, leftActive, 0, false);
      if (rightImg) drawDramaCutoutPuppet(ctx, rightImg, width * (isVertical ? 0.72 : 0.67), baseY, charH, elapsedSec, !leftActive, 1.4, false);
    }

    ctx.restore();

    // Soft dramatic cinematic vignette (signature sagara.studios1 look)
    const vig = ctx.createRadialGradient(width * 0.5, height * 0.45, Math.min(width, height) * 0.25, width * 0.5, height * 0.5, Math.max(width, height) * 0.78);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(12, 10, 8, 0.58)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // Subtle studio watermark top-left
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(dramaImgs.watermark || 'KARTUNSTUDIO • MOCHI 2D', 16, 26);

    // Viral Indonesian outlined subtitle with yellow keyword highlight
    if (showSrt && activeSeg) {
      drawViralIndonesianSubtitles(ctx, activeSeg.text, width, height);
    }
  }

  async function loadDramaAssets(customAssets = {}, episode = {}, styleMode = 'mochi_sagara') {
    if (styleMode === 'drama_2d') {
      const [ibu, bapak, bgTeras, bgRuangTamu] = await Promise.all([
        loadImageSafe(DRAMA_ID_ASSETS.ibu),
        loadImageSafe(customAssets.charPreset === 'peci' ? DRAMA_ID_ASSETS.peci : DRAMA_ID_ASSETS.bapak),
        loadImageSafe(customAssets.bgImage || DRAMA_ID_ASSETS.bgTeras),
        loadImageSafe(customAssets.bgImage || DRAMA_ID_ASSETS.bgRuangTamu)
      ]);
      return { ibu, bapak, bgTeras, bgRuangTamu, watermark: 'KARTUNSTUDIO • DRAMA 2D' };
    }
    // Default: Konsep Awal (Mochi & Kiki/Bobo + Taman/Dapur) dalam Style 2D Cutout ala Sagara
    const compUrl = episode.channelId === 'ch_en' ? MOCHI_SAGARA_ASSETS.bobo : MOCHI_SAGARA_ASSETS.kiki;
    const isKitchen = (customAssets.bgPreset || episode.bgAssetId) === 'pr_2';
    const [leftChar, rightChar, bgPrimary, bgSecondary] = await Promise.all([
      loadImageSafe(customAssets.charImage || MOCHI_SAGARA_ASSETS.mochi),
      loadImageSafe(compUrl),
      loadImageSafe(customAssets.bgImage || (isKitchen ? MOCHI_SAGARA_ASSETS.bgDapur : MOCHI_SAGARA_ASSETS.bgTaman)),
      loadImageSafe(customAssets.bgImage || (isKitchen ? MOCHI_SAGARA_ASSETS.bgTaman : MOCHI_SAGARA_ASSETS.bgDapur))
    ]);
    return {
      bapak: leftChar,
      ibu: rightChar,
      bgTeras: bgPrimary,
      bgRuangTamu: bgSecondary,
      watermark: 'KARTUNSTUDIO • MOCHI 2D'
    };
  }

  let liveRafId = null;
  function stopLiveStagePreview() {
    if (liveRafId) {
      cancelAnimationFrame(liveRafId);
      liveRafId = null;
    }
  }

  async function startLiveStagePreview(canvas, episode, { customAssets = {}, playing = true, speed = 1, camMode = 'wide', showSrt = true, styleMode = 'drama_2d' } = {}) {
    stopLiveStagePreview();
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    const rawLines = (Array.isArray(episode.lines) && episode.lines.length)
      ? episode.lines
      : [{ speaker: 'Ibu', text: episode.title || 'Pak Arman kan sudah janji!' }];
    const segments = [];
    let cursor = 0;
    for (const ln of rawLines) {
      const words = String(ln.text || '').split(/\s+/).filter(Boolean).length;
      const dur = Math.max(2.4, Math.min(4.6, words * 0.4 + 1.1));
      segments.push({ speaker: ln.speaker || 'Ibu', text: ln.text || '', startSec: cursor, endSec: cursor + dur, visemes: buildVisemes(ln.text, dur) });
      cursor += dur;
    }
    const loopDur = Math.max(3.5, cursor);

    if (styleMode === 'mochi_sagara' || styleMode === 'drama_2d') {
      const dramaImgs = await loadDramaAssets(customAssets, episode, styleMode);
      const t0 = performance.now();
      function tickDrama(now) {
        if (!document.body.contains(canvas)) { stopLiveStagePreview(); return; }
        const elapsedSec = playing ? (((now - t0) / 1000) * speed) % loopDur : 0.4;
        renderDrama2dFrame(ctx, { width, height, elapsedSec, segments, episode, dramaImgs, camMode, showSrt });
        if (playing) liveRafId = requestAnimationFrame(tickDrama);
      }
      liveRafId = requestAnimationFrame(tickDrama);
      return;
    }

    const companionName = episode.channelId === 'ch_en' ? 'Bobo' : 'Kiki';
    const bgSrc = customAssets.bgImage || BUILTIN_3D_BGS[customAssets.bgPreset || episode.bgAssetId || 'pr_1'] || null;
    const charKey = customAssets.charPreset || episode.charAssetId || 'Mochi';
    const charSrc = customAssets.charImage || resolve3dCharUrl(charKey) || null;
    const compSrc = resolve3dCharUrl(companionName) || null;

    const [customBgImg, customCharImg, companionImg, customPropImg] = await Promise.all([
      loadImageSafe(bgSrc),
      loadImageSafe(charSrc),
      loadImageSafe(compSrc),
      loadImageSafe(customAssets.propImage)
    ]);

    const t0 = performance.now();
    function tick(now) {
      if (!document.body.contains(canvas)) { stopLiveStagePreview(); return; }
      const elapsedSec = playing ? (((now - t0) / 1000) * speed) % loopDur : 0.4;
      renderFullCartoonFrame(ctx, {
        width, height, elapsedSec, segments, episode, customAssets,
        customBgImg, customCharImg, companionImg, customPropImg, camMode, showSrt
      });
      if (playing) liveRafId = requestAnimationFrame(tick);
    }
    liveRafId = requestAnimationFrame(tick);
  }

  /**
   * Render cartoon video directly in the browser using Canvas + WebAudio + MediaRecorder.
   */
  async function renderCartoonInBrowser(episode, { hd = false, customAssets = {}, styleMode = 'mochi_sagara', onProgress = () => {} } = {}) {
    const picked = pickRecorderMime();
    if (!picked) {
      throw new Error('Browser ini tidak mendukung MediaRecorder untuk ekspor video.');
    }

    const dramaImgs = (styleMode === 'mochi_sagara' || styleMode === 'drama_2d')
      ? await loadDramaAssets(customAssets, episode, styleMode)
      : null;

    const companionName = episode.channelId === 'ch_en' ? 'Bobo' : 'Kiki';
    const bgSrc = customAssets.bgImage || BUILTIN_3D_BGS[customAssets.bgPreset || episode.bgAssetId || 'pr_1'] || null;
    const charKey = customAssets.charPreset || episode.charAssetId || 'Mochi';
    const charSrc = customAssets.charImage || resolve3dCharUrl(charKey) || null;
    const compSrc = resolve3dCharUrl(companionName) || null;

    const [customBgImg, customCharImg, companionImg, customPropImg] = await Promise.all([
      loadImageSafe(bgSrc),
      loadImageSafe(charSrc),
      loadImageSafe(compSrc),
      loadImageSafe(customAssets.propImage)
    ]);

    const isVertical = episode.ratio !== '16:9';
    const width = hd ? (isVertical ? 720 : 1280) : (isVertical ? 480 : 854);
    const height = hd ? (isVertical ? 1280 : 720) : (isVertical ? 854 : 480);

    const rawLines = (Array.isArray(episode.lines) && episode.lines.length)
      ? episode.lines
      : [{ speaker: 'Mochi', text: episode.title || 'Halo teman-teman!' }];

    const segments = [];
    let cursor = 0;
    for (const ln of rawLines) {
      const words = String(ln.text || '').split(/\s+/).filter(Boolean).length;
      const dur = Math.max(2.2, Math.min(4.5, words * 0.38 + 1.0));
      segments.push({
        speaker: ln.speaker || 'Mochi',
        text: ln.text || '',
        startSec: cursor,
        endSec: cursor + dur,
        visemes: buildVisemes(ln.text, dur)
      });
      cursor += dur;
    }
    const totalDurationSec = Math.max(4.0, cursor + 0.5);
    const srtUrl = buildSrtBlobUrl(segments);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    const audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') await audioCtx.resume();
    const audioDest = audioCtx.createMediaStreamDestination();
    await scheduleCheerfulAudio(audioCtx, audioDest, totalDurationSec, episode, customAssets.audioUrl);

    const videoStream = canvas.captureStream(30);
    const combinedStream = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...audioDest.stream.getAudioTracks()
    ]);

    const recorder = picked.mime
      ? new MediaRecorder(combinedStream, { mimeType: picked.mime, videoBitsPerSecond: hd ? 2800000 : 1400000 })
      : new MediaRecorder(combinedStream);

    const chunks = [];
    recorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };

    const donePromise = new Promise((resolve, reject) => {
      recorder.onerror = e => reject(e.error || new Error('MediaRecorder error'));
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: picked.mime || 'video/webm' });
        const videoUrl = URL.createObjectURL(blob);
        try { audioCtx.close(); } catch (_) {}
        resolve({
          videoUrl,
          srtUrl,
          ext: picked.ext,
          probe: {
            width,
            height,
            codec: picked.ext.toUpperCase(),
            duration: totalDurationSec,
            sizeBytes: blob.size
          }
        });
      };
    });

    recorder.start(200);
    const t0 = performance.now();

    return new Promise((resolve, reject) => {
      function drawFrame(now) {
        const elapsedSec = (now - t0) / 1000;
        const pct = Math.min(100, Math.round((elapsedSec / totalDurationSec) * 100));
        onProgress(pct);

        if ((styleMode === 'mochi_sagara' || styleMode === 'drama_2d') && dramaImgs) {
          renderDrama2dFrame(ctx, { width, height, elapsedSec, segments, episode, dramaImgs, camMode: 'wide', showSrt: true });
        } else {
          renderFullCartoonFrame(ctx, {
            width, height, elapsedSec, segments, episode, customAssets,
            customBgImg, customCharImg, companionImg, customPropImg, camMode: 'wide', showSrt: true
          });
        }

        if (elapsedSec < totalDurationSec) {
          requestAnimationFrame(drawFrame);
        } else {
          recorder.stop();
          donePromise.then(resolve).catch(reject);
        }
      }
      requestAnimationFrame(drawFrame);
    });
  }

  function speakDialogueBrowser(episode) {
    if (!('speechSynthesis' in global)) return false;
    try {
      global.speechSynthesis.cancel();
      const lang = episode.channelId === 'ch_en' ? 'en-US' : 'id-ID';
      const lines = (episode.lines && episode.lines.length) ? episode.lines : [{ text: episode.title }];
      for (const ln of lines) {
        const u = new SpeechSynthesisUtterance(ln.text);
        u.lang = lang;
        u.rate = 1.02;
        u.pitch = ln.speaker === 'Mochi' ? 1.25 : 0.95;
        global.speechSynthesis.speak(u);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  global.KartunBrowserRenderer = {
    renderCartoonInBrowser,
    startLiveStagePreview,
    stopLiveStagePreview,
    speakDialogueBrowser
  };
})(window);
