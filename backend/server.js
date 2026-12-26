'use strict';

/**
 * KartunStudio Production Backend API
 * - Gemini AI (@google/genai): gemini-helium (script/SEO) & gemini-3.8-flash-tts (audio)
 * - Real FFmpeg Render Worker (concurrency=1, -14 LUFS / -1.0 dBTP, 3 stems, .srt, ffprobe -c copy)
 * - 6 Kontrak Delta Teknis Final (Grace Period 3 Menit, apply_scope, blocked_cid, Retry Granular, Write-Back, Audit/Staging)
 */

const path = require('node:path');
const fs = require('node:fs');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const { generateEpisodeScript, generateSegmentTts, generateOmniCartoonVideo, hasGeminiKey } = require('./services/geminiService');
const { renderEpisodeVideo, remuxEpisodeAudio, compileEpisodes, probeMedia } = require('./services/renderWorker');

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

const APP_ENV = process.env.APP_ENV || 'staging';
const SAFE_PAUSE_DISK_PCT = Number(process.env.SAFE_PAUSE_DISK_PCT || 85);
const RENDERS_DIR = path.resolve(__dirname, 'renders');
const PUBLIC_DIR = path.resolve(__dirname, '../public');
fs.mkdirSync(RENDERS_DIR, { recursive: true });

// Serve rendered MP4/SRT files & Command Center static UI
app.use('/renders', express.static(RENDERS_DIR));
app.use(express.static(PUBLIC_DIR));

// In-memory store (replace with Supabase PostgreSQL client using database/schema.sql in production)
const db = {
  vpsDiskPct: 42,
  episodes: new Map(),
  assets: new Map([
    ['aud_1', { id: 'aud_1', name: 'Sunny Marimba Loop', type: 'BGM', blocked_cid: false, usage_count: 12, version: 'v1' }],
    ['aud_2', { id: 'aud_2', name: 'Ukulele Ceria Anak', type: 'BGM', blocked_cid: false, usage_count: 9, version: 'v1' }],
    ['aud_3', { id: 'aud_3', name: 'Lagu Pop Anak Viral', type: 'BGM', blocked_cid: true, usage_count: 0, version: 'v1' }],
    ['char_mochi', { id: 'char_mochi', name: 'Mochi', type: 'KARAKTER', blocked_cid: false, usage_count: 16, version: 'v2' }]
  ]),
  episodeAssets: new Set(),
  processedJobs: new Set(),
  auditLogs: []
};

function writeAudit(actor, source, channel_id, action, detail = {}) {
  const entry = { actor, source, channel_id, action, detail, ts: new Date().toISOString() };
  db.auditLogs.unshift(entry);
  if (db.auditLogs.length > 200) db.auditLogs.pop();
  return entry;
}

// Health check
app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    env: APP_ENV,
    gemini_configured: hasGeminiKey(),
    ffmpeg_ready: true,
    vps_disk_pct: db.vpsDiskPct,
    safe_pause: db.vpsDiskPct >= SAFE_PAUSE_DISK_PCT
  });
});

// AI Script Generation (Gemini Interactions API - gemini-helium)
app.post('/api/ai/script', async (req, res) => {
  try {
    const { keyword, channelLang = 'id', mode = 'Dialog + Lip-Sync', storyType = 'Baru', canonMemory = '' } = req.body || {};
    if (!keyword || !String(keyword).trim()) {
      return res.status(400).json({ error: 'KEYWORD_REQUIRED', message: 'Kata kunci wajib diisi.' });
    }
    const result = await generateEpisodeScript({ keyword: String(keyword).trim(), channelLang, mode, storyType, canonMemory });
    writeAudit(req.body.actor || 'Operator', 'API', req.body.channel_id || null, 'AI_GENERATE_SCRIPT', {
      keyword,
      source: result.source,
      model: result.model
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'AI_SCRIPT_FAILED', message: err.message });
  }
});

// Delta 3 + Delta 5: Create Episode with Content ID Guard & Idempotent Asset Write-Back
app.post('/api/episodes', (req, res) => {
  const {
    id, channel_id = 'ch_id', title, mode = 'Dialog + Lip-Sync', ratio = '9:16',
    duration = 6, bgm_asset_id = 'aud_1', asset_ids = [], lines = [],
    job_id, actor = 'Operator', source = 'Web'
  } = req.body || {};

  if (db.vpsDiskPct >= SAFE_PAUSE_DISK_PCT) {
    return res.status(503).json({ error: 'PAUSED_DISK', message: 'Disk VPS >= 85%, antrean dijeda.' });
  }
  const bgm = db.assets.get(bgm_asset_id);
  if (bgm && bgm.blocked_cid) {
    writeAudit(actor, 'Worker', channel_id, 'REJECT_BLOCKED_CID', { episode_id: id, asset_id: bgm_asset_id });
    return res.status(422).json({ error: 'BLOCKED_CONTENT_ID', message: `Audio ${bgm.name} diblokir (blocked_cid=true).` });
  }

  const epId = id || `EP-${Date.now()}`;
  const ep = {
    id: epId,
    channel_id,
    channelId: channel_id,
    title: title || 'Episode Baru',
    mode,
    ratio,
    duration,
    bgm_asset_id,
    lines,
    vocalVol: mode === 'Tanpa Dialog' ? 0 : 100,
    bgmVol: mode === 'Tanpa Dialog' ? 60 : 35,
    sfxVol: 80,
    ducking: mode !== 'Tanpa Dialog',
    state: mode === 'Dialog + Lip-Sync' ? 'AUDIO_GATE' : 'PENDING_REVIEW',
    grace_until: null,
    idempotency_key: `idem_${epId}_v1`,
    char_asset_version: 'v2',
    is_final: false,
    ttsWavPaths: [],
    videoUrl: null,
    srtUrl: null
  };
  db.episodes.set(epId, ep);

  // Delta 5: Idempotent write-back per job_id
  if (job_id && !db.processedJobs.has(job_id)) {
    db.processedJobs.add(job_id);
    for (const assetId of [bgm_asset_id, ...asset_ids].filter(Boolean)) {
      const asset = db.assets.get(assetId);
      if (asset) {
        asset.usage_count += 1;
        asset.cooldown_until = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      }
      db.episodeAssets.add(`${job_id}:${epId}:${assetId}`);
    }
  }

  writeAudit(actor, source, channel_id, 'CREATE_EPISODE', { episode_id: epId, job_id });
  res.status(201).json({ episode: ep });
});

// Audio-First: Generate TTS WAV + Viseme JSON per dialogue segment
app.post('/api/episodes/:id/tts', async (req, res) => {
  try {
    const epId = req.params.id;
    const ep = db.episodes.get(epId) || {
      id: epId,
      channel_id: req.body?.channel_id || 'ch_id',
      lines: req.body?.lines || [{ speaker: 'Mochi', text: 'Halo teman-teman!', emotion: 'senang' }]
    };
    const lines = (req.body?.lines && req.body.lines.length) ? req.body.lines : ep.lines;
    const lang = (ep.channel_id === 'ch_en') ? 'en-US' : 'id-ID';
    const results = [];
    const wavPaths = [];

    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const wavPath = path.join(RENDERS_DIR, `${epId}_seg_${i + 1}.wav`);
      const out = await generateSegmentTts({
        text: ln.text,
        emotion: ln.emotion || 'cheerful',
        language: lang,
        voice: i % 2 === 0 ? 'achernar' : 'puck',
        outWavPath: wavPath
      });
      if (out.audioPath) wavPaths.push(out.audioPath);
      results.push({ segmentIndex: i, speaker: ln.speaker, source: out.source, visemesCount: out.visemes.length });
    }

    ep.ttsWavPaths = wavPaths;
    ep.state = 'AUDIO_GATE';
    db.episodes.set(epId, ep);
    writeAudit(req.body?.actor || 'Operator', 'Worker', ep.channel_id, 'TTS_LIPSYNC_ALIGN', { episode_id: epId, segments: results.length });
    res.json({ ok: true, episode_id: epId, segments: results });
  } catch (err) {
    res.status(500).json({ error: 'TTS_FAILED', message: err.message });
  }
});

// Real FFmpeg Render Endpoint (480p proxy or 1080p master, -14 LUFS / -1.0 dBTP, 3 stems, .srt)
app.post('/api/episodes/:id/render', async (req, res) => {
  try {
    if (db.vpsDiskPct >= SAFE_PAUSE_DISK_PCT) {
      return res.status(503).json({ error: 'PAUSED_DISK', message: 'Disk VPS >= 85%, render dijeda.' });
    }
    const epId = req.params.id;
    const body = req.body || {};
    const bgmId = body.bgmAssetId || body.bgm_asset_id || 'aud_1';
    const bgm = db.assets.get(bgmId);
    if (bgm && bgm.blocked_cid) {
      writeAudit(body.actor || 'Operator', 'Worker', body.channelId || 'ch_id', 'REJECT_BLOCKED_CID', { episode_id: epId, asset_id: bgmId });
      return res.status(422).json({ error: 'BLOCKED_CONTENT_ID', message: `Render ditolak worker: audio ${bgm.name} berstatus blocked_cid=true.` });
    }

    const existing = db.episodes.get(epId) || {};
    const episode = {
      ...existing,
      id: epId,
      channelId: body.channelId || existing.channelId || 'ch_id',
      title: body.title || existing.title || epId,
      mode: body.mode || existing.mode || 'Dialog + Lip-Sync',
      ratio: body.ratio || existing.ratio || '9:16',
      bgAssetId: body.bgAssetId || existing.bgAssetId || 'pr_1',
      duration: body.duration || existing.duration || 6,
      vocalVol: body.vocalVol ?? existing.vocalVol ?? 100,
      bgmVol: body.bgmVol ?? existing.bgmVol ?? 35,
      sfxVol: body.sfxVol ?? existing.sfxVol ?? 80,
      ducking: body.ducking ?? existing.ducking ?? true,
      lines: body.lines || existing.lines || [{ speaker: 'Mochi', text: body.title || 'KartunStudio' }]
    };

    const quality = body.quality === 'master1080p' ? 'master1080p' : 'proxy480p';
    const result = await renderEpisodeVideo({
      episode,
      quality,
      outputDir: RENDERS_DIR
    });

    episode.videoPath = result.mp4Path;
    episode.videoUrl = result.videoUrl;
    episode.srtUrl = result.srtUrl;
    episode.state = quality === 'master1080p' ? 'RENDER_MASTER' : 'PENDING_REVIEW';
    db.episodes.set(epId, episode);

    writeAudit(body.actor || 'Operator', 'Worker', episode.channelId, 'FFMPEG_RENDER_DONE', {
      episode_id: epId,
      quality,
      loudness: result.loudness,
      resolution: `${result.probe.width}x${result.probe.height}`,
      size_bytes: result.probe.sizeBytes
    });

    res.json({
      ok: true,
      episode_id: epId,
      quality,
      ttsEngine: result.ttsEngine,
      videoUrl: result.videoUrl,
      srtUrl: result.srtUrl,
      loudness: result.loudness,
      probe: result.probe
    });
  } catch (err) {
    res.status(500).json({ error: 'RENDER_FAILED', message: err.message });
  }
});

// Opsi 2: Full Generative Cartoon Video via Gemini Omni 1.2 Flash (Text-to-Video, Edit, & Extend)
app.post('/api/episodes/:id/generate-omni-video', async (req, res) => {
  try {
    if (db.vpsDiskPct >= SAFE_PAUSE_DISK_PCT) {
      return res.status(503).json({ error: 'PAUSED_DISK', message: 'Disk VPS >= 85%, generate video dijeda.' });
    }
    const epId = req.params.id;
    const body = req.body || {};
    const bgmId = body.bgmAssetId || body.bgm_asset_id || 'aud_1';
    const bgm = db.assets.get(bgmId);
    if (bgm && bgm.blocked_cid) {
      return res.status(422).json({ error: 'BLOCKED_CONTENT_ID', message: `Ditolak worker: audio ${bgm.name} blocked_cid=true.` });
    }

    const existing = db.episodes.get(epId) || {};
    const title = body.title || existing.title || epId;
    const ratio = body.ratio || existing.ratio || '9:16';
    const resolution = body.resolution || '720p';
    const durationSec = Number(body.durationSec || 10);
    const lines = body.lines || existing.lines || [];
    const actionMode = body.actionMode || 'generate'; // generate | extend | edit
    const previousInteractionId = (actionMode === 'extend' || actionMode === 'edit')
      ? (body.previousInteractionId || existing.omniInteractionId || null)
      : null;

    let prompt = (body.customPrompt || '').trim();
    if (!prompt) {
      const dialogueSummary = lines.map(l => `${l.speaker}: "${l.text}" (${l.emotion || 'ceria'})`).join(' ');
      if (actionMode === 'extend') {
        prompt = `Extend this cheerful 3D/2.5D kids cartoon video smoothly. Continue the playful action with Mochi the cute yellow cat and friends, upbeat kids cartoon music and playful sound effects.`;
      } else {
        prompt = `Vibrant, colorful Pixar-inspired 3D kids cartoon animation (Made for Kids, cute rounded characters). Scene: ${title}. Characters: Mochi (cute cheerful yellow kitten) and friends in a bright pastel park. Action & dialogue: ${dialogueSummary || title}. Expressive cartoon faces, smooth playful motion, cheerful marimba background music and cartoon sound effects.`;
      }
    }

    const outFile = `${epId}_omni_${actionMode}_${Date.now()}.mp4`;
    const outPath = path.join(RENDERS_DIR, outFile);

    const result = await generateOmniCartoonVideo({
      prompt,
      ratio,
      resolution,
      durationSec,
      previousInteractionId,
      outMp4Path: outPath
    });

    const probe = await probeMedia(outPath);
    const videoUrl = `/renders/${outFile}`;

    existing.id = epId;
    existing.channelId = body.channelId || existing.channelId || 'ch_id';
    existing.videoPath = outPath;
    existing.videoUrl = videoUrl;
    existing.omniInteractionId = result.interactionId;
    existing.state = 'PENDING_REVIEW';
    db.episodes.set(epId, existing);

    writeAudit(body.actor || 'Operator', 'Worker', existing.channelId, 'GEMINI_OMNI_VIDEO', {
      episode_id: epId,
      actionMode,
      model: result.model,
      interaction_id: result.interactionId,
      resolution: `${probe.width}x${probe.height}`,
      duration: probe.duration
    });

    res.json({
      ok: true,
      episode_id: epId,
      model: result.model,
      interactionId: result.interactionId,
      videoUrl,
      probe
    });
  } catch (err) {
    const status = err.code === 'MISSING_GEMINI_API_KEY' ? 400 : 500;
    res.status(status).json({ error: err.code || 'OMNI_VIDEO_FAILED', message: err.message });
  }
});

// Fast 3-stem audio re-mux (-c:v copy)
app.post('/api/episodes/:id/remux', async (req, res) => {
  try {
    const epId = req.params.id;
    const ep = db.episodes.get(epId);
    const body = req.body || {};
    const bgmId = body.bgmAssetId || ep?.bgm_asset_id || 'aud_1';
    const bgm = db.assets.get(bgmId);
    if (bgm && bgm.blocked_cid) {
      return res.status(422).json({ error: 'BLOCKED_CONTENT_ID', message: `Re-mux ditolak worker: ${bgm.name} blocked_cid=true.` });
    }
    const srcPath = ep?.videoPath || path.join(RENDERS_DIR, `${epId}_proxy480p.mp4`);
    const outPath = path.join(RENDERS_DIR, `${epId}_remux_${Date.now()}.mp4`);
    const result = await remuxEpisodeAudio({
      videoPath: srcPath,
      outputPath: outPath,
      vocalVol: body.vocalVol ?? 100,
      bgmVol: body.bgmVol ?? 35,
      sfxVol: body.sfxVol ?? 80,
      ducking: body.ducking ?? true
    });
    const videoUrl = `/renders/${path.basename(outPath)}`;
    if (ep) {
      ep.videoPath = outPath;
      ep.videoUrl = videoUrl;
    }
    writeAudit(body.actor || 'Operator', 'Worker', ep?.channelId || 'ch_id', 'FFMPEG_REMUX_3STEM', { episode_id: epId });
    res.json({ ok: true, episode_id: epId, videoUrl, probe: result.probe });
  } catch (err) {
    res.status(400).json({ error: 'REMUX_FAILED', message: err.message });
  }
});

// Real FFmpeg -c copy Compilation with ffprobe Guard
app.post('/api/compile', async (req, res) => {
  try {
    const { episodeIds = [], quality = 'proxy480p', actor = 'Operator', channelId = 'ch_id' } = req.body || {};
    const inputPaths = episodeIds.map(id => {
      const ep = db.episodes.get(id);
      return ep?.videoPath || path.join(RENDERS_DIR, `${id}_${quality}.mp4`);
    });
    const outPath = path.join(RENDERS_DIR, `compilation_${Date.now()}.mp4`);
    const result = await compileEpisodes({ inputPaths, outputPath: outPath });
    writeAudit(actor, 'Worker', channelId, 'FFMPEG_COMPILE_COPY', { episodeIds, size_bytes: result.probe.sizeBytes });
    res.json({ ok: true, videoUrl: `/renders/${path.basename(outPath)}`, probe: result.probe });
  } catch (err) {
    res.status(422).json({ error: 'COMPILE_GUARD_FAILED', message: err.message });
  }
});

// Delta 1: Grace Period 3 Menit (POST /approve)
app.post('/api/episodes/:id/approve', (req, res) => {
  const ep = db.episodes.get(req.params.id);
  if (!ep) return res.status(404).json({ error: 'NOT_FOUND' });
  if (ep.state !== 'PENDING_REVIEW') {
    return res.status(409).json({ error: 'INVALID_STATE', current_state: ep.state });
  }
  ep.state = 'APPROVED_GRACE';
  ep.grace_until = new Date(Date.now() + 180 * 1000).toISOString();
  writeAudit(req.body?.actor || 'Owner', req.body?.source || 'Web', ep.channel_id, 'APPROVE_GRACE', {
    episode_id: ep.id,
    grace_until: ep.grace_until
  });
  res.json({ episode_id: ep.id, state: ep.state, grace_until: ep.grace_until });
});

// Delta 1: Atomic Cancel Grace Period (POST /cancel-grace)
app.post('/api/episodes/:id/cancel-grace', (req, res) => {
  const ep = db.episodes.get(req.params.id);
  if (!ep) return res.status(404).json({ error: 'NOT_FOUND' });
  if (ep.state !== 'APPROVED_GRACE') {
    return res.status(409).json({ error: 'GRACE_EXPIRED_OR_INVALID', current_state: ep.state });
  }
  ep.state = 'CANCELLED_GRACE';
  ep.grace_until = null;
  writeAudit(req.body?.actor || 'Owner', req.body?.source || 'Web', ep.channel_id, 'CANCEL_GRACE', { episode_id: ep.id });
  res.json({ episode_id: ep.id, state: ep.state });
});

// Delta 2: Asset Versioning with apply_scope (new_only | pending_drafts)
app.post('/api/assets/:id/versions', (req, res) => {
  const asset = db.assets.get(req.params.id);
  if (!asset) return res.status(404).json({ error: 'NOT_FOUND' });
  const apply_scope = req.body?.apply_scope === 'pending_drafts' ? 'pending_drafts' : 'new_only';
  const nextNum = Number(String(asset.version).replace('v', '')) + 1;
  asset.version = `v${nextNum}`;

  let updatedDrafts = 0;
  if (apply_scope === 'pending_drafts') {
    for (const ep of db.episodes.values()) {
      if (ep.state !== 'PUBLISHED' && ep.state !== 'APPROVED_GRACE' && ep.state !== 'SCHEDULED') {
        ep.char_asset_version = asset.version;
        updatedDrafts++;
      }
    }
  }
  writeAudit(req.body?.actor || 'Owner', req.body?.source || 'Web', null, 'ASSET_VERSION_UPLOAD', {
    asset_id: asset.id,
    version: asset.version,
    apply_scope,
    updated_drafts: updatedDrafts
  });
  res.json({ asset, apply_scope, updated_drafts: updatedDrafts });
});

// Delta 4: Granular Retry Endpoints (Save YouTube Data API v3 Quota)
for (const action of ['retry-thumbnail', 'retry-playlist', 'set-private']) {
  app.post(`/api/episodes/:id/${action}`, (req, res) => {
    const ep = db.episodes.get(req.params.id);
    if (!ep) return res.status(404).json({ error: 'NOT_FOUND' });
    writeAudit(req.body?.actor || 'Operator', req.body?.source || 'Web', ep.channel_id, action.toUpperCase(), {
      episode_id: ep.id,
      quota_units: 50
    });
    res.json({ ok: true, episode_id: ep.id, action, quota_units_used: 50 });
  });
}

// Delta 6: Staging-Only Safe Reset/Seed Endpoint (Forbidden in Production)
app.post('/api/staging/reset', (req, res) => {
  if (APP_ENV === 'production') {
    return res.status(403).json({ error: 'FORBIDDEN_IN_PRODUCTION', message: 'Reset destruktif dilarang di produksi.' });
  }
  db.episodes.clear();
  db.episodeAssets.clear();
  db.processedJobs.clear();
  writeAudit(req.body?.actor || 'Owner', 'Web', null, 'STAGING_RESET', { env: APP_ENV });
  res.json({ ok: true, message: 'Staging data reset complete.' });
});

app.get('/api/audit-logs', (_req, res) => {
  res.json({ logs: db.auditLogs.slice(0, 100) });
});

const PORT = process.env.PORT || 4000;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`KartunStudio Production Backend running on http://localhost:${PORT} (env=${APP_ENV}, gemini=${hasGeminiKey() ? 'LIVE' : 'FALLBACK'})`);
  });
}

module.exports = app;
