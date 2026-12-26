'use strict';

const fs = require('node:fs');
const path = require('node:path');

const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || 'gemini-helium';
const TTS_MODEL = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts';
const VIDEO_MODEL = process.env.GEMINI_VIDEO_MODEL || 'gemini-omni-1.2-flash';

let cachedClient = null;
async function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) return null;
  if (!cachedClient) {
    const { GoogleGenAI } = await import('@google/genai');
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { timeout: 600_000 }
    });
  }
  return cachedClient;
}

/**
 * Generate structured cartoon episode script & SEO metadata using Gemini Interactions API.
 * Falls back cleanly if GEMINI_API_KEY is not configured yet.
 */
async function generateEpisodeScript({ keyword, channelLang = 'id', mode = 'Dialog + Lip-Sync', storyType = 'Baru', canonMemory = '' }) {
  const ai = await getGeminiClient();
  const isId = channelLang.toLowerCase().startsWith('id');

  if (!ai) {
    const title = isId ? `Mochi & Petualangan ${keyword}` : `Mochi & The ${keyword} Adventure`;
    return {
      source: 'local_fallback_no_api_key',
      model: 'none',
      title,
      seoTitle: `${title} #Shorts`,
      seoDesc: isId
        ? `Kartun anak ceria bersama Mochi dan Kiki tentang ${keyword}.\n\nMusik (CC-BY 4.0): Sunny Marimba Loop.`
        : `Cheerful kids cartoon with Mochi and Bobo about ${keyword}.\n\nMusic (CC-BY 4.0): Sunny Marimba Loop.`,
      lines: mode === 'Tanpa Dialog'
        ? [{ speaker: 'Visual', voice: '-', text: `[Komedi visual: Mochi bereaksi lucu terhadap ${keyword}]`, emotion: 'ceria', sfx: 'Tawa' }]
        : (isId
          ? [
              { speaker: 'Mochi', voice: 'id-Mochi-Bright', text: `Wah, lihat! Ada ${keyword} di depan kita!`, emotion: 'senang', sfx: '' },
              { speaker: 'Kiki', voice: 'id-Kiki-Playful', text: `Hati-hati Mochi, nanti ${keyword}-nya melompat!`, emotion: 'kaget', sfx: 'Kaget' },
              { speaker: 'Mochi', voice: 'id-Mochi-Bright', text: 'Hahaha! Ternyata seru sekali bermain bersama!', emotion: 'senang', sfx: 'Tawa' }
            ]
          : [
              { speaker: 'Mochi', voice: 'en-Mochi-Cheerful', text: `Whoa, look! A giant ${keyword} right here!`, emotion: 'senang', sfx: '' },
              { speaker: 'Bobo', voice: 'en-Bobo-Warm', text: `Careful Mochi, it might start bouncing!`, emotion: 'kaget', sfx: 'Eh?' },
              { speaker: 'Mochi', voice: 'en-Mochi-Cheerful', text: 'Hahaha! This is the best day ever!', emotion: 'senang', sfx: 'Tawa' }
            ])
    };
  }

  const prompt = isId
    ? `Buat naskah kartun anak (Made for Kids, aman, ceria, lucu) untuk karakter Mochi (kucing) dan Kiki (kelinci).
Tema/kata kunci: "${keyword}".
Mode: ${mode}. Tipe cerita: ${storyType}.
${canonMemory ? `Memori CANON sebelumnya: "${canonMemory}".` : ''}
Hasilkan 3 baris dialog pendek (masing-masing 6-12 kata) dalam JSON.`
    : `Write a cheerful, Made-for-Kids cartoon script for Mochi (cat) and Bobo (bear).
Topic/keyword: "${keyword}".
Mode: ${mode}. Story type: ${storyType}.
${canonMemory ? `Previous CANON memory: "${canonMemory}".` : ''}
Produce 3 short funny dialogue lines (6-12 words each) in JSON.`;

  const schema = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      seoTitle: { type: 'string' },
      seoDesc: { type: 'string' },
      lines: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            speaker: { type: 'string' },
            voice: { type: 'string' },
            text: { type: 'string' },
            emotion: { type: 'string' },
            sfx: { type: 'string' }
          },
          required: ['speaker', 'text', 'emotion']
        }
      }
    },
    required: ['title', 'seoTitle', 'seoDesc', 'lines']
  };

  const interaction = await ai.interactions.create({
    model: TEXT_MODEL,
    input: prompt,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema
    }
  });

  const parsed = JSON.parse(interaction.output_text || '{}');
  return {
    source: 'gemini_live',
    model: TEXT_MODEL,
    title: parsed.title || `Mochi & ${keyword}`,
    seoTitle: parsed.seoTitle || parsed.title || `Mochi & ${keyword}`,
    seoDesc: parsed.seoDesc || '',
    lines: Array.isArray(parsed.lines) && parsed.lines.length
      ? parsed.lines.map(l => ({
          speaker: l.speaker || 'Mochi',
          voice: l.voice || (isId ? 'id-Mochi-Bright' : 'en-Mochi-Cheerful'),
          text: l.text || '',
          emotion: l.emotion || 'senang',
          sfx: l.sfx || ''
        }))
      : [{ speaker: 'Mochi', voice: 'auto', text: keyword, emotion: 'senang', sfx: '' }]
  };
}

/**
 * Generate speech audio WAV using Gemini 3.8 TTS (Interactions API) + viseme timing JSON.
 * Returns null audio path if GEMINI_API_KEY is not set so FFmpeg worker can synthesize fallback audio.
 */
async function generateSegmentTts({ text, emotion = 'cheerful', language = 'id-ID', voice = 'achernar', outWavPath }) {
  const ai = await getGeminiClient();
  const visemes = estimateVisemesFromText(text);

  if (!ai) {
    return { source: 'fallback_no_api_key', audioPath: null, visemes };
  }

  try {
    const interaction = await ai.interactions.create({
      model: TTS_MODEL,
      input: `Speak with a ${emotion} cartoon voice: ${text}`,
      response_modalities: ['audio'],
      generation_config: {
        speech_config: [{ voice, language }]
      }
    });

    const audioObj = interaction.output_audio || findAudioInSteps(interaction.steps);
    if (audioObj && audioObj.data) {
      fs.mkdirSync(path.dirname(outWavPath), { recursive: true });
      fs.writeFileSync(outWavPath, Buffer.from(audioObj.data, 'base64'));
      return {
        source: 'gemini_tts_live',
        model: TTS_MODEL,
        mimeType: audioObj.mime_type || 'audio/wav',
        audioPath: outWavPath,
        visemes
      };
    }
    return { source: 'gemini_tts_empty', audioPath: null, visemes };
  } catch (err) {
    return { source: 'gemini_tts_error', error: err.message, audioPath: null, visemes };
  }
}

function findAudioInSteps(steps) {
  if (!Array.isArray(steps)) return null;
  for (const step of steps) {
    if (step.type === 'model_output' && Array.isArray(step.content)) {
      for (const item of step.content) {
        if (item.type === 'audio' && item.data) return item;
      }
    }
  }
  return null;
}

function estimateVisemesFromText(text) {
  const clean = String(text || '').toUpperCase().replace(/[^A-Z]/g, '');
  const map = { A: 'A', E: 'E', I: 'I', O: 'O', U: 'U', M: 'M', B: 'M', P: 'M' };
  const result = [];
  let t = 0;
  for (let i = 0; i < Math.min(clean.length, 40); i++) {
    const v = map[clean[i]] || 'REST';
    result.push({ timeMs: t, viseme: v });
    t += 90;
  }
  return result;
}

function findVideoInSteps(steps) {
  if (!Array.isArray(steps)) return null;
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step.type === 'model_output' && Array.isArray(step.content)) {
      for (const item of step.content) {
        if (item.type === 'video' && (item.data || item.uri)) return item;
      }
    }
  }
  return null;
}

/**
 * Generate, edit, or extend a real animated cartoon MP4 using Gemini Omni 1.2 Flash (gemini-omni-1.2-flash).
 */
async function generateOmniCartoonVideo({
  prompt,
  ratio = '9:16',
  resolution = '720p',
  durationSec = 10,
  previousInteractionId = null,
  outMp4Path
}) {
  const ai = await getGeminiClient();
  if (!ai) {
    const err = new Error('GEMINI_API_KEY belum diisi di file .env. Ambil API key di https://aistudio.google.com/apikey (billing aktif diperlukan untuk gemini-omni-1.2-flash).');
    err.code = 'MISSING_GEMINI_API_KEY';
    throw err;
  }

  const clampedDur = previousInteractionId
    ? Math.max(3, Math.min(10, Math.round(Number(durationSec) || 8)))
    : Math.max(3, Math.min(15, Math.round(Number(durationSec) || 10)));

  const allowedRes = ['360p', '720p', '1080p', '4k'];
  const safeRes = allowedRes.includes(resolution) ? resolution : '720p';

  const payload = {
    model: VIDEO_MODEL,
    input: prompt,
    response_modalities: ['video'],
    response_format: {
      type: 'video',
      aspect_ratio: ratio === '16:9' ? '16:9' : '9:16',
      resolution: safeRes,
      duration: `${clampedDur}s`
    }
  };

  if (previousInteractionId) {
    payload.previous_interaction_id = previousInteractionId;
  }

  const interaction = await ai.interactions.create(payload);
  const videoObj = interaction.output_video || findVideoInSteps(interaction.steps);

  if (!videoObj || (!videoObj.data && !videoObj.uri)) {
    throw new Error('Gemini Omni 1.2 Flash tidak mengembalikan output video (cek kuota/region atau prompt).');
  }

  fs.mkdirSync(path.dirname(outMp4Path), { recursive: true });

  if (videoObj.data) {
    fs.writeFileSync(outMp4Path, Buffer.from(videoObj.data, 'base64'));
  } else if (videoObj.uri) {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    const resp = await fetch(videoObj.uri, {
      headers: { 'x-goog-api-key': apiKey }
    });
    if (!resp.ok) {
      throw new Error(`Gagal mengunduh video dari Gemini URI (HTTP ${resp.status})`);
    }
    const buf = Buffer.from(await resp.arrayBuffer());
    fs.writeFileSync(outMp4Path, buf);
  }

  return {
    source: 'gemini_omni_live',
    model: VIDEO_MODEL,
    interactionId: interaction.id,
    mp4Path: outMp4Path,
    durationSec: clampedDur,
    resolution: safeRes,
    aspectRatio: payload.response_format.aspect_ratio
  };
}

module.exports = {
  generateEpisodeScript,
  generateSegmentTts,
  generateOmniCartoonVideo,
  hasGeminiKey: () => Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)
};
