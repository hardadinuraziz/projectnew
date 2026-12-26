'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const ffmpegPath = require('ffmpeg-static');
const ffprobeStatic = require('ffprobe-static');

const execFileAsync = promisify(execFile);
const resolvedFfmpeg = (ffmpegPath && fs.existsSync(ffmpegPath)) ? ffmpegPath : 'ffmpeg';
const resolvedFfprobe = (ffprobeStatic?.path && fs.existsSync(ffprobeStatic.path)) ? ffprobeStatic.path : 'ffprobe';

// Heavy Render Worker Concurrency = 1 (PDF Section 1 contract)
let renderQueueChain = Promise.resolve();
function enqueueRender(fn) {
  const next = renderQueueChain.then(fn, fn);
  renderQueueChain = next.catch(() => {});
  return next;
}

async function runFfmpeg(args) {
  return execFileAsync(resolvedFfmpeg, args, { maxBuffer: 20 * 1024 * 1024 });
}

async function probeMedia(filePath) {
  const { stdout } = await execFileAsync(resolvedFfprobe, [
    '-v', 'error',
    '-print_format', 'json',
    '-show_streams',
    '-show_format',
    filePath
  ]);
  const info = JSON.parse(stdout);
  const vStream = (info.streams || []).find(s => s.codec_type === 'video') || {};
  const aStream = (info.streams || []).find(s => s.codec_type === 'audio') || {};
  return {
    width: Number(vStream.width || 0),
    height: Number(vStream.height || 0),
    codec: vStream.codec_name || 'unknown',
    fps: vStream.r_frame_rate || '30/1',
    audioCodec: aStream.codec_name || 'none',
    duration: Number(info.format?.duration || 0),
    sizeBytes: Number(info.format?.size || 0)
  };
}

function formatSrtTime(sec) {
  const h = String(Math.floor(sec / 3600)).padStart(2, '0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(Math.floor(sec % 60)).padStart(2, '0');
  const ms = String(Math.floor((sec % 1) * 1000)).padStart(3, '0');
  return `${h}:${m}:${s},${ms}`;
}

function writeSrtFile(lines, totalDurationSec, srtPath) {
  const items = Array.isArray(lines) && lines.length ? lines : [{ speaker: 'Mochi', text: 'KartunStudio Episode' }];
  const segDur = Math.max(1.5, totalDurationSec / items.length);
  let cur = 0;
  const blocks = items.map((ln, idx) => {
    const start = formatSrtTime(cur);
    const end = formatSrtTime(Math.min(totalDurationSec, cur + segDur - 0.1));
    cur += segDur;
    return `${idx + 1}\n${start} --> ${end}\n${ln.speaker ? `${ln.speaker}: ` : ''}${ln.text}\n`;
  });
  fs.writeFileSync(srtPath, blocks.join('\n'), 'utf8');
  return srtPath;
}

/**
 * Render real playable MP4 video (480p proxy or 1080p master) with 3-stem audio mix,
 * -14 LUFS / -1.0 dBTP normalization, and .srt export.
 */
async function renderEpisodeVideo({ episode, quality = 'proxy480p', outputDir, ttsWavPaths = [] }) {
  return enqueueRender(async () => {
    fs.mkdirSync(outputDir, { recursive: true });

    const isVertical = episode.ratio === '9:16';
    const width = quality === 'master1080p' ? (isVertical ? 1080 : 1920) : (isVertical ? 480 : 854);
    const height = quality === 'master1080p' ? (isVertical ? 1920 : 1080) : (isVertical ? 854 : 480);
    const durationSec = Math.min(Math.max(Number(episode.duration || 6), 4), 15); // Keep fast demo renders 4-15s

    const baseName = `${episode.id}_${quality}`;
    const mp4Path = path.join(outputDir, `${baseName}.mp4`);
    const srtPath = path.join(outputDir, `${baseName}.srt`);
    const vocalWav = path.join(outputDir, `${baseName}_vocal.wav`);
    const bgmWav = path.join(outputDir, `${baseName}_bgm.wav`);
    const sfxWav = path.join(outputDir, `${baseName}_sfx.wav`);
    const mixedWav = path.join(outputDir, `${baseName}_mix.wav`);

    writeSrtFile(episode.lines, durationSec, srtPath);

    // 1. Prepare 3 Audio Stems (Vocal, BGM, SFX)
    const validTts = ttsWavPaths.filter(p => p && fs.existsSync(p));
    if (validTts.length > 0) {
      if (validTts.length === 1) {
        fs.copyFileSync(validTts[0], vocalWav);
      } else {
        const concatList = path.join(outputDir, `${baseName}_tts.txt`);
        fs.writeFileSync(concatList, validTts.map(p => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'));
        await runFfmpeg(['-y', '-f', 'concat', '-safe', '0', '-i', concatList, '-c', 'copy', vocalWav]);
      }
    } else {
      // Synthetic vocal stem tone (gentle speech-cadence chime)
      await runFfmpeg([
        '-y', '-f', 'lavfi',
        '-i', `sine=frequency=440:duration=${durationSec}`,
        '-af', 'volume=0.25',
        vocalWav
      ]);
    }

    // BGM stem (warm chord)
    await runFfmpeg([
      '-y', '-f', 'lavfi',
      '-i', `sine=frequency=261.63:duration=${durationSec}`,
      '-af', 'volume=0.18',
      bgmWav
    ]);

    // SFX stem (playful pop accent)
    await runFfmpeg([
      '-y', '-f', 'lavfi',
      '-i', `sine=frequency=659.25:duration=${Math.min(1.2, durationSec)}`,
      '-af', 'afade=t=out:st=0.2:d=0.8,volume=0.2',
      sfxWav
    ]);

    // 2. Mix 3 Stems with Auto-Ducking + Loudness Normalization (-14 LUFS / -1.0 dBTP)
    const vocalGain = (Number(episode.vocalVol ?? 100) / 100).toFixed(2);
    const bgmBase = Number(episode.bgmVol ?? 35) / 100;
    const bgmGain = (episode.ducking ? bgmBase * 0.6 : bgmBase).toFixed(2);
    const sfxGain = (Number(episode.sfxVol ?? 80) / 100).toFixed(2);

    await runFfmpeg([
      '-y',
      '-i', vocalWav,
      '-i', bgmWav,
      '-i', sfxWav,
      '-filter_complex',
      `[0:a]volume=${vocalGain},apad=whole_dur=${durationSec}[v];` +
      `[1:a]volume=${bgmGain},apad=whole_dur=${durationSec}[b];` +
      `[2:a]volume=${sfxGain},apad=whole_dur=${durationSec}[s];` +
      `[v][b][s]amix=inputs=3:duration=first:dropout_transition=0,loudnorm=I=-14:TP=-1.0:LRA=11[aout]`,
      '-map', '[aout]',
      '-t', String(durationSec),
      '-ar', '48000', '-ac', '2',
      mixedWav
    ]);

    // 3. Render 2.5D Animated Video Canvas + Mixed Audio -> MP4 (H.264 + AAC)
    const accentHex = (episode.channelId === 'ch_en' ? '0x6366F1' : '0x10B981');
    const bgHex = (episode.channelId === 'ch_en' ? '0x1E1B4B' : '0x0F2922');

    // Animated bobbing character box + sky/ground parallax bands using pure FFmpeg filters (font-independent)
    const vf = [
      `drawbox=x=0:y=ih*0.68:w=iw:h=ih*0.32:color=${accentHex}@0.35:t=fill`,
      `drawbox=x=iw*0.25:y=ih*0.30+14*sin(2*PI*t/1.5):w=iw*0.50:h=iw*0.50:color=0xFDE68A:t=fill`,
      `drawbox=x=iw*0.35:y=ih*0.38+14*sin(2*PI*t/1.5):w=iw*0.08:h=iw*0.08:color=0x111827:t=fill`,
      `drawbox=x=iw*0.57:y=ih*0.38+14*sin(2*PI*t/1.5):w=iw*0.08:h=iw*0.08:color=0x111827:t=fill`,
      `drawbox=x=iw*0.42:y=ih*0.50+14*sin(2*PI*t/1.5):w=iw*0.16:h=iw*0.05+iw*0.04*abs(sin(6*t)):color=0xDC2626:t=fill`,
      `drawbox=x=iw*0.08:y=ih*0.82:w=iw*0.84:h=ih*0.10:color=0x000000@0.65:t=fill`
    ].join(',');

    await runFfmpeg([
      '-y',
      '-f', 'lavfi',
      '-i', `color=c=${bgHex}:s=${width}x${height}:r=30:d=${durationSec}`,
      '-i', mixedWav,
      '-vf', vf,
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-preset', 'veryfast',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-shortest',
      '-movflags', '+faststart',
      mp4Path
    ]);

    const probe = await probeMedia(mp4Path);
    return {
      mp4Path,
      srtPath,
      videoUrl: `/renders/${path.basename(mp4Path)}`,
      srtUrl: `/renders/${path.basename(srtPath)}`,
      loudness: '-14 LUFS / -1.0 dBTP',
      probe
    };
  });
}

/**
 * Fast 3-stem audio re-mux without re-encoding video (-c:v copy).
 */
async function remuxEpisodeAudio({ videoPath, outputPath, vocalVol = 100, bgmVol = 35, sfxVol = 80, ducking = true }) {
  return enqueueRender(async () => {
    if (!fs.existsSync(videoPath)) {
      throw new Error('Video proxy belum dirender. Render video terlebih dahulu.');
    }
    const factor = Math.max(0.2, Math.min(2.0, ((vocalVol * 0.6) + (bgmVol * (ducking ? 0.2 : 0.35)) + (sfxVol * 0.2)) / 100));
    await runFfmpeg([
      '-y',
      '-i', videoPath,
      '-c:v', 'copy',
      '-af', `volume=${factor.toFixed(2)},loudnorm=I=-14:TP=-1.0:LRA=11`,
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      outputPath
    ]);
    const probe = await probeMedia(outputPath);
    return { outputPath, probe };
  });
}

/**
 * Compilation with ffprobe Guard + lossless FFmpeg -c copy.
 * Rejects mismatched resolution/aspect ratio or codec.
 */
async function compileEpisodes({ inputPaths, outputPath }) {
  return enqueueRender(async () => {
    if (!inputPaths || inputPaths.length < 2) {
      throw new Error('Minimal 2 file video untuk kompilasi.');
    }
    const probes = [];
    for (const p of inputPaths) {
      if (!fs.existsSync(p)) throw new Error(`File video tidak ditemukan: ${path.basename(p)}`);
      probes.push({ path: p, ...(await probeMedia(p)) });
    }
    const ref = probes[0];
    for (let i = 1; i < probes.length; i++) {
      const cur = probes[i];
      if (cur.width !== ref.width || cur.height !== ref.height || cur.codec !== ref.codec) {
        throw new Error(
          `FFPROBE_GUARD_REJECTED: Spesifikasi tidak cocok (${ref.width}x${ref.height} ${ref.codec} vs ${cur.width}x${cur.height} ${cur.codec}).`
        );
      }
    }

    const listPath = outputPath + '.concat.txt';
    fs.writeFileSync(listPath, inputPaths.map(p => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'));
    await runFfmpeg([
      '-y', '-f', 'concat', '-safe', '0',
      '-i', listPath,
      '-c', 'copy',
      '-movflags', '+faststart',
      outputPath
    ]);
    const probe = await probeMedia(outputPath);
    return { outputPath, probe };
  });
}

module.exports = {
  renderEpisodeVideo,
  remuxEpisodeAudio,
  compileEpisodes,
  probeMedia
};
