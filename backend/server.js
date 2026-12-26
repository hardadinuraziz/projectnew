'use strict';

/**
 * KartunStudio Reference Backend API
 * Mengimplementasikan 6 Kontrak Delta Teknis Terbaru:
 * 1. Grace Period 3 Menit (POST /api/episodes/:id/approve & POST /api/episodes/:id/cancel-grace)
 * 2. Cakupan Versi Aset (POST /api/assets/:id/versions dengan apply_scope: new_only | pending_drafts)
 * 3. Blokir Content ID (blocked_cid = true ditolak langsung di worker render/mix)
 * 4. Retry Granular (retry_thumbnail, retry_playlist, set_private terpisah dari re-upload video)
 * 5. Instruksi -> Bank Aset (write-back episode_id <-> asset_id idempoten per job_id)
 * 6. Audit & Staging Reset (audit_logs terstruktur + reset khusus staging, dilarang di produksi)
 */

const express = require('express');
const app = express();
app.use(express.json());

const APP_ENV = process.env.APP_ENV || 'staging';
const SAFE_PAUSE_DISK_PCT = Number(process.env.SAFE_PAUSE_DISK_PCT || 85);

// In-memory store (replace with Supabase PostgreSQL client in production)
let db = {
  vpsDiskPct: 42,
  episodes: new Map(),
  assets: new Map([
    ['aud_1', { id: 'aud_1', name: 'Sunny Marimba Loop', type: 'BGM', blocked_cid: false, usage_count: 12, version: 'v1' }],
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
  return entry;
}

// Health check
app.get('/health', (_req, res) => {
  res.json({ ok: true, env: APP_ENV, vps_disk_pct: db.vpsDiskPct, safe_pause: db.vpsDiskPct >= SAFE_PAUSE_DISK_PCT });
});

// Delta 3 + Delta 5: Create Episode with Content ID Guard & Idempotent Asset Write-Back
app.post('/api/episodes', (req, res) => {
  const { id, channel_id, title, bgm_asset_id, asset_ids = [], job_id, actor = 'Operator', source = 'Web' } = req.body;
  if (db.vpsDiskPct >= SAFE_PAUSE_DISK_PCT) {
    return res.status(503).json({ error: 'PAUSED_DISK', message: 'Disk VPS >= 85%, antrean dijeda.' });
  }
  const bgm = db.assets.get(bgm_asset_id);
  if (bgm && bgm.blocked_cid) {
    writeAudit(actor, 'Worker', channel_id, 'REJECT_BLOCKED_CID', { episode_id: id, asset_id: bgm_asset_id });
    return res.status(422).json({ error: 'BLOCKED_CONTENT_ID', message: `Audio ${bgm.name} diblokir (blocked_cid=true).` });
  }

  const ep = {
    id,
    channel_id,
    title,
    state: 'PENDING_REVIEW',
    grace_until: null,
    idempotency_key: `idem_${id}_v1`,
    char_asset_version: 'v2',
    is_final: false
  };
  db.episodes.set(id, ep);

  // Delta 5: Idempotent write-back per job_id
  if (job_id && !db.processedJobs.has(job_id)) {
    db.processedJobs.add(job_id);
    for (const assetId of [bgm_asset_id, ...asset_ids].filter(Boolean)) {
      const asset = db.assets.get(assetId);
      if (asset) {
        asset.usage_count += 1;
        asset.cooldown_until = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      }
      db.episodeAssets.add(`${job_id}:${id}:${assetId}`);
    }
  }

  writeAudit(actor, source, channel_id, 'CREATE_EPISODE', { episode_id: id, job_id });
  res.status(201).json({ episode: ep });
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
  writeAudit(req.body.actor || 'Owner', req.body.source || 'Web', ep.channel_id, 'APPROVE_GRACE', {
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
  writeAudit(req.body.actor || 'Owner', req.body.source || 'Web', ep.channel_id, 'CANCEL_GRACE', { episode_id: ep.id });
  res.json({ episode_id: ep.id, state: ep.state });
});

// Delta 2: Asset Versioning with apply_scope (new_only | pending_drafts)
app.post('/api/assets/:id/versions', (req, res) => {
  const asset = db.assets.get(req.params.id);
  if (!asset) return res.status(404).json({ error: 'NOT_FOUND' });
  const apply_scope = req.body.apply_scope === 'pending_drafts' ? 'pending_drafts' : 'new_only';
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
  writeAudit(req.body.actor || 'Owner', req.body.source || 'Web', null, 'ASSET_VERSION_UPLOAD', {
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
    writeAudit(req.body.actor || 'Operator', req.body.source || 'Web', ep.channel_id, action.toUpperCase(), {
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
  writeAudit(req.body.actor || 'Owner', 'Web', null, 'STAGING_RESET', { env: APP_ENV });
  res.json({ ok: true, message: 'Staging data reset complete.' });
});

app.get('/api/audit-logs', (_req, res) => {
  res.json({ logs: db.auditLogs.slice(0, 100) });
});

const PORT = process.env.PORT || 4000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`KartunStudio API running on port ${PORT} (${APP_ENV})`));
}

module.exports = app;
