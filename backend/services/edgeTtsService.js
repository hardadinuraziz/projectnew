'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');

const VOICE_MAP = {
  id: {
    Mochi: 'id-ID-GadisNeural',
    Kiki: 'id-ID-ArdiNeural',
    Bobo: 'id-ID-ArdiNeural',
    default: 'id-ID-GadisNeural'
  },
  en: {
    Mochi: 'en-US-AnaNeural',
    Bobo: 'en-US-GuyNeural',
    Kiki: 'en-US-JennyNeural',
    default: 'en-US-AnaNeural'
  }
};

function pickVoice(speaker, channelId) {
  const lang = channelId === 'ch_en' ? 'en' : 'id';
  const table = VOICE_MAP[lang];
  return table[speaker] || table.default;
}

/**
 * Synthesize a single dialogue line to MP3 using Microsoft Edge Neural TTS (100% Free, no API key).
 * Includes clean socket close + automatic retry on transient WS disconnects.
 */
async function synthesizeLineToMp3({ text, speaker = 'Mochi', channelId = 'ch_id', outDir, baseName }) {
  fs.mkdirSync(outDir, { recursive: true });
  const primaryVoice = pickVoice(speaker, channelId);
  const fallbackVoice = VOICE_MAP[channelId === 'ch_en' ? 'en' : 'id'].default;
  const voicesToTry = [primaryVoice, primaryVoice, fallbackVoice];
  const subDir = path.join(outDir, baseName);
  fs.mkdirSync(subDir, { recursive: true });

  let lastErr = null;
  for (let attempt = 0; attempt < voicesToTry.length; attempt++) {
    const voice = voicesToTry[attempt];
    const tts = new MsEdgeTTS();
    try {
      await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const result = await tts.toFile(subDir, String(text || '...'));
      const mp3Path = result.audioFilePath || path.join(subDir, 'audio.mp3');
      if (fs.existsSync(mp3Path) && fs.statSync(mp3Path).size > 200) {
        return { mp3Path, voice };
      }
      throw new Error('Empty TTS audio output');
    } catch (err) {
      lastErr = err;
      await new Promise(r => setTimeout(r, 400));
    } finally {
      try { tts.close(); } catch (_) {}
    }
  }
  throw lastErr || new Error('Edge TTS failed');
}

/**
 * Generate rough viseme sequence for lip-sync mouth shapes (A, E, I, O, U, M).
 */
function buildVisemeTimeline(text, durationSec) {
  const clean = String(text || '').toUpperCase().replace(/[^A-Z ]/g, '');
  const map = { A: 'A', E: 'E', I: 'I', O: 'O', U: 'U', M: 'M', B: 'M', P: 'M', ' ': 'REST' };
  const chars = clean.split('');
  if (!chars.length) return [{ t: 0, v: 'REST' }];
  const step = durationSec / chars.length;
  return chars.map((ch, idx) => ({
    t: idx * step,
    v: map[ch] || (idx % 2 === 0 ? 'A' : 'E')
  }));
}

module.exports = {
  synthesizeLineToMp3,
  buildVisemeTimeline,
  pickVoice
};
