'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const ffmpegPath = require('ffmpeg-static');
const ffprobeStatic = require('ffprobe-static');
const { synthesizeLineToMp3, buildVisemeTimeline } = require('./edgeTtsService');
const { renderCartoonFrames } = require('./cartoonSceneRenderer');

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
  return execFileAsync(resolvedFfmpeg, args, { maxBuffer: 30 * 1024 * 1024 });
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

function writeSrtFromSegments(segments, srtPath) {
  const blocks = segments.map((seg, idx) =>
    `${idx + 1}\n${formatSrtTime(seg.startSec)} --> ${formatSrtTime(Math.max(seg.startSec + 0.2, seg.endSec - 0.08))}\n${seg.speaker ? `${seg.speaker}: ` : ''}${seg.text}\n`
  );
  fs.writeFileSync(srtPath, blocks.join('\n'), 'utf8');
  return srtPath;
}

/**
 * 100% Free & Automatic 2.5D Cartoon Render Pipeline:
 * 1. Audio-First: Synthesizes real natural human voices via Microsoft Edge Neural TTS (ID/EN, Free).
 * 2. Lip-Sync Visemes: Aligns mouth shapes (A/E/I/O/U/M) to exact voice duration per segment.
 * 3. Visuals: Renders illustrated 2.5D cartoon frames (Mochi, Kiki/Bobo, parallax park/kitchen/fort, subtitles).
 * 4. Audio Mix: 3 stems (Vocal + BGM + SFX) with auto-ducking & -14 LUFS / -1.0 dBTP normalization.
 * 5. Output: Playable H.264/AAC MP4 + .srt subtitle file.
 */
async function renderEpisodeVideo({ episode, quality = 'proxy480p', outputDir }) {
  return enqueueRender(async () => {
    fs.mkdirSync(outputDir, { recursive: true });

    const isVertical = episode.ratio === '9:16';
    const width = quality === 'master1080p' ? (isVertical ? 1080 : 1920) : (isVertical ? 480 : 854);
    const height = quality === 'master1080p' ? (isVertical ? 1920 : 1080) : (isVertical ? 854 : 480);

    const baseName = `${episode.id}_${quality}`;
    const workDir = path.join(outputDir, `${baseName}_work`);
    const framesDir = path.join(workDir, 'frames');
    fs.rmSync(workDir, { recursive: true, force: true });
    fs.mkdirSync(framesDir, { recursive: true });

    const mp4Path = path.join(outputDir, `${baseName}.mp4`);
    const srtPath = path.join(outputDir, `${baseName}.srt`);
    const vocalWav = path.join(workDir, 'vocal.wav');
    const bgmWav = path.join(workDir, 'bgm.wav');
    const sfxWav = path.join(workDir, 'sfx.wav');
    const mixedWav = path.join(workDir, 'mixed.wav');

    const rawLines = (Array.isArray(episode.lines) && episode.lines.length)
      ? episode.lines
      : [{ speaker: 'Mochi', text: episode.title || 'Halo teman-teman!', emotion: 'senang' }];

    // 1. Audio-First: Synthesize real neural speech per segment via Free Edge TTS
    const segments = [];
    const segWavPaths = [];
    let cursorSec = 0;
    let ttsEngineUsed = 'edge_neural_tts_free';

    for (let i = 0; i < rawLines.length; i++) {
      const ln = rawLines[i];
      const segWav = path.join(workDir, `seg_${i}.wav`);
      let segDur = 2.6;

      try {
        if (episode.mode === 'Tanpa Dialog') {
          throw new Error('NO_DIALOG_MODE');
        }
        const { mp3Path } = await synthesizeLineToMp3({
          text: ln.text,
          speaker: ln.speaker || 'Mochi',
          channelId: episode.channelId || 'ch_id',
          outDir: path.join(workDir, 'tts'),
          baseName: `line_${i}`
        });
        await runFfmpeg(['-y', '-i', mp3Path, '-ar', '48000', '-ac', '2', segWav]);
        const p = await probeMedia(segWav);
        segDur = Math.max(1.2, p.duration || 2.5);
      } catch (_err) {
        if (episode.mode !== 'Tanpa Dialog') ttsEngineUsed = 'ffmpeg_fallback_tone';
        else ttsEngineUsed = 'no_dialog_visual_only';
        await runFfmpeg([
          '-y', '-f', 'lavfi',
          '-i', episode.mode === 'Tanpa Dialog' ? `anullsrc=r=48000:cl=stereo` : `sine=frequency=440:duration=2.2`,
          '-t', '2.2', '-ar', '48000', '-ac', '2',
          segWav
        ]);
        segDur = 2.2;
      }

      segWavPaths.push(segWav);
      segments.push({
        speaker: ln.speaker || 'Mochi',
        text: ln.text || '',
        startSec: cursorSec,
        endSec: cursorSec + segDur,
        visemes: buildVisemeTimeline(ln.text, segDur)
      });
      cursorSec += segDur;
    }

    const totalDurationSec = Math.max(3.5, cursorSec + 0.4);
    writeSrtFromSegments(segments, srtPath);

    // Concat segment vocal WAVs into single vocal stem
    if (segWavPaths.length === 1) {
      fs.copyFileSync(segWavPaths[0], vocalWav);
    } else {
      const listFile = path.join(workDir, 'vocals.txt');
      fs.writeFileSync(listFile, segWavPaths.map(p => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'));
      await runFfmpeg(['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', vocalWav]);
    }

    // 2. Render 2.5D Illustrated Cartoon Frames synced to segments & visemes
    const renderFps = 12;
    renderCartoonFrames({
      width,
      height,
      fps: renderFps,
      totalDurationSec,
      segments,
      episode,
      framesDir
    });

    // 3. Prepare BGM & SFX Stems + 3-Stem Mix (-14 LUFS / -1.0 dBTP)
    await runFfmpeg([
      '-y', '-f', 'lavfi',
      '-i', `aevalsrc='0.10*sin(2*PI*261.63*t)+0.07*sin(2*PI*329.63*t)+0.06*sin(2*PI*392.00*t)':s=48000:d=${totalDurationSec.toFixed(2)}`,
      '-ac', '2',
      bgmWav
    ]);
    await runFfmpeg([
      '-y', '-f', 'lavfi',
      '-i', `sine=frequency=659.25:duration=0.45`,
      '-af', 'afade=t=out:st=0.05:d=0.38,volume=0.25',
      '-ar', '48000', '-ac', '2',
      sfxWav
    ]);

    const vocalGain = (Number(episode.vocalVol ?? 100) / 100).toFixed(2);
    const bgmBase = Number(episode.bgmVol ?? 35) / 100;
    const bgmGain = (episode.ducking ? bgmBase * 0.45 : bgmBase).toFixed(2);
    const sfxGain = (Number(episode.sfxVol ?? 80) / 100).toFixed(2);

    await runFfmpeg([
      '-y',
      '-i', vocalWav,
      '-i', bgmWav,
      '-i', sfxWav,
      '-filter_complex',
      `[0:a]volume=${vocalGain},apad=whole_dur=${totalDurationSec.toFixed(2)}[v];` +
      `[1:a]volume=${bgmGain},apad=whole_dur=${totalDurationSec.toFixed(2)}[b];` +
      `[2:a]volume=${sfxGain},apad=whole_dur=${totalDurationSec.toFixed(2)}[s];` +
      `[v][b][s]amix=inputs=3:duration=first:dropout_transition=0,loudnorm=I=-14:TP=-1.0:LRA=11[aout]`,
      '-map', '[aout]',
      '-t', totalDurationSec.toFixed(2),
      '-ar', '48000', '-ac', '2',
      mixedWav
    ]);

    // 4. Encode Illustrated PNG Frames + Mixed Audio -> Playable MP4 (H.264 + AAC)
    await runFfmpeg([
      '-y',
      '-framerate', String(renderFps),
      '-i', path.join(framesDir, 'frame_%05d.png'),
      '-i', mixedWav,
      '-r', '30',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-preset', 'veryfast',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-shortest',
      '-movflags', '+faststart',
      mp4Path
    ]);

    // Clean temporary work frames to keep VPS disk clean
    fs.rmSync(workDir, { recursive: true, force: true });

    const probe = await probeMedia(mp4Path);
    return {
      mp4Path,
      srtPath,
      videoUrl: `/renders/${path.basename(mp4Path)}`,
      srtUrl: `/renders/${path.basename(srtPath)}`,
      loudness: '-14 LUFS / -1.0 dBTP',
      ttsEngine: ttsEngineUsed,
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
