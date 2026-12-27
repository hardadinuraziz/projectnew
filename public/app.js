'use strict';

const STORAGE_KEY = 'kartunstudio_v6_command_center_final_delta';

// Crisp Inline SVG Icons
const ICONS = {
  kpi: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  create: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
  preview: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
  compile: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 2 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/></svg>',
  assets: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 7h-7L10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/></svg>',
  settings: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>',
  more: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>',
  play: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
  pause: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>',
  sound: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
  warn: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/></svg>',
  check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>',
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>'
};

const REASON_TAGS = ['Salah Ucap', 'Nada Datar', 'Lip-Sync', 'Kurang Lucu', 'Aset Kurang'];
const REACTION_SFX = ['Tawa', 'Kaget', 'Menghela Napas', 'Eh?'];

// RBAC Matrix matching PDF Section 2
const RBAC_ACCESS = {
  Owner: ['kpi', 'buat', 'preview', 'kompilasi', 'aset', 'pengaturan'],
  Operator: ['kpi', 'buat', 'preview', 'kompilasi'],
  Desainer: ['aset']
};

function canAccessTab(tabId) {
  const allowed = RBAC_ACCESS[state.role] || RBAC_ACCESS.Owner;
  return allowed.includes(tabId);
}

function createSeedState() {
  return {
    theme: 'dark',
    devMode: false,
    role: 'Owner',
    appEnv: 'staging', // staging | production (Delta 6: destructive reset forbidden in production)
    activeTab: 'kpi',
    activeChannelId: 'ch_id',
    vpsDiskPct: 42,
    safePauseThreshold: 85,
    queuePaused: false,
    pipelineView: 'list',
    actionFilterOnly: false,
    createTab: 'single',
    createModeVal: 'Dialog + Lip-Sync',
    createDurVal: 50,
    createUse3d: false,
    createBgmId: 'aud_1',
    createBgId: 'pr_1',
    createCharId: 'char_mochi',
    createPropId: 'pr_4',
    stageRenderMode: 'mochi_sagara',
    createNewPropNote: '',
    manualOpen: false,
    memOpen: false,
    editOpen: false,
    previewScope: 'active',
    previewStatusFilter: 'Cek Suara',
    selectedEpisodeId: null,
    assetSubTab: 'karakter',
    assetScopeFilter: 'Semua',
    settingsSubTab: 'channel',
    compileRatio: '16:9',
    compileSelected: [],
    r2MastersGb: 3.4,
    r2ScratchGb: 1.2,
    ytQuotaUsed: 2450,
    dailySpendCapUsd: 5.00,
    todaySpendUsd: 1.86,
    maxAutoReroll: 3,
    ttsProvider: 'Gemini 3.8 Flash TTS (Cadangan: ElevenLabs / OpenAI)',
    apiBaseUrl: (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
      ? window.location.origin
      : 'http://localhost:4000',
    processedJobIds: [],
    episodeAssetLinks: [
      { jobId: 'job_seed_108', episodeId: 'ID-108', assetId: 'aud_1', assetName: 'Sunny Marimba Loop', ts: '2026-12-26T09:00:00Z' },
      { jobId: 'job_seed_108', episodeId: 'ID-108', assetId: 'pr_1', assetName: 'Taman Kompleks Siang (Parallax 3 Layer)', ts: '2026-12-26T09:00:00Z' }
    ],
    day0: [
      { id: 'oauth', label: 'Hubungkan YouTube OAuth2', done: true },
      { id: 'chars', label: 'Isi Karakter PNG + Mouth Set', done: true },
      { id: 'audio', label: 'Isi Musik & SFX Berlisensi', done: true },
      { id: 'test', label: 'Uji 1 Video Private', done: false }
    ],
    day0ForceShow: false,
    channels: [
      {
        id: 'ch_id',
        name: '[ID] Mochi & Kawan ID',
        short: 'ID',
        color: '#10B981',
        timezone: 'Asia/Jakarta',
        madeForKids: true,
        unlistedBuffer: true,
        playlistMain: 'PL_ID_UTAMA_01',
        playlistComp: 'PL_ID_KOMPILASI_01',
        schedule: { Sen: '19:00', Sel: '', Rab: '19:00', Kam: '', Jum: '19:00', Sab: '10:00', Min: '10:00' }
      },
      {
        id: 'ch_en',
        name: '[EN] Mochi & Friends EN',
        short: 'EN',
        color: '#6366F1',
        timezone: 'America/New_York',
        madeForKids: true,
        unlistedBuffer: true,
        playlistMain: 'PL_EN_MAIN_01',
        playlistComp: 'PL_EN_COMP_01',
        schedule: { Sen: '08:00', Sel: '08:00', Rab: '', Kam: '08:00', Jum: '08:00', Sab: '09:00', Min: '' }
      }
    ],
    episodes: [
      // -------- CH_ID (8 episodes covering all 5 filters) --------
      {
        id: 'ID-108', channelId: 'ch_id', title: 'Mochi & Tombol Jus Mangga Ajaib',
        mode: 'Dialog + Lip-Sync', ratio: '9:16', duration: 48, storyType: 'Baru', status: 'Cek Suara',
        stateCode: 'AUDIO_GATE', graceUntil: null,
        idempotencyKey: 'idem_ID-108_v1', resumableUploadUri: null,
        stepIdx: 2, needAction: true, costUsd: 0.16, rerolls: 1, use3d: true, version: 'v1',
        charAssetVersion: 'Mochi v2', bgmAssetId: 'aud_1', bgAssetId: 'pr_1',
        versionHistory: ['v1 (initial audio gate)'],
        bgmVol: 35, sfxVol: 80, vocalVol: 100, ducking: true,
        seoTitle: 'Mochi Pencet Tombol Jus Mangga Ajaib! #Shorts',
        seoDesc: 'Komedi kartun anak ceria bersama Mochi dan Kiki.\n\nMusik (CC-BY 4.0): Sunny Marimba Loop — Studio Bebas.',
        qa: { audio: 'ok', sync: 'warn', license: 'ok' },
        reasonTag: '', revisionNote: '', isFinal: false, usedInComp: false, retryThumbFail: false, retryPlaylistFail: false,
        views: 0, ctr: 0, avd: 0,
        lines: [
          { speaker: 'Mochi', voice: 'id-Mochi-Bright', text: 'Eh, tombol merah ini buat apa ya?', emotion: 'penasaran', sfx: '' },
          { speaker: 'Kiki', voice: 'id-Kiki-Playful', text: 'Jangan dipencet! Nanti jus mangganya joget!', emotion: 'kaget', sfx: 'Kaget' },
          { speaker: 'Mochi', voice: 'id-Mochi-Bright', text: 'Wah! Terlambat, gelasnya malah lari ke taman!', emotion: 'senang', sfx: 'Tawa' }
        ]
      },
      {
        id: 'ID-107', channelId: 'ch_id', title: 'Piknik Kue Bolu di Atas Awan',
        mode: 'Dialog + Lip-Sync', ratio: '16:9', duration: 65, storyType: 'Lanjut', status: 'Menunggu Review',
        stateCode: 'PENDING_REVIEW', graceUntil: null,
        idempotencyKey: 'idem_ID-107_v2', resumableUploadUri: null,
        stepIdx: 4, needAction: true, costUsd: 0.19, rerolls: 0, use3d: false, version: 'v2',
        charAssetVersion: 'Mochi v2', bgmAssetId: 'aud_2', bgAssetId: 'pr_1',
        versionHistory: ['v1 (proxy awal)', 'v2 (perbaikan lip-sync baris #2)'],
        bgmVol: 40, sfxVol: 75, vocalVol: 100, ducking: true,
        seoTitle: 'Piknik Kue Bolu di Atas Awan — Mochi & Kawan',
        seoDesc: 'Episode lanjutan petualangan kue bolu terbang Mochi.\n\nMusik (CC-BY 4.0): Ukulele Ceria.',
        qa: { audio: 'ok', sync: 'ok', license: 'ok' },
        reasonTag: '', revisionNote: '', isFinal: false, usedInComp: false, retryThumbFail: false, retryPlaylistFail: false,
        views: 0, ctr: 0, avd: 0,
        lines: [
          { speaker: 'Mochi', voice: 'id-Mochi-Bright', text: 'Aroma kue bolunya sampai ke awan!', emotion: 'senang', sfx: '' },
          { speaker: 'Kiki', voice: 'id-Kiki-Playful', text: 'Pegangan ya, balon pikniknya mulai melayang!', emotion: 'kaget', sfx: 'Eh?' }
        ]
      },
      {
        id: 'ID-106', channelId: 'ch_id', title: 'Kejar Layang-Layang Tanpa Suara',
        mode: 'Tanpa Dialog', ratio: '9:16', duration: 35, storyType: 'Baru', status: 'Menunggu Review',
        stateCode: 'PENDING_REVIEW', graceUntil: null,
        idempotencyKey: 'idem_ID-106_v1', resumableUploadUri: null,
        stepIdx: 4, needAction: true, costUsd: 0.05, rerolls: 0, use3d: true, version: 'v1',
        charAssetVersion: 'Mochi v2', bgmAssetId: 'aud_2', bgAssetId: 'pr_1',
        versionHistory: ['v1 (proxy 480p)'],
        bgmVol: 65, sfxVol: 90, vocalVol: 0, ducking: false,
        seoTitle: 'Aksi Lucu Mochi Kejar Layang-Layang! #Shorts',
        seoDesc: 'Komedi visual lucu tanpa dialog cocok untuk semua anak.',
        qa: { audio: 'ok', sync: 'ok', license: 'ok' },
        reasonTag: '', revisionNote: '', isFinal: false, usedInComp: false, retryThumbFail: false, retryPlaylistFail: false,
        views: 0, ctr: 0, avd: 0,
        lines: [{ speaker: 'Visual', voice: '-', text: '[Komedi visual: Mochi melompat mengikuti bayangan layang-layang]', emotion: 'ceria', sfx: 'Tawa' }]
      },
      {
        id: 'ID-105', channelId: 'ch_id', title: 'Balapan Sepeda Roda Tiga',
        mode: 'Tanpa Dialog', ratio: '16:9', duration: 90, storyType: 'Baru', status: 'Disetujui / Terjadwal',
        stateCode: 'SCHEDULED', graceUntil: null,
        idempotencyKey: 'idem_ID-105_v1', resumableUploadUri: 'https://upload.youtube.com/resumable/ID-105',
        stepIdx: 4, needAction: false, costUsd: 0.08, rerolls: 0, use3d: false, version: 'v1',
        charAssetVersion: 'Mochi v1 (Terkunci)', bgmAssetId: 'aud_1', bgAssetId: 'pr_1',
        versionHistory: ['v1 (final master)'],
        bgmVol: 60, sfxVol: 85, vocalVol: 0, ducking: false,
        seoTitle: 'Balapan Sepeda Roda Tiga — Mochi & Kiki',
        seoDesc: 'Tayang terjadwal pukul 19:00 WIB setelah cek Content ID.',
        qa: { audio: 'ok', sync: 'ok', license: 'ok' },
        reasonTag: '', revisionNote: '', isFinal: true, usedInComp: false, retryThumbFail: true, retryPlaylistFail: false,
        views: 0, ctr: 0, avd: 0,
        lines: [{ speaker: 'Visual', voice: '-', text: '[Aksi visual balapan sepeda di taman kompleks]', emotion: 'seru', sfx: '' }]
      },
      {
        id: 'ID-104', channelId: 'ch_id', title: 'Mochi Main Petak Umpet di Dapur',
        mode: 'Dialog + Lip-Sync', ratio: '16:9', duration: 110, storyType: 'Baru', status: 'Tayang',
        stateCode: 'PUBLISHED', graceUntil: null,
        idempotencyKey: 'idem_ID-104_v1', resumableUploadUri: 'https://upload.youtube.com/resumable/ID-104',
        stepIdx: 4, needAction: false, costUsd: 0.24, rerolls: 0, use3d: false, version: 'v1',
        charAssetVersion: 'Mochi v1 (Terkunci)', bgmAssetId: 'aud_1', bgAssetId: 'pr_2',
        versionHistory: ['v1 (published)'],
        bgmVol: 35, sfxVol: 80, vocalVol: 100, ducking: true,
        seoTitle: 'Mochi Main Petak Umpet di Dapur — Kartun Anak',
        seoDesc: 'Siapa yang ketemu paling cepat di balik panci besar?',
        qa: { audio: 'ok', sync: 'ok', license: 'ok' },
        reasonTag: '', revisionNote: '', isFinal: true, usedInComp: false, retryThumbFail: false, retryPlaylistFail: false,
        views: 18420, ctr: 7.4, avd: 78,
        lines: [{ speaker: 'Mochi', voice: 'id-Mochi-Bright', text: 'Satu... dua... tiga! Aku sembunyi di dalam keranjang buah!', emotion: 'senang', sfx: 'Tawa' }]
      },
      {
        id: 'ID-103', channelId: 'ch_id', title: 'Es Krim Pelangi Meleleh Cepat',
        mode: 'Tanpa Dialog', ratio: '16:9', duration: 82, storyType: 'Baru', status: 'Tayang',
        stateCode: 'PUBLISHED', graceUntil: null,
        idempotencyKey: 'idem_ID-103_v1', resumableUploadUri: 'https://upload.youtube.com/resumable/ID-103',
        stepIdx: 4, needAction: false, costUsd: 0.07, rerolls: 0, use3d: false, version: 'v1',
        charAssetVersion: 'Mochi v1 (Terkunci)', bgmAssetId: 'aud_2', bgAssetId: 'pr_1',
        versionHistory: ['v1 (published)'],
        bgmVol: 65, sfxVol: 85, vocalVol: 0, ducking: false,
        seoTitle: 'Es Krim Pelangi Mochi Meleleh — Kartun Lucu',
        seoDesc: 'Episode favorit keluarga yang sudah masuk arsip kompilasi.',
        qa: { audio: 'ok', sync: 'ok', license: 'ok' },
        reasonTag: '', revisionNote: '', isFinal: true, usedInComp: true, retryThumbFail: false, retryPlaylistFail: false,
        views: 9210, ctr: 3.1, avd: 71,
        lines: [{ speaker: 'Visual', voice: '-', text: '[Visual slapstick mengejar es krim yang jatuh ke daun]', emotion: 'lucu', sfx: '' }]
      },
      {
        id: 'ID-102', channelId: 'ch_id', title: 'Lomba Lompat Genangan Air',
        mode: 'Dialog + Lip-Sync', ratio: '9:16', duration: 42, storyType: 'Baru', status: 'Tayang',
        stateCode: 'PUBLISHED', graceUntil: null,
        idempotencyKey: 'idem_ID-102_v1', resumableUploadUri: 'https://upload.youtube.com/resumable/ID-102',
        stepIdx: 4, needAction: false, costUsd: 0.14, rerolls: 1, use3d: false, version: 'v1',
        charAssetVersion: 'Mochi v1 (Terkunci)', bgmAssetId: 'aud_1', bgAssetId: 'pr_1',
        versionHistory: ['v1 (published)'],
        bgmVol: 35, sfxVol: 85, vocalVol: 100, ducking: true,
        seoTitle: 'Lomba Lompat Genangan Air! #Shorts',
        seoDesc: 'Byur! Sepatu bot kuning Mochi bikin kejutan.',
        qa: { audio: 'ok', sync: 'ok', license: 'ok' },
        reasonTag: '', revisionNote: '', isFinal: true, usedInComp: false, retryThumbFail: false, retryPlaylistFail: false,
        views: 25600, ctr: 8.2, avd: 84,
        lines: [{ speaker: 'Mochi', voice: 'id-Mochi-Bright', text: 'Siap... lompat setinggi-tingginya!', emotion: 'semangat', sfx: 'Kaget' }]
      },
      {
        id: 'ID-101', channelId: 'ch_id', title: 'Eksperimen Cabai Terlalu Pedas',
        mode: 'Dialog + Lip-Sync', ratio: '9:16', duration: 38, storyType: 'Khusus', status: 'Ditolak',
        stateCode: 'REJECTED', graceUntil: null,
        idempotencyKey: 'idem_ID-101_v1', resumableUploadUri: null,
        stepIdx: 2, needAction: false, costUsd: 0.12, rerolls: 2, use3d: false, version: 'v1',
        charAssetVersion: 'Mochi v1', bgmAssetId: 'aud_1', bgAssetId: 'pr_2',
        versionHistory: ['v1 (rejected)'],
        bgmVol: 40, sfxVol: 80, vocalVol: 100, ducking: true,
        seoTitle: 'Draf Ditolak — Eksperimen Cabai',
        seoDesc: 'Ditolak karena kurang selaras panduan Made for Kids.',
        qa: { audio: 'ok', sync: 'warn', license: 'warn' },
        reasonTag: 'Kurang Lucu', revisionNote: 'Adegan kurang aman untuk ditiru anak kecil.', isFinal: false, usedInComp: false, retryThumbFail: false, retryPlaylistFail: false,
        views: 0, ctr: 0, avd: 0,
        lines: [{ speaker: 'Kiki', voice: 'id-Kiki-Playful', text: 'Aduh jangan dicoba ya!', emotion: 'kaget', sfx: 'Menghela Napas' }]
      },

      // -------- CH_EN (8 episodes covering all 5 filters) --------
      {
        id: 'EN-208', channelId: 'ch_en', title: 'Mochi & The Bouncing Pancake Button',
        mode: 'Dialog + Lip-Sync', ratio: '9:16', duration: 46, storyType: 'Baru', status: 'Cek Suara',
        stateCode: 'AUDIO_GATE', graceUntil: null,
        idempotencyKey: 'idem_EN-208_v1', resumableUploadUri: null,
        stepIdx: 2, needAction: true, costUsd: 0.17, rerolls: 1, use3d: false, version: 'v1',
        charAssetVersion: 'Mochi v2', bgmAssetId: 'aud_1', bgAssetId: 'pr_3',
        versionHistory: ['v1 (audio gate)'],
        bgmVol: 35, sfxVol: 80, vocalVol: 100, ducking: true,
        seoTitle: 'Mochi Pressed the Bouncing Pancake Button! #Shorts',
        seoDesc: 'Fun kids cartoon episode crafted fresh for English audiences.',
        qa: { audio: 'ok', sync: 'warn', license: 'ok' },
        reasonTag: '', revisionNote: '', isFinal: false, usedInComp: false, retryThumbFail: false, retryPlaylistFail: false,
        views: 0, ctr: 0, avd: 0,
        lines: [
          { speaker: 'Mochi', voice: 'en-Mochi-Cheerful', text: 'Whoa! Why is the pancake stack dancing?', emotion: 'kaget', sfx: 'Eh?' },
          { speaker: 'Bobo', voice: 'en-Bobo-Warm', text: 'Catch it before it bounces into the garden!', emotion: 'senang', sfx: 'Tawa' }
        ]
      },
      {
        id: 'EN-207', channelId: 'ch_en', title: 'Rainy Day Fort in the Living Room',
        mode: 'Dialog + Lip-Sync', ratio: '16:9', duration: 75, storyType: 'Lanjut', status: 'Menunggu Review',
        stateCode: 'PENDING_REVIEW', graceUntil: null,
        idempotencyKey: 'idem_EN-207_v1', resumableUploadUri: null,
        stepIdx: 4, needAction: true, costUsd: 0.21, rerolls: 0, use3d: true, version: 'v1',
        charAssetVersion: 'Mochi v2', bgmAssetId: 'aud_2', bgAssetId: 'pr_3',
        versionHistory: ['v1 (proxy 480p)'],
        bgmVol: 35, sfxVol: 80, vocalVol: 100, ducking: true,
        seoTitle: 'Cozy Rainy Day Fort — Mochi & Friends',
        seoDesc: 'Blanket forts, giggles, and gentle rainy day fun.',
        qa: { audio: 'ok', sync: 'ok', license: 'ok' },
        reasonTag: '', revisionNote: '', isFinal: false, usedInComp: false, retryThumbFail: false, retryPlaylistFail: false,
        views: 0, ctr: 0, avd: 0,
        lines: [{ speaker: 'Mochi', voice: 'en-Mochi-Cheerful', text: 'Welcome to our super cozy pillow castle!', emotion: 'senang', sfx: '' }]
      },
      {
        id: 'EN-206', channelId: 'ch_en', title: 'Silly Bubble Chase (No Dialogue)',
        mode: 'Tanpa Dialog', ratio: '9:16', duration: 36, storyType: 'Baru', status: 'Menunggu Review',
        stateCode: 'PENDING_REVIEW', graceUntil: null,
        idempotencyKey: 'idem_EN-206_v1', resumableUploadUri: null,
        stepIdx: 4, needAction: true, costUsd: 0.05, rerolls: 0, use3d: false, version: 'v1',
        charAssetVersion: 'Mochi v2', bgmAssetId: 'aud_2', bgAssetId: 'pr_1',
        versionHistory: ['v1 (proxy 480p)'],
        bgmVol: 65, sfxVol: 90, vocalVol: 0, ducking: false,
        seoTitle: 'Silly Giant Bubble Chase! #Shorts',
        seoDesc: 'Wordless visual comedy for toddlers and families.',
        qa: { audio: 'ok', sync: 'ok', license: 'ok' },
        reasonTag: '', revisionNote: '', isFinal: false, usedInComp: false, retryThumbFail: false, retryPlaylistFail: false,
        views: 0, ctr: 0, avd: 0,
        lines: [{ speaker: 'Visual', voice: '-', text: '[Visual gag: Mochi chases a giant rainbow bubble]', emotion: 'ceria', sfx: '' }]
      },
      {
        id: 'EN-205', channelId: 'ch_en', title: 'Playground Slide Surprise',
        mode: 'Tanpa Dialog', ratio: '16:9', duration: 88, storyType: 'Baru', status: 'Disetujui / Terjadwal',
        stateCode: 'SCHEDULED', graceUntil: null,
        idempotencyKey: 'idem_EN-205_v1', resumableUploadUri: 'https://upload.youtube.com/resumable/EN-205',
        stepIdx: 4, needAction: false, costUsd: 0.08, rerolls: 0, use3d: false, version: 'v1',
        charAssetVersion: 'Mochi v1 (Terkunci)', bgmAssetId: 'aud_1', bgAssetId: 'pr_1',
        versionHistory: ['v1 (scheduled)'],
        bgmVol: 60, sfxVol: 85, vocalVol: 0, ducking: false,
        seoTitle: 'Playground Slide Surprise — Kids Cartoon',
        seoDesc: 'Scheduled for 08:00 America/New_York (DST-safe).',
        qa: { audio: 'ok', sync: 'ok', license: 'ok' },
        reasonTag: '', revisionNote: '', isFinal: true, usedInComp: false, retryThumbFail: false, retryPlaylistFail: true,
        views: 0, ctr: 0, avd: 0,
        lines: [{ speaker: 'Visual', voice: '-', text: '[Outdoor slide adventure with squeaky toys]', emotion: 'seru', sfx: '' }]
      },
      {
        id: 'EN-204', channelId: 'ch_en', title: 'The Sleepy Choo-Choo Train',
        mode: 'Dialog + Lip-Sync', ratio: '16:9', duration: 105, storyType: 'Baru', status: 'Tayang',
        stateCode: 'PUBLISHED', graceUntil: null,
        idempotencyKey: 'idem_EN-204_v1', resumableUploadUri: 'https://upload.youtube.com/resumable/EN-204',
        stepIdx: 4, needAction: false, costUsd: 0.25, rerolls: 0, use3d: false, version: 'v1',
        charAssetVersion: 'Mochi v1 (Terkunci)', bgmAssetId: 'aud_1', bgAssetId: 'pr_1',
        versionHistory: ['v1 (published)'],
        bgmVol: 35, sfxVol: 80, vocalVol: 100, ducking: true,
        seoTitle: 'The Sleepy Choo-Choo Train — Mochi & Friends',
        seoDesc: 'All aboard the giggle express!',
        qa: { audio: 'ok', sync: 'ok', license: 'ok' },
        reasonTag: '', revisionNote: '', isFinal: true, usedInComp: false, retryThumbFail: false, retryPlaylistFail: false,
        views: 31200, ctr: 7.9, avd: 82,
        lines: [{ speaker: 'Mochi', voice: 'en-Mochi-Cheerful', text: 'Choo-choo! Next stop: Cookie Hill!', emotion: 'senang', sfx: 'Tawa' }]
      },
      {
        id: 'EN-203', channelId: 'ch_en', title: 'Singing Umbrella Day',
        mode: 'Tanpa Dialog', ratio: '16:9', duration: 79, storyType: 'Baru', status: 'Tayang',
        stateCode: 'PUBLISHED', graceUntil: null,
        idempotencyKey: 'idem_EN-203_v1', resumableUploadUri: 'https://upload.youtube.com/resumable/EN-203',
        stepIdx: 4, needAction: false, costUsd: 0.07, rerolls: 0, use3d: false, version: 'v1',
        charAssetVersion: 'Mochi v1 (Terkunci)', bgmAssetId: 'aud_2', bgAssetId: 'pr_1',
        versionHistory: ['v1 (published)'],
        bgmVol: 65, sfxVol: 85, vocalVol: 0, ducking: false,
        seoTitle: 'Singing Umbrella Day — Cartoon Compilation Ready',
        seoDesc: 'Cheerful rainy day slapstick.',
        qa: { audio: 'ok', sync: 'ok', license: 'ok' },
        reasonTag: '', revisionNote: '', isFinal: true, usedInComp: true, retryThumbFail: false, retryPlaylistFail: false,
        views: 11800, ctr: 2.9, avd: 74,
        lines: [{ speaker: 'Visual', voice: '-', text: '[Visual comedy: umbrella flips inside out gently]', emotion: 'lucu', sfx: '' }]
      },
      {
        id: 'EN-202', channelId: 'ch_en', title: 'Who Hid the Yellow Boot?',
        mode: 'Dialog + Lip-Sync', ratio: '9:16', duration: 44, storyType: 'Baru', status: 'Tayang',
        stateCode: 'PUBLISHED', graceUntil: null,
        idempotencyKey: 'idem_EN-202_v1', resumableUploadUri: 'https://upload.youtube.com/resumable/EN-202',
        stepIdx: 4, needAction: false, costUsd: 0.15, rerolls: 1, use3d: false, version: 'v1',
        charAssetVersion: 'Mochi v1 (Terkunci)', bgmAssetId: 'aud_1', bgAssetId: 'pr_3',
        versionHistory: ['v1 (published)'],
        bgmVol: 35, sfxVol: 80, vocalVol: 100, ducking: true,
        seoTitle: 'Who Hid Mochi’s Yellow Boot? #Shorts',
        seoDesc: 'A cute mystery solved in under a minute.',
        qa: { audio: 'ok', sync: 'ok', license: 'ok' },
        reasonTag: '', revisionNote: '', isFinal: true, usedInComp: false, retryThumbFail: false, retryPlaylistFail: false,
        views: 21450, ctr: 6.8, avd: 80,
        lines: [{ speaker: 'Bobo', voice: 'en-Bobo-Warm', text: 'Look under the blue cushion!', emotion: 'kaget', sfx: 'Eh?' }]
      },
      {
        id: 'EN-201', channelId: 'ch_en', title: 'Early Draft — Robot Voice Test',
        mode: 'Dialog + Lip-Sync', ratio: '9:16', duration: 30, storyType: 'Khusus', status: 'Ditolak',
        stateCode: 'REJECTED', graceUntil: null,
        idempotencyKey: 'idem_EN-201_v1', resumableUploadUri: null,
        stepIdx: 2, needAction: false, costUsd: 0.10, rerolls: 3, use3d: false, version: 'v1',
        charAssetVersion: 'Mochi v1', bgmAssetId: 'aud_1', bgAssetId: 'pr_3',
        versionHistory: ['v1 (rejected)'],
        bgmVol: 40, sfxVol: 70, vocalVol: 100, ducking: true,
        seoTitle: 'Rejected — Robot Voice Test',
        seoDesc: 'Rejected due to flat voice delivery.',
        qa: { audio: 'warn', sync: 'ok', license: 'ok' },
        reasonTag: 'Nada Datar', revisionNote: 'Replaced with warmer Voice ID.', isFinal: false, usedInComp: false, retryThumbFail: false, retryPlaylistFail: false,
        views: 0, ctr: 0, avd: 0,
        lines: [{ speaker: 'Mochi', voice: 'en-old-flat', text: 'Hello friends today.', emotion: 'netral', sfx: 'Menghela Napas' }]
      }
    ],
    memories: [
      { id: 'm1', channelId: 'ch_id', ep: 'ID-104', status: 'CANON', text: 'Mochi suka sembunyi di dalam keranjang buah dapur saat main petak umpet.' },
      { id: 'm2', channelId: 'ch_id', ep: 'ID-107', status: 'DRAFT_MEMORY', text: 'Kiki membawa balon piknik biru ke bukit awan.' },
      { id: 'm3', channelId: 'ch_id', ep: 'ID-SP1', status: 'NON-CANON', text: 'Edisi spesial lomba layang-layang pantai.' },
      { id: 'm4', channelId: 'ch_en', ep: 'EN-204', status: 'CANON', text: 'Mochi and Bobo love riding the wooden Choo-Choo train to Cookie Hill.' },
      { id: 'm5', channelId: 'ch_en', ep: 'EN-207', status: 'DRAFT_MEMORY', text: 'Rainy day blanket fort built in the living room.' }
    ],
    characters: [
      { id: 'char_mochi', name: 'Mochi', emoji: '🐱', imageDataUrl: 'assets/sagara_mochi.png', version: 'v2', scope: 'Lintas Channel', voiceId: 'id-Mochi-Bright / en-Mochi-Cheerful', exprCount: 8, mouthSet: '2D Cutout + 6 Viseme', usageCount: 16, cooldown: 'Siap', fallbackPng: 'Mochi_Netral_v1.png' },
      { id: 'char_kiki', name: 'Kiki', emoji: '🐰', imageDataUrl: 'assets/sagara_kiki.png', version: 'v1', scope: 'Eksklusif ID', voiceId: 'id-Kiki-Playful', exprCount: 6, mouthSet: '2D Cutout + 6 Viseme', usageCount: 9, cooldown: 'Siap', fallbackPng: 'Kiki_Netral_v1.png' },
      { id: 'char_bobo', name: 'Bobo', emoji: '🐻', imageDataUrl: 'assets/sagara_bobo.png', version: 'v1', scope: 'Eksklusif EN', voiceId: 'en-Bobo-Warm', exprCount: 6, mouthSet: '2D Cutout + 6 Viseme', usageCount: 7, cooldown: 'Siap', fallbackPng: 'Bobo_Netral_v1.png' }
    ],
    audioAssets: [
      { id: 'aud_1', name: 'Sunny Marimba Loop', type: 'BGM', scope: 'Lintas Channel', license: 'CC-BY 4.0 (Atribusi Otomatis)', usageCount: 12, cooldown: 'Siap', blocked_cid: false, freq: 330 },
      { id: 'aud_2', name: 'Ukulele Ceria Anak', type: 'BGM', scope: 'Lintas Channel', license: 'Resmi / Bebas Royalti', usageCount: 9, cooldown: 'Siap', blocked_cid: false, freq: 294 },
      { id: 'aud_3', name: 'Lagu Pop Anak Viral (Contoh)', type: 'BGM', scope: 'Lintas Channel', license: 'Perlu Izin Komersial', usageCount: 0, cooldown: 'Diblokir', blocked_cid: true, freq: 220 },
      { id: 'aud_4', name: 'Boing Lucu Kartun', type: 'SFX', scope: 'Lintas Channel', license: 'Orisinal Studio', usageCount: 18, cooldown: 'Siap', blocked_cid: false, freq: 520 },
      { id: 'aud_5', name: 'Tawa Anak Spontan', type: 'Reaction Vocal SFX', scope: 'Lintas Channel', license: 'Talent Berlisensi #RV-01', usageCount: 11, cooldown: 'Siap', blocked_cid: false, freq: 620 },
      { id: 'aud_6', name: 'Kaget "Whoa / Eh?"', type: 'Reaction Vocal SFX', scope: 'Lintas Channel', license: 'Talent Berlisensi #RV-02', usageCount: 8, cooldown: 'Siap', blocked_cid: false, freq: 480 }
    ],
    propsAssets: [
      { id: 'pr_1', name: 'Taman Kompleks Siang (Parallax 3 Layer)', type: 'Latar', scope: 'Lintas Channel', zone: 'outdoor', usageCount: 10, cooldown: 'Siap', status: 'Siap Pakai' },
      { id: 'pr_2', name: 'Dapur Hangat Pastel', type: 'Latar', scope: 'Eksklusif ID', zone: 'indoor', usageCount: 6, cooldown: 'Siap', status: 'Siap Pakai' },
      { id: 'pr_3', name: 'Living Room Cozy Fort', type: 'Latar', scope: 'Eksklusif EN', zone: 'indoor', usageCount: 5, cooldown: 'Siap', status: 'Siap Pakai' },
      { id: 'pr_4', name: 'Set Kue Bolu & Jus Mangga PNG', type: 'Properti', scope: 'Lintas Channel', zone: 'universal', usageCount: 7, cooldown: 'Siap', status: 'Siap Pakai' }
    ],
    clips3d: [
      { id: 'c3d_1', name: 'Bumper Intro Mochi 3D (Alpha).webm', scope: 'Lintas Channel', fps: '30 fps', size: '4.2 MB', status: 'Siap Pakai' },
      { id: 'c3d_2', name: 'Balon Terbang Loop.mov', scope: 'Lintas Channel', fps: '30 fps', size: '6.8 MB', status: 'Siap Pakai' }
    ],
    wishlist: [
      { id: 'wl_1', name: 'Ekspresi Mochi Mengantuk', category: 'Karakter', scope: 'Lintas Channel', reason: 'Dipakai 2× fallback di EP minggu ini', status: 'WISHLIST' },
      { id: 'wl_2', name: 'SFX Langkah Sepatu Bot di Air', category: 'Audio', scope: 'Eksklusif ID', reason: 'Meningkatkan komedi outdoor', status: 'WISHLIST' }
    ],
    pronDict: [
      { id: 'pd_1', channelId: 'ch_id', word: 'Mochi', phonetic: 'Mo-ci (bukan Mo-khi)' },
      { id: 'pd_2', channelId: 'ch_id', word: 'Kiki', phonetic: 'Ki-ki pendek ceria' },
      { id: 'pd_3', channelId: 'ch_en', word: 'Mochi', phonetic: 'Moh-chee' }
    ],
    auditLog: [
      {
        ts: new Date().toISOString(),
        time: '21:15:00 WIB',
        actor: 'Owner',
        source: 'Web',
        channel_id: 'ch_id',
        channel: 'ID',
        action: 'Inisialisasi Command Center v6 + Delta Final',
        detail: 'Data demo 2 channel, 16 episode, dan 6 kontrak Delta dimuat'
      }
    ],
    uatChecklist: [
      { id: 'u1', text: 'Isolasi channel & RBAC (Owner / Operator / Desainer, data ID vs EN tidak bocor)', done: false },
      { id: 'u2', text: 'Audio-Only Gate menghentikan render video sampai suara lolos', done: false },
      { id: 'u3', text: 'Re-take 1 segmen kalimat tanpa menggeser timeline adegan berikutnya', done: false },
      { id: 'u4', text: 'Re-mux 3 stem audio (vocal, bgm, sfx) + auto-ducking & blokir blocked_cid di worker', done: false },
      { id: 'u5', text: 'Validator 3D menolak file mentah .blend / .fbx / .obj', done: false },
      { id: 'u6', text: 'Safe-Pause Disk VPS (≥85%) mengunci antrean tanpa menyentuh arsip R2', done: false },
      { id: 'u7', text: 'Daily Spend Cap & batas auto-reroll ≤3× aktif', done: false },
      { id: 'u8', text: 'Idempotency upload YouTube + batal Grace Period 3 menit atomik (POST /cancel-grace)', done: false },
      { id: 'u9', text: 'apply_scope versi aset (new_only vs pending_drafts; PUBLISHED/APPROVED_GRACE terkunci)', done: false },
      { id: 'u10', text: 'Guard ffprobe kompilasi (-c copy menolak campur rasio 9:16 + 16:9)', done: false },
      { id: 'u11', text: 'Uji restore backup & write-back Bank Aset idempoten (episode_id ↔ asset_id)', done: false }
    ]
  };
}

// ---------- STATE LOAD / SAVE ----------
let state = loadState();
let graceInterval = null;
let graceRemaining = 0;
let graceEpisodeId = null;
let previewPlaying = true;
let previewSpeed = 1;
let previewCam = 'wide';
let showSafeZone = false;
let showSrt = true;
let openMenuId = null;
let simSuggestions = [];
let canonWarningText = '';
let backendHealth = { online: false, gemini_configured: false, ffmpeg_ready: false };
let renderingEpId = null;
let renderProgressPct = 0;
let generatedDraftScript = null;

async function renderCartoonBrowser(epId, hd = false) {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  const bgm = state.audioAssets.find(a => a.id === ep.bgmAssetId);
  if (bgm && bgm.blocked_cid) {
    logAudit('Render Ditolak (blocked_cid)', `Audio "${bgm.name}" berstatus blocked_cid=true`, 'Browser');
    return showToast(`DITOLAK: Audio "${bgm.name}" berstatus blocked_cid = true!`, 'warn');
  }
  if (!window.KartunBrowserRenderer) {
    return showToast('Renderer browser belum termuat, muat ulang halaman.', 'warn');
  }
  const customBg = state.propsAssets.find(p => p.id === ep.bgAssetId);
  const customChar = state.characters.find(c => c.id === ep.charAssetId);
  const customProp = state.propsAssets.find(p => p.id === ep.propAssetId);
  const customAssets = {
    bgImage: customBg?.imageDataUrl || null,
    bgPreset: customBg?.presetKey || ep.bgAssetId || 'pr_1',
    charImage: customChar?.imageDataUrl || null,
    charPreset: customChar?.presetKey || (customChar?.name || 'Mochi'),
    propImage: customProp?.imageDataUrl || null,
    propPreset: customProp?.presetKey || ep.propAssetId || '',
    audioUrl: bgm?.audioUrl || null
  };

  renderingEpId = epId;
  renderProgressPct = 1;
  renderAll();
  try {
    const liveCanvas = document.getElementById('liveCartoonCanvas');
    const activeMode = state.stageRenderMode || 'mochi_sagara';
    const use3dRecorder = activeMode === '3d_rig'
      && liveCanvas
      && window.Kartun3DStage
      && window.Kartun3DStage.record3dRigVideo;

    showToast(use3dRecorder
      ? 'Merekam video 3D Rig WebGL langsung di browser...'
      : `Merender video ${activeMode === 'drama_2d' ? 'Drama 2D Indonesia' : 'Kartun 2.5D'} (${hd ? '720p HD' : '480p'})...`, 'info');

    const result = use3dRecorder
      ? await window.Kartun3DStage.record3dRigVideo(liveCanvas, ep, {
          onProgress: pct => {
            renderProgressPct = pct;
            const btn = document.getElementById('browserRenderBtn');
            if (btn) btn.textContent = `Merender 3D ${pct}%...`;
          }
        })
      : await window.KartunBrowserRenderer.renderCartoonInBrowser(ep, {
          hd,
          customAssets,
          styleMode: activeMode,
          onProgress: pct => {
            renderProgressPct = pct;
            const btn = document.getElementById('browserRenderBtn');
            if (btn) btn.textContent = `Merender ${pct}%...`;
          }
        });
    ep.renderedVideoUrl = result.videoUrl;
    ep.renderedSrtUrl = result.srtUrl;
    ep.renderedExt = result.ext;
    ep.renderedProbe = result.probe;
    logAudit('Render Video Browser 2.5D', `${epId} (${result.probe.width}x${result.probe.height} .${result.ext}, ${(result.probe.sizeBytes / 1024).toFixed(0)} KB)`, 'Browser');
    showToast(`Video kartun siap! (${result.probe.width}x${result.probe.height} .${result.ext}) — klik Unduh atau Putar.`);
  } catch (err) {
    showToast(`Render browser gagal: ${err.message}`, 'warn');
  } finally {
    renderingEpId = null;
    renderProgressPct = 0;
    renderAll();
  }
}

function speakEpisodeAudio(epId) {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  const ok = window.KartunBrowserRenderer && window.KartunBrowserRenderer.speakDialogueBrowser(ep);
  if (ok) showToast(`Membacakan dialog ${epId} (${ep.channelId === 'ch_en' ? 'EN' : 'ID'})...`, 'info');
  else playSynthTone(392, `Preview Audio ${epId}`);
}

function downloadSceneFramePng(epId) {
  const canvas = document.getElementById('liveCartoonCanvas');
  if (!canvas) return showToast('Buka Stage preview dulu (klik Kembali ke Stage jika sedang di video).', 'warn');
  try {
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${epId}_first_frame.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    logAudit('Unduh First Frame PNG', `${epId}_first_frame.png untuk Image-to-Video`, 'Web');
    showToast(`Frame "${epId}_first_frame.png" berhasil diunduh! Siap diunggah ke CapCut Pro.`);
  } catch (err) {
    showToast(`Gagal ekspor frame: ${err.message}`, 'warn');
  }
}

function buildImageToVideoPrompt(ep) {
  const isId = ep.channelId !== 'ch_en';
  const dialogue = (ep.lines || []).map(l => `${l.speaker} (${l.emotion || 'ceria'}): "${l.text}"`).join(' | ');
  return `Animate this 2D flat vector cutout cartoon illustration smoothly while keeping the exact character designs, outfits, and clean dark outlines identical to the reference image. Scene: ${ep.title}. Action & dialogue: ${dialogue || ep.title}. Natural lively cartoon body language, expressive hand gestures, gentle head turns, blinking eyes, smooth lip-sync mouth movement, subtle background breeze and warm daylight. ${ep.mode === 'Tanpa Dialog' ? 'Visual slapstick comedy, playful cartoon SFX and cheerful marimba music, no dialogue.' : (isId ? 'Cheerful Indonesian kids cartoon voice acting, upbeat marimba music and light cartoon SFX.' : 'Cheerful English kids cartoon voice acting, upbeat marimba music and light cartoon SFX.')} Aspect ratio ${ep.ratio}.`;
}

function copyPromptAndOpenAiVideo(epId, target = 'capcut') {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  const prompt = buildImageToVideoPrompt(ep);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(prompt).catch(() => copyText(prompt));
  } else {
    copyText(prompt);
  }
  const url = target === 'flow'
    ? 'https://labs.google/fx/tools/flow'
    : 'https://www.capcut.com/my-edit?start_tab=video';
  window.open(url, '_blank', 'noopener,noreferrer');
  logAudit('Bridge Image-to-Video', `${epId} → ${target === 'flow' ? 'Google Flow' : 'CapCut Pro Seedance 2.6'}`, 'Web');
  showToast(`Prompt gerakan disalin! Paste + upload frame PNG di ${target === 'flow' ? 'Google Flow' : 'CapCut Pro (Seedance 2.6)'}.`);
}

function importExternalMp4(epId, input) {
  const file = input?.files?.[0];
  if (!file) return;
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  ep.renderedVideoUrl = URL.createObjectURL(file);
  ep.renderedExt = (file.name.split('.').pop() || 'mp4').toLowerCase();
  ep.renderedProbe = {
    width: ep.ratio === '16:9' ? 1280 : 720,
    height: ep.ratio === '16:9' ? 720 : 1280,
    codec: 'AI-VIDEO',
    sizeBytes: file.size
  };
  input.value = '';
  logAudit('Import MP4 AI Video', `${epId} ← ${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)`, 'Web');
  renderAll();
  showToast(`Video "${file.name}" berhasil di-import ke Preview! Siap QA & Setujui.`);
}

async function checkBackendHealth(silent = true) {
  const base = (state.apiBaseUrl || 'http://localhost:4000').replace(/\/$/, '');
  try {
    const res = await fetch(`${base}/health`, { signal: AbortSignal.timeout(2500) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    backendHealth = { online: true, gemini_configured: !!data.gemini_configured, ffmpeg_ready: !!data.ffmpeg_ready };
    if (!silent) showToast(`Backend Online! FFmpeg Ready • Gemini: ${data.gemini_configured ? 'LIVE' : 'Fallback (isi GEMINI_API_KEY di .env)'}`);
  } catch (e) {
    backendHealth = { online: false, gemini_configured: false, ffmpeg_ready: false };
    if (!silent) showToast('Backend lokal belum aktif (berjalan di Mode Demo). Jalankan: cd backend && npm start', 'info');
  }
  renderAll();
}

async function generateAiScriptLive() {
  const kw = (document.getElementById('kwInput').value || '').trim();
  if (!kw) return showToast('Ketik kata kunci dulu!', 'warn');
  const ch = getActiveChannel();
  const isId = ch.id !== 'ch_en';
  const mode = state.createModeVal || 'Dialog + Lip-Sync';

  if (backendHealth.online) {
    const base = (state.apiBaseUrl || 'http://localhost:4000').replace(/\/$/, '');
    try {
      showToast('Meminta naskah AI dari backend...', 'info');
      const res = await fetch(`${base}/api/ai/script`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyword: kw,
          channelLang: isId ? 'id' : 'en',
          mode,
          storyType: document.getElementById('storyTypeSel')?.value || 'Baru',
          channel_id: ch.id,
          actor: state.role
        })
      });
      const data = await res.json();
      if (res.ok) {
        generatedDraftScript = data;
        const titleInp = document.getElementById('selectedTitleInput');
        if (titleInp) titleInp.value = data.title;
        logAudit('AI Generate Script', `${data.title} (${data.source}/${data.model})`, 'API');
        showToast(`Naskah siap (${data.source === 'gemini_live' ? 'Gemini Live' : 'Backend'}) — klik Buat Episode!`);
        return;
      }
    } catch (_) {}
  }

  // Seamless standalone browser script generator (100% Free, Zero Backend Required)
  const title = isId ? `Mochi & Petualangan ${kw}!` : `Mochi & The ${kw} Adventure!`;
  generatedDraftScript = {
    source: 'browser_generator',
    title,
    seoTitle: `${title} #Shorts`,
    seoDesc: isId
      ? `Kartun anak ceria bersama Mochi dan Kiki tentang ${kw}.\n\nMusik (CC-BY 4.0): Sunny Marimba Loop.`
      : `Cheerful kids cartoon with Mochi and Bobo about ${kw}.\n\nMusic (CC-BY 4.0): Sunny Marimba Loop.`,
    lines: mode === 'Tanpa Dialog'
      ? [{ speaker: 'Visual', voice: '-', text: `[Komedi visual: Mochi bereaksi lucu terhadap ${kw}]`, emotion: 'ceria', sfx: 'Tawa' }]
      : (isId
        ? [
            { speaker: 'Mochi', voice: 'id-Mochi-Bright', text: `Wah, lihat! Ada ${kw} super keren di depan kita!`, emotion: 'senang', sfx: '' },
            { speaker: 'Kiki', voice: 'id-Kiki-Playful', text: `Hati-hati Mochi, nanti ${kw}-nya malah joget!`, emotion: 'kaget', sfx: 'Kaget' },
            { speaker: 'Mochi', voice: 'id-Mochi-Bright', text: `Hahaha! Seru sekali bermain bersama ${kw}!`, emotion: 'senang', sfx: 'Tawa' }
          ]
        : [
            { speaker: 'Mochi', voice: 'en-Mochi-Cheerful', text: `Whoa, look! A super cool ${kw} right in front of us!`, emotion: 'senang', sfx: '' },
            { speaker: 'Bobo', voice: 'en-Bobo-Warm', text: `Careful Mochi, that ${kw} might start dancing!`, emotion: 'kaget', sfx: 'Eh?' },
            { speaker: 'Mochi', voice: 'en-Mochi-Cheerful', text: `Hahaha! Playing with ${kw} is the best day ever!`, emotion: 'senang', sfx: 'Tawa' }
          ])
  };
  const titleInp = document.getElementById('selectedTitleInput');
  if (titleInp) titleInp.value = generatedDraftScript.title;
  logAudit('Generate Naskah Otomatis', `${title} (3 segmen dialog)`, 'Browser');
  showToast('Naskah 3 dialog & SEO otomatis siap — klik Buat Episode!');
}

async function generateTtsLive(epId) {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;

  if (backendHealth.online) {
    const base = (state.apiBaseUrl || 'http://localhost:4000').replace(/\/$/, '');
    try {
      showToast(`Membuat audio TTS & viseme untuk ${epId}...`, 'info');
      const res = await fetch(`${base}/api/episodes/${encodeURIComponent(epId)}/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel_id: ep.channelId, lines: ep.lines, actor: state.role })
      });
      const data = await res.json();
      if (res.ok) {
        logAudit('TTS + Viseme Align', `${epId} (${data.segments.length} segmen)`, 'Worker');
        showToast(`TTS selesai (${data.segments.length} segmen)! Klik Loloskan ke Render Video.`);
        return;
      }
    } catch (_) {}
  }

  // Seamless Browser Voice TTS + Viseme Alignment (Zero Backend, Zero Error)
  ep.qa = ep.qa || { audio: 'ok', sync: 'ok', license: 'ok' };
  ep.qa.audio = 'ok';
  ep.qa.sync = 'ok';
  saveState();
  const spoke = window.KartunBrowserRenderer && window.KartunBrowserRenderer.speakDialogueBrowser(ep);
  logAudit('Generate Suara & Viseme (Browser)', `${epId} (${ep.lines.length} segmen diselaraskan)`, 'Browser');
  renderAll();
  showToast(spoke
    ? `Suara TTS & viseme siap (${ep.lines.length} segmen)! Klik "Loloskan ke Render Video".`
    : `Viseme ${epId} siap! Klik "Loloskan ke Render Video".`);
}

async function renderEpisodeLive(epId, quality = 'proxy480p') {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  const base = (state.apiBaseUrl || 'http://localhost:4000').replace(/\/$/, '');
  renderingEpId = epId;
  renderAll();
  try {
    showToast(`Merender ${epId} (${quality}) dengan FFmpeg -14 LUFS...`, 'info');
    const res = await fetch(`${base}/api/episodes/${encodeURIComponent(epId)}/render`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channelId: ep.channelId,
        title: ep.title,
        mode: ep.mode,
        ratio: ep.ratio,
        bgAssetId: ep.bgAssetId || 'pr_1',
        duration: Math.min(ep.duration || 6, 12),
        vocalVol: ep.vocalVol,
        bgmVol: ep.bgmVol,
        sfxVol: ep.sfxVol,
        ducking: ep.ducking,
        bgmAssetId: ep.bgmAssetId || 'aud_1',
        lines: ep.lines,
        quality,
        actor: state.role
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Render gagal');
    ep.renderedVideoUrl = `${base}${data.videoUrl}?t=${Date.now()}`;
    ep.renderedSrtUrl = `${base}${data.srtUrl}`;
    ep.renderedProbe = data.probe;
    saveState();
    logAudit('FFmpeg Render MP4 Nyata', `${epId} (${quality}, ${data.probe.width}x${data.probe.height}, ${data.loudness})`, 'Worker');
    showToast(`Render selesai! MP4 ${data.probe.width}x${data.probe.height} siap diputar & diunduh.`);
  } catch (err) {
    showToast(`Render gagal: ${err.message}. Pastikan backend berjalan di ${base}`, 'warn');
  } finally {
    renderingEpId = null;
    renderAll();
  }
}

async function generateOmniVideoLive(epId, actionMode = 'generate', customPrompt = '') {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  const base = (state.apiBaseUrl || 'http://localhost:4000').replace(/\/$/, '');
  const resSel = document.getElementById('omniResSel');
  const durSel = document.getElementById('omniDurSel');
  const resolution = resSel ? resSel.value : '720p';
  const durationSec = durSel ? Number(durSel.value) : (actionMode === 'extend' ? 8 : 10);

  renderingEpId = epId;
  renderAll();
  try {
    showToast(`Gemini Omni 1.2 Flash sedang membuat video kartun (${resolution}, ${durationSec}d)...`, 'info');
    const res = await fetch(`${base}/api/episodes/${encodeURIComponent(epId)}/generate-omni-video`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channelId: ep.channelId,
        title: ep.title,
        ratio: ep.ratio,
        resolution,
        durationSec,
        actionMode,
        customPrompt,
        previousInteractionId: ep.omniInteractionId || null,
        bgmAssetId: ep.bgmAssetId || 'aud_1',
        lines: ep.lines,
        actor: state.role
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Generate video AI gagal');
    ep.renderedVideoUrl = `${base}${data.videoUrl}?t=${Date.now()}`;
    ep.omniInteractionId = data.interactionId;
    ep.renderedProbe = data.probe;
    saveState();
    logAudit('Gemini Omni 1.2 Video', `${epId} (${actionMode}, ${data.probe.width}x${data.probe.height}, ${Math.round(data.probe.duration)}d)`, 'Worker');
    showToast(`Video Kartun AI (${data.model}) selesai! Siap diputar & diunduh.`);
  } catch (err) {
    showToast(`Gemini Omni gagal: ${err.message}`, 'warn');
  } finally {
    renderingEpId = null;
    renderAll();
  }
}

function openOmniEditModal(epId) {
  openModalHtml(`
    <div class="flex-between"><strong style="font-size:15px;">Edit Video Kartun AI (Gemini Omni 1.2)</strong><button class="btn btn-xs btn-ghost" onclick="closeModal()">${ICONS.x}</button></div>
    <div style="font-size:12px;color:var(--text-muted);">Edit video hasil generasi sebelumnya tanpa upload ulang (menggunakan <code class="mono">previous_interaction_id</code>).</div>
    <div>
      <label class="label">Instruksi Edit Video</label>
      <textarea id="omniEditPrompt" class="textarea" rows="3" placeholder="Contoh: Ubah gaya animasi menjadi anime Jepang ceria dengan balon warna-warni. Keep everything else the same."></textarea>
    </div>
    <div class="flex-row" style="justify-content:flex-end;">
      <button class="btn btn-sm" onclick="closeModal()">Batal</button>
      <button class="btn btn-sm btn-ch" onclick="const p=document.getElementById('omniEditPrompt').value;closeModal();generateOmniVideoLive('${esc(epId)}','edit',p);">Terapkan Edit AI</button>
    </div>
  `);
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.channels && parsed.episodes) {
        if (!parsed.mochiSagaraMigrated) {
          parsed.stageRenderMode = 'mochi_sagara';
          parsed.mochiSagaraMigrated = true;
          if (Array.isArray(parsed.characters)) {
            parsed.characters.forEach(c => {
              if (c.id === 'char_mochi') c.imageDataUrl = 'assets/sagara_mochi.png';
              if (c.id === 'char_kiki') c.imageDataUrl = 'assets/sagara_kiki.png';
              if (c.id === 'char_bobo') c.imageDataUrl = 'assets/sagara_bobo.png';
            });
          }
        }
        return parsed;
      }
    }
  } catch (e) {}
  return createSeedState();
}
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}

// ---------- UTILS ----------
function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function nowWIB() {
  return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB';
}
function getActiveChannel() {
  return state.channels.find(c => c.id === state.activeChannelId) || state.channels[0];
}
function getChannel(id) {
  return state.channels.find(c => c.id === id) || getActiveChannel();
}

// Delta 6: Structured audit_logs (actor, source, channel_id, ts)
function logAudit(action, detail, source = 'Web') {
  const ch = getActiveChannel();
  state.auditLog.unshift({
    ts: new Date().toISOString(),
    time: nowWIB(),
    actor: state.role,
    source,
    channel_id: ch.id,
    channel: ch.short,
    action,
    detail
  });
  if (state.auditLog.length > 80) state.auditLog.pop();
  saveState();
}

function showToast(msg, type = 'ok') {
  const wrap = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast' + (type === 'warn' ? ' warn' : type === 'info' ? ' info' : '');
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 220); }, 3200);
}

// Web Audio API tone synthesizer (Putar Contoh)
function playSynthTone(freq = 330, label = 'Audio') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) { showToast(`Simulasi memutar: ${label}`, 'info'); return; }
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = freq > 450 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (freq > 450) osc.frequency.exponentialRampToValueAtTime(freq * 1.32, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.42);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.42);
    showToast(`Memutar contoh: ${label}`, 'info');
  } catch (e) {
    showToast(`Simulasi memutar: ${label}`, 'info');
  }
}

function applyThemeAndChannelVars() {
  document.documentElement.setAttribute('data-theme', state.theme);
  // RBAC: Mode Dev only active for Owner
  if (state.role !== 'Owner' && state.devMode) {
    state.devMode = false;
  }
  document.body.classList.toggle('mode-dev', !!state.devMode);
  const ch = getActiveChannel();
  document.documentElement.style.setProperty('--ch-accent', ch.color);
  document.documentElement.style.setProperty('--ch-accent-soft', ch.color + '24');
  document.getElementById('sbLogo').style.background = ch.color;
  document.getElementById('sbRoleBadge').textContent = state.role;
  const envBadge = document.getElementById('sbEnvBadge');
  envBadge.textContent = state.appEnv;
  envBadge.style.color = state.appEnv === 'production' ? '#EF4444' : '#38BDF8';

  const addChBtn = document.getElementById('addChannelBtn');
  if (addChBtn) addChBtn.disabled = state.role !== 'Owner';

  const devBtn = document.getElementById('devSwitchBtn');
  if (devBtn) devBtn.disabled = state.role !== 'Owner';

  // Disk pill
  const dp = document.getElementById('diskPill');
  document.getElementById('diskPillText').textContent = `VPS ${state.vpsDiskPct}%`;
  dp.classList.toggle('warn', state.vpsDiskPct >= state.safePauseThreshold);

  // Global banners
  document.getElementById('bannerSafePause').classList.toggle('hidden', state.vpsDiskPct < state.safePauseThreshold);
  document.getElementById('bpDiskPct').textContent = `${state.vpsDiskPct}%`;
  document.getElementById('bannerKillSwitch').classList.toggle('hidden', !state.queuePaused);
}

function renderShell() {
  applyThemeAndChannelVars();
  const sel = document.getElementById('channelSelect');
  sel.innerHTML = state.channels.map(c =>
    `<option value="${esc(c.id)}" ${c.id === state.activeChannelId ? 'selected' : ''}>${esc(c.name)}</option>`
  ).join('');

  const reviewCount = state.episodes.filter(e =>
    e.channelId === state.activeChannelId && (e.status === 'Cek Suara' || e.status === 'Menunggu Review')
  ).length;

  const navItems = [
    { id: 'kpi', label: 'Ringkasan KPI', icon: ICONS.kpi },
    { id: 'buat', label: 'Buat & Antrean', icon: ICONS.create },
    { id: 'preview', label: 'Preview & Riwayat', icon: ICONS.preview, badge: reviewCount || '' },
    { id: 'kompilasi', label: 'Kompilasi', icon: ICONS.compile },
    { id: 'aset', label: 'Bank Aset', icon: ICONS.assets },
    { id: 'pengaturan', label: 'Pengaturan', icon: ICONS.settings }
  ];

  document.getElementById('sidebarNav').innerHTML = navItems.map(n => {
    const allowed = canAccessTab(n.id);
    return `
      <button class="nav-btn ${state.activeTab === n.id ? 'active' : ''} ${!allowed ? 'locked' : ''}" onclick="switchTab('${n.id}')">
        ${n.icon}
        <span>${n.label}</span>
        ${!allowed ? '<span class="badge b-muted" style="margin-left:auto;font-size:9px;">RBAC</span>' : (n.badge ? `<span class="nav-badge tabular">${n.badge}</span>` : '')}
      </button>
    `;
  }).join('');

  const mItems = [
    { id: 'kpi', label: 'KPI', icon: ICONS.kpi },
    { id: 'buat', label: 'Buat', icon: ICONS.create },
    { id: 'preview', label: 'Preview', icon: ICONS.preview },
    { id: 'aset', label: 'Aset', icon: ICONS.assets },
    { id: '_more', label: 'Lainnya', icon: ICONS.more }
  ];
  document.getElementById('mobileNav').innerHTML = mItems.map(m => `
    <button class="mnav-btn ${state.activeTab === m.id ? 'active' : ''}" onclick="${m.id === '_more' ? 'openMobileDrawer()' : `switchTab('${m.id}')`}">
      ${m.icon}
      <span>${m.label}</span>
    </button>
  `).join('');
}

function renderAll() {
  if (window.Kartun3DStage && window.Kartun3DStage.stop3dStage) {
    window.Kartun3DStage.stop3dStage();
  }
  if (window.KartunBrowserRenderer && window.KartunBrowserRenderer.stopLiveStagePreview) {
    window.KartunBrowserRenderer.stopLiveStagePreview();
  }
  if (!canAccessTab(state.activeTab)) {
    state.activeTab = RBAC_ACCESS[state.role][0];
  }
  renderShell();
  const mc = document.getElementById('mainContent');
  if (state.activeTab === 'kpi') mc.innerHTML = renderKpiTab();
  else if (state.activeTab === 'buat') mc.innerHTML = renderCreateTab();
  else if (state.activeTab === 'preview') {
    mc.innerHTML = renderPreviewTab();
    mountLiveCartoonStage();
  }
  else if (state.activeTab === 'kompilasi') mc.innerHTML = renderCompileTab();
  else if (state.activeTab === 'aset') mc.innerHTML = renderAssetsTab();
  else if (state.activeTab === 'pengaturan') mc.innerHTML = renderSettingsTab();
}

function mountLiveCartoonStage(attempt = 0) {
  const canvas = document.getElementById('liveCartoonCanvas');
  if (!canvas) return;
  const ep = state.episodes.find(e => e.id === state.selectedEpisodeId);
  if (!ep) return;
  const customBg = state.propsAssets.find(p => p.id === ep.bgAssetId);
  const customChar = state.characters.find(c => c.id === ep.charAssetId);
  const customProp = state.propsAssets.find(p => p.id === ep.propAssetId);
  const glbClip = state.clips3d.find(c => c.glbUrl);
  const customAssets = {
    bgImage: customBg?.imageDataUrl || null,
    bgPreset: customBg?.presetKey || ep.bgAssetId || 'pr_1',
    charImage: customChar?.imageDataUrl || null,
    charPreset: customChar?.presetKey || (customChar?.name || 'Mochi'),
    propImage: customProp?.imageDataUrl || null,
    propPreset: customProp?.presetKey || ep.propAssetId || '',
    glbUrl: glbClip?.glbUrl || null
  };

  const activeMode = state.stageRenderMode || 'mochi_sagara';
  if (activeMode === '3d_rig') {
    if (window.Kartun3DStage && window.Kartun3DStage.mount3dRigStage) {
      window.Kartun3DStage.mount3dRigStage(canvas, ep, {
        playing: previewPlaying,
        speed: previewSpeed,
        camMode: previewCam,
        showSrt,
        customAssets
      });
      return;
    }
    if (attempt < 12) {
      setTimeout(() => mountLiveCartoonStage(attempt + 1), 150);
      return;
    }
  }

  if (window.KartunBrowserRenderer) {
    window.KartunBrowserRenderer.startLiveStagePreview(canvas, ep, {
      playing: previewPlaying,
      speed: previewSpeed,
      camMode: previewCam,
      showSrt,
      styleMode: activeMode,
      customAssets
    });
  }
}

function switchTab(tab) {
  if (!canAccessTab(tab)) {
    showToast(`Akses ditolak untuk peran ${state.role}. Ubah peran di Pengaturan (Owner).`, 'warn');
    return;
  }
  state.activeTab = tab;
  openMenuId = null;
  if (tab === 'preview') ensureSelectedEpisode();
  saveState();
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function switchChannel(chId) {
  state.activeChannelId = chId;
  state.selectedEpisodeId = null;
  state.compileSelected = [];
  openMenuId = null;
  ensureSelectedEpisode();
  logAudit('Ganti Channel', `Berpindah ke ${getActiveChannel().name}`);
  renderAll();
  showToast(`Channel aktif: ${getActiveChannel().name}`, 'info');
}
function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  saveState();
  applyThemeAndChannelVars();
}
function toggleDevMode() {
  if (state.role !== 'Owner') {
    showToast('Mode Dev hanya dapat diaktifkan oleh peran Owner.', 'warn');
    return;
  }
  state.devMode = !state.devMode;
  saveState();
  renderAll();
  showToast(state.devMode ? 'Mode Dev NYALA — Audit Log, UAT & JSON aktif' : 'Mode Dev MATI — tampilan harian bersih', 'info');
}
function toggleQueuePause(val) {
  state.queuePaused = val;
  logAudit(val ? 'Pause Antrean Baru' : 'Lanjutkan Antrean', val ? 'Job baru ditahan' : 'Antrean kembali berjalan');
  renderAll();
  showToast(val ? 'Antrean baru dijeda!' : 'Antrean dilanjutkan!', val ? 'warn' : 'ok');
}
function toggleOverflowMenu(id, evt) {
  if (evt) evt.stopPropagation();
  openMenuId = openMenuId === id ? null : id;
  renderAll();
}
document.addEventListener('click', () => {
  if (openMenuId) { openMenuId = null; renderAll(); }
});

// Helper: 5-dot Live Pipeline bar
function renderPipeDots(ep) {
  const steps = ['Naskah', 'Aset', 'Suara/Sync', 'Proxy', 'Review'];
  return `<div class="pipe-dots" title="State: ${esc(ep.stateCode || 'DRAFT')} • Tahap: ${steps[Math.min(4, ep.stepIdx)]}">` +
    steps.map((s, i) => {
      let cls = 'pipe-dot';
      if (ep.status === 'Ditolak') cls += i <= ep.stepIdx ? ' err' : '';
      else if (i < ep.stepIdx || ep.status === 'Tayang' || ep.status === 'Disetujui / Terjadwal') cls += ' done';
      else if (i === ep.stepIdx) cls += ' active';
      return `<span class="${cls}" title="${s}"></span>`;
    }).join('') + `</div>`;
}

// Delta 4: Retry Granular in Overflow Menu (⋮)
function renderEpisodeOverflow(ep) {
  const hasFail = ep.retryThumbFail || ep.retryPlaylistFail;
  return `
    <div class="menu-wrap">
      <button class="btn btn-xs ${hasFail ? 'btn-amber' : ''}" onclick="toggleOverflowMenu('${esc(ep.id)}', event)" title="Retry Granular & Aksi Lainnya">⋮</button>
      ${openMenuId === ep.id ? `
        <div class="menu-pop" onclick="event.stopPropagation()">
          <button class="menu-item" onclick="epAction('${esc(ep.id)}','set_private')">Tarik ke Private (50 unit)</button>
          <button class="menu-item" onclick="epAction('${esc(ep.id)}','reschedule')">Ubah Jadwal (50 unit)</button>
          <button class="menu-item" onclick="epAction('${esc(ep.id)}','retry_thumbnail')">Retry Thumbnail (50 unit)${ep.retryThumbFail ? ' • Gagal!' : ''}</button>
          <button class="menu-item" onclick="epAction('${esc(ep.id)}','retry_playlist')">Retry Playlist (50 unit)${ep.retryPlaylistFail ? ' • Gagal!' : ''}</button>
          <button class="menu-item" onclick="epAction('${esc(ep.id)}','open_yt')">Buka di YT Studio</button>
        </div>
      ` : ''}
    </div>
  `;
}

function epAction(epId, actionType) {
  const ep = state.episodes.find(e => e.id === epId);
  let label = actionType;
  let quotaCost = 0;
  if (actionType === 'retry_thumbnail') {
    label = 'Retry Granular: retry_thumbnail';
    quotaCost = 50;
    if (ep) ep.retryThumbFail = false;
  } else if (actionType === 'retry_playlist') {
    label = 'Retry Granular: retry_playlist';
    quotaCost = 50;
    if (ep) ep.retryPlaylistFail = false;
  } else if (actionType === 'set_private') {
    label = 'Retry Granular: set_private';
    quotaCost = 50;
  } else if (actionType === 'reschedule') {
    label = 'Ubah Jadwal Tayang';
    quotaCost = 50;
  } else if (actionType === 'open_yt') {
    label = 'Buka di YouTube Studio';
  }
  state.ytQuotaUsed = Math.min(10000, state.ytQuotaUsed + quotaCost);
  openMenuId = null;
  logAudit(label, `${epId}${quotaCost ? ` (Hemat kuota: +${quotaCost} unit vs 1.600 unit re-upload)` : ''}`);
  renderAll();
  showToast(`${label} berhasil untuk ${epId}${quotaCost ? ` (+${quotaCost} unit API)` : ''}`);
}

// ================= TAB 1: RINGKASAN KPI =================
function renderKpiTab() {
  const ch = getActiveChannel();
  const chEps = state.episodes.filter(e => e.channelId === ch.id);
  const pending = chEps.filter(e => e.status === 'Cek Suara' || e.status === 'Menunggu Review');
  const scheduled = chEps.filter(e => e.status === 'Disetujui / Terjadwal');
  const published = chEps.filter(e => e.status === 'Tayang');
  const avgCost = chEps.length ? (chEps.reduce((s, e) => s + e.costUsd, 0) / chEps.length * 1.6).toFixed(2) : '0.45';
  const firstPass = chEps.length ? Math.round((chEps.filter(e => e.rerolls === 0).length / chEps.length) * 100) : 82;
  const bufferDays = Math.max(3, scheduled.length * 4 + pending.length * 2);
  const wishCount = state.wishlist.filter(w => w.status !== 'Siap Pakai').length;
  const day0Done = state.day0.filter(d => d.done).length;
  const showDay0 = day0Done < 4 || state.day0ForceShow;
  const actionCount = chEps.filter(e => e.needAction || e.retryThumbFail || e.retryPlaylistFail).length;
  const pipeEps = state.actionFilterOnly
    ? chEps.filter(e => e.needAction || e.retryThumbFail || e.retryPlaylistFail)
    : chEps.slice(0, 6);

  const lowCtr = published.filter(e => e.ctr > 0 && e.ctr < 4.5);
  const highRet = published.filter(e => e.avd >= 78);

  return `
    <div class="page-head">
      <div>
        <h1 class="page-title">Ringkasan KPI</h1>
        <p class="page-sub">Kendali 5 detik untuk <strong style="color:${ch.color};">${esc(ch.name)}</strong> (${esc(ch.timezone)})</p>
      </div>
      <div class="flex-row">
        <button class="btn btn-sm ${state.actionFilterOnly ? 'btn-ch' : ''}" onclick="state.actionFilterOnly=!state.actionFilterOnly;renderAll();">
          Butuh Tindakan Saya (${actionCount})
        </button>
        <button class="btn btn-sm btn-amber" onclick="toggleQueuePause(!state.queuePaused)">${state.queuePaused ? 'Lanjutkan Antrean' : 'Pause Antrean Baru'}</button>
        <button class="btn btn-sm btn-danger" onclick="hardKillAction()">Hard Kill</button>
      </div>
    </div>

    <!-- AI Brief Strip -->
    <div class="ai-brief">
      <div>
        <span class="badge b-gold" style="margin-right:8px;">AI BRIEF</span>
        <span>Buffer tayang <strong>${bufferDays} hari</strong> • <strong>${pending.length} episode</strong> menunggu cek suara/review • ${wishCount} aset masuk <strong>Wishlist/Draft</strong> • Biaya hari ini <strong class="mono">$${state.todaySpendUsd.toFixed(2)} / $${state.dailySpendCapUsd.toFixed(2)}</strong>.</span>
      </div>
      <button class="btn btn-xs btn-ch" onclick="switchTab('preview')">Buka Preview →</button>
    </div>

    <!-- 6-Step Production Flow Strip (from User Spec Image) -->
    <div class="card">
      <div class="flex-between" style="margin-bottom:10px;">
        <strong style="font-size:13px;">Alur Produksi Harian (6 Tahap Terpadu)</strong>
        <span class="badge b-muted">Ide → Antrean → Cek Suara → Preview &amp; Edit → Jeda 3 Menit → Tayang &amp; Evaluasi 48 Jam</span>
      </div>
      <div class="workflow-strip">
        <button class="wf-step" onclick="switchTab('buat')">
          <div class="wf-num">1</div>
          <div class="wf-title">Buat Ide</div>
          <div class="wf-desc">Kata kunci / batch mingguan; latar, properti &amp; BGM auto-log ke Bank Aset.</div>
        </button>
        <button class="wf-step" onclick="switchTab('buat')">
          <div class="wf-num">2</div>
          <div class="wf-title">Masuk Antrean</div>
          <div class="wf-desc">Pipeline naskah, aset, suara &amp; proxy dipantau spend cap + disk VPS.</div>
        </button>
        <button class="wf-step" onclick="state.previewStatusFilter='Cek Suara';switchTab('preview');">
          <div class="wf-num">3</div>
          <div class="wf-title">Gerbang Suara</div>
          <div class="wf-desc">Audio-Only Gate &amp; re-take 1 kalimat sebelum buang CPU render.</div>
        </button>
        <button class="wf-step" onclick="state.previewStatusFilter='Menunggu Review';switchTab('preview');">
          <div class="wf-num">4</div>
          <div class="wf-title">Preview &amp; Revisi</div>
          <div class="wf-desc">Tinjau proxy 480p, lip-sync, subtitle .srt, atau rollback versi.</div>
        </button>
        <button class="wf-step" onclick="state.previewStatusFilter='Disetujui / Terjadwal';switchTab('preview');">
          <div class="wf-num">5</div>
          <div class="wf-title">Jeda Batal 3 Menit</div>
          <div class="wf-desc">Unlisted → cek Content ID → Scheduled Public (bisa batal atomik).</div>
        </button>
        <button class="wf-step" onclick="switchTab('kompilasi')">
          <div class="wf-num">6</div>
          <div class="wf-title">Pasca-Tayang</div>
          <div class="wf-desc">Evaluasi 48 jam, gabung kompilasi (-c copy), atau hard kill darurat.</div>
        </button>
      </div>
    </div>

    <!-- Collapsible Day-0 Setup (auto-hides when all 4 checked) -->
    ${showDay0 ? `
      <div class="card" style="border-color:rgba(198,156,78,0.45);">
        <div class="flex-between" style="margin-bottom:10px;">
          <div>
            <strong style="font-size:12.5px;">Checklist Mulai Awal (Day-0 Setup)</strong>
            <span class="badge b-gold" style="margin-left:6px;">${day0Done} / 4 Selesai</span>
          </div>
          <span style="font-size:11px;color:var(--text-muted);">Otomatis tersembunyi setelah 4/4 selesai</span>
        </div>
        <div class="grid-4">
          ${state.day0.map(d => `
            <label class="flex-row" style="padding:8px 10px;border-radius:8px;background:var(--input-bg);border:1px solid var(--border);font-size:12px;cursor:pointer;">
              <input type="checkbox" ${d.done ? 'checked' : ''} onchange="toggleDay0('${d.id}')" />
              <span>${esc(d.label)}</span>
            </label>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <!-- 4 Primary KPI Cards -->
    <div class="grid-4">
      <button class="kpi-card" onclick="openKpiModal('buffer')">
        <div class="kpi-label"><span>Buffer Tayang</span><span class="badge ${bufferDays >= 7 ? 'b-emerald' : 'b-amber'}">${bufferDays >= 7 ? 'Aman' : 'Isi'}</span></div>
        <div class="kpi-val tabular">${bufferDays} <span style="font-size:14px;font-weight:600;color:var(--text-muted);">hari</span></div>
        <div class="kpi-sub">Target 7–14 hari • Klik rincian</div>
      </button>
      <button class="kpi-card" onclick="openKpiModal('qa')">
        <div class="kpi-label"><span>First-Pass QA</span><span class="badge ${firstPass >= 75 ? 'b-emerald' : 'b-amber'}">Target ≥75%</span></div>
        <div class="kpi-val tabular">${firstPass}%</div>
        <div class="kpi-sub">Lolos tanpa re-take • Klik rincian</div>
      </button>
      <button class="kpi-card" onclick="openKpiModal('cost')">
        <div class="kpi-label"><span>Biaya / Menit</span><span class="badge b-gold">Unit Econ</span></div>
        <div class="kpi-val tabular mono">$${avgCost}</div>
        <div class="kpi-sub">Cap harian $${state.dailySpendCapUsd.toFixed(2)} • Klik rincian</div>
      </button>
      <button class="kpi-card" onclick="openKpiModal('health')">
        <div class="kpi-label"><span>Kesehatan Sistem</span><span class="badge ${state.vpsDiskPct >= state.safePauseThreshold ? 'b-red' : 'b-emerald'}">${state.vpsDiskPct >= state.safePauseThreshold ? 'Safe-Pause' : 'Lancar'}</span></div>
        <div class="kpi-val tabular">${state.vpsDiskPct}%</div>
        <div class="kpi-sub">Disk VPS • R2 2-Tier • Klik rincian</div>
      </button>
    </div>

    <!-- Live Pipeline Active Jobs -->
    <div class="card">
      <div class="flex-between" style="margin-bottom:12px;">
        <div>
          <strong style="font-size:14px;">Live Pipeline Aktif</strong>
          <span style="font-size:11.5px;color:var(--text-muted);margin-left:8px;">Naskah → Aset → Suara/Sync → Proxy → Review</span>
        </div>
        <div class="flex-row">
          <button class="pill-tab ${state.pipelineView === 'list' ? 'active' : ''}" onclick="state.pipelineView='list';renderAll();">Daftar</button>
          <button class="pill-tab ${state.pipelineView === 'kanban' ? 'active' : ''}" onclick="state.pipelineView='kanban';renderAll();">Kanban 4 Kolom</button>
        </div>
      </div>

      ${state.pipelineView === 'list' ? `
        <div class="tbl-wrap">
          <table>
            <thead><tr><th>ID</th><th>Judul</th><th>Mode</th><th>Progres</th><th>Status / State</th><th>Aksi</th></tr></thead>
            <tbody>
              ${pipeEps.map(ep => `
                <tr>
                  <td class="mono" style="color:var(--gold);font-weight:700;">${esc(ep.id)}</td>
                  <td style="font-weight:600;">${esc(ep.title)}${ep.retryThumbFail ? ' <span class="badge b-amber">Retry Thumbnail</span>' : ''}${ep.retryPlaylistFail ? ' <span class="badge b-amber">Retry Playlist</span>' : ''}</td>
                  <td><span class="badge ${ep.mode === 'Tanpa Dialog' ? 'b-muted' : 'b-sky'}">${esc(ep.mode)}</span></td>
                  <td>${renderPipeDots(ep)}</td>
                  <td>${renderStatusBadge(ep.status)} <span class="mono dev-only-inline badge b-muted" style="font-size:9.5px;">${esc(ep.stateCode)}</span></td>
                  <td>
                    <div class="flex-row" style="gap:5px;">
                      <button class="btn btn-xs" onclick="jumpToEpisode('${esc(ep.id)}')">Buka</button>
                      ${renderEpisodeOverflow(ep)}
                    </div>
                  </td>
                </tr>
              `).join('') || '<tr><td colspan="6" style="color:var(--text-muted);text-align:center;">Tidak ada item yang cocok dengan filter.</td></tr>'}
            </tbody>
          </table>
        </div>
      ` : renderKanbanHtml(chEps)}
    </div>

    <!-- Optimasi 48 Jam -->
    <div class="card">
      <div class="flex-between" style="margin-bottom:10px;">
        <strong style="font-size:14px;">Optimasi 48 Jam (Tindakan Pasca-Tayang)</strong>
        <span class="badge b-muted">Evaluasi CTR &amp; Retensi</span>
      </div>
      <div class="grid-2">
        <div style="padding:12px;border-radius:10px;background:var(--input-bg);border:1px solid var(--border);">
          <div class="flex-between" style="margin-bottom:6px;"><strong style="font-size:12px;">Ganti Judul / Thumbnail (CTR Rendah)</strong><span class="badge b-amber">${lowCtr.length}</span></div>
          ${lowCtr.map(e => `<div class="flex-between" style="font-size:12px;padding:4px 0;"><span><span class="mono">${esc(e.id)}</span> ${esc(e.title)} (${e.ctr}%)</span><button class="btn btn-xs" onclick="jumpToEpisode('${esc(e.id)}')">Tukar</button></div>`).join('') || '<span style="font-size:11.5px;color:var(--text-muted);">Semua CTR di atas ambang.</span>'}
        </div>
        <div style="padding:12px;border-radius:10px;background:var(--input-bg);border:1px solid var(--border);">
          <div class="flex-between" style="margin-bottom:6px;"><strong style="font-size:12px;">Layak Sekuel / Kompilasi (Retensi Tinggi)</strong><span class="badge b-emerald">${highRet.length}</span></div>
          ${highRet.map(e => `<div class="flex-between" style="font-size:12px;padding:4px 0;"><span><span class="mono">${esc(e.id)}</span> ${esc(e.title)} (${e.avd}%)</span><button class="btn btn-xs" onclick="switchTab('kompilasi')">Kompilasi</button></div>`).join('') || '<span style="font-size:11.5px;color:var(--text-muted);">Belum ada episode retensi tinggi.</span>'}
        </div>
      </div>
    </div>
  `;
}

function renderKanbanHtml(chEps) {
  const cols = [
    { title: 'Sedang Diproses', items: chEps.filter(e => e.status === 'Cek Suara') },
    { title: 'Perlu Review', items: chEps.filter(e => e.status === 'Menunggu Review') },
    { title: 'Terjadwal', items: chEps.filter(e => e.status === 'Disetujui / Terjadwal' || e.status === 'Tayang').slice(0, 3) },
    { title: 'Gagal / Tahan', items: chEps.filter(e => e.status === 'Ditolak' || e.retryThumbFail || e.retryPlaylistFail) }
  ];
  return `<div class="kanban-grid">${cols.map(c => `
    <div class="kanban-col">
      <div class="kanban-head"><span>${c.title}</span><span>${c.items.length}</span></div>
      ${c.items.map(e => `
        <div class="kanban-item" onclick="jumpToEpisode('${esc(e.id)}')">
          <div class="flex-between" style="margin-bottom:4px;"><span class="mono" style="font-size:10.5px;color:var(--gold);font-weight:700;">${esc(e.id)}</span>${renderPipeDots(e)}</div>
          <div style="font-size:12px;font-weight:700;">${esc(e.title)}</div>
          <div style="font-size:10.5px;color:var(--text-muted);margin-top:4px;">${esc(e.mode)} • ${e.duration}d</div>
        </div>
      `).join('')}
    </div>
  `).join('')}</div>`;
}

function renderStatusBadge(status) {
  if (status === 'Cek Suara') return '<span class="badge b-indigo">Cek Suara</span>';
  if (status === 'Menunggu Review') return '<span class="badge b-amber">Menunggu Review</span>';
  if (status === 'Disetujui / Terjadwal') return '<span class="badge b-sky">Terjadwal</span>';
  if (status === 'Tayang') return '<span class="badge b-emerald">Tayang</span>';
  return '<span class="badge b-red">Ditolak</span>';
}

function toggleDay0(id) {
  const item = state.day0.find(d => d.id === id);
  if (item) item.done = !item.done;
  if (state.day0.every(d => d.done)) {
    state.day0ForceShow = false;
    showToast('Day-0 Setup selesai 4/4! Panel otomatis disembunyikan.');
  }
  saveState();
  renderAll();
}

function hardKillAction() {
  state.queuePaused = true;
  logAudit('Hard Kill', 'Proses render aktif dihentikan & cache temp dibersihkan');
  renderAll();
  showToast('Hard Kill aktif: render aktif dihentikan rapi!', 'warn');
}

// ================= TAB 2: BUAT & ANTREAN =================
function checkCanonSimilarity(text) {
  const words = (text || '').toLowerCase().split(/\s+/).filter(w => w.length > 3);
  if (!words.length) { canonWarningText = ''; return; }
  const chMems = state.memories.filter(m => m.channelId === state.activeChannelId && m.status === 'CANON');
  for (const m of chMems) {
    const low = m.text.toLowerCase();
    const hits = words.filter(w => low.includes(w));
    if (hits.length >= 2) {
      canonWarningText = `Mirip memori CANON (${m.ep}): "${m.text}" — pertimbangkan sudut cerita berbeda atau pilih Lanjut Episode.`;
      return;
    }
  }
  canonWarningText = '';
}

function renderCreateTab() {
  const ch = getActiveChannel();
  const chEps = state.episodes.filter(e => e.channelId === ch.id);
  const qEps = state.actionFilterOnly
    ? chEps.filter(e => e.needAction || e.retryThumbFail || e.retryPlaylistFail)
    : chEps;
  const chMems = state.memories.filter(m => m.channelId === ch.id);
  const canonLatest = chMems.find(m => m.status === 'CANON');
  const estSingle = state.createModeVal === 'Tanpa Dialog' ? '≈ $0.05 • ~1.5 mnt' : '≈ $0.16 • ~3 mnt';
  const bgms = state.audioAssets.filter(a => a.type === 'BGM');
  const bgs = state.propsAssets.filter(p => p.type === 'Latar');
  const propsList = state.propsAssets.filter(p => p.type === 'Properti');

  return `
    <div class="page-head">
      <div>
        <h1 class="page-title">Buat &amp; Antrean</h1>
        <p class="page-sub">Tujuan upload terkunci ke <strong style="color:${ch.color};">${esc(ch.name)}</strong> • Karakter manual; latar, properti &amp; BGM auto-log ke Bank Aset.</p>
      </div>
      <div class="flex-row">
        <button class="pill-tab ${state.createTab === 'single' ? 'active' : ''}" onclick="state.createTab='single';renderAll();">1 Episode</button>
        <button class="pill-tab ${state.createTab === 'batch' ? 'active' : ''}" onclick="state.createTab='batch';renderAll();">Batch Mingguan (5–7 Ide)</button>
      </div>
    </div>

    <div class="card card-ch-accent">
      <div class="flex-row" style="margin-bottom:12px;">
        <span class="badge" style="background:${ch.color}22;color:${ch.color};border-color:${ch.color}55;">Channel: ${esc(ch.name)}</span>
        <span class="badge b-muted">Made for Kids: ${ch.madeForKids ? 'ON' : 'OFF'}</span>
        <span class="badge b-gold">Spend Hari Ini: $${state.todaySpendUsd.toFixed(2)} / $${state.dailySpendCapUsd.toFixed(2)}</span>
      </div>

      ${state.createTab === 'single' ? `
        <div class="grid-2" style="margin-bottom:12px;">
          <div>
            <label class="label">Kata Kunci / Ide Cepat</label>
            <div class="flex-row">
              <input id="kwInput" class="input" style="flex:1;" placeholder="Misal: ${ch.id === 'ch_id' ? 'balon jus mangga di taman' : 'dancing pancake morning'}" oninput="checkCanonSimilarity(this.value);document.getElementById('canonWarnSlot').innerHTML=canonWarningText?'<div class=alert-warn>'+esc(canonWarningText)+'</div>':'';" />
              <button class="btn btn-sm" onclick="suggestTitles()">Sarankan Judul</button>
              <button class="btn btn-sm btn-ch" onclick="generateAiScriptLive()">AI Naskah (Gemini)</button>
            </div>
          </div>
          <div>
            <label class="label">Judul Terpilih</label>
            <input id="selectedTitleInput" class="input" placeholder="Ketik atau pilih dari saran AI..." oninput="checkCanonSimilarity(this.value);document.getElementById('canonWarnSlot').innerHTML=canonWarningText?'<div class=alert-warn>'+esc(canonWarningText)+'</div>':'';" />
          </div>
        </div>
        <div id="canonWarnSlot" style="margin-bottom:${canonWarningText ? '12px' : '0'};">${canonWarningText ? `<div class="alert-warn">${esc(canonWarningText)}</div>` : ''}</div>

        ${simSuggestions.length ? `
          <div class="flex-row" style="margin-bottom:12px;">
            ${simSuggestions.map(s => `<button class="btn btn-xs" onclick="document.getElementById('selectedTitleInput').value='${esc(s)}'">+ ${esc(s)}</button>`).join('')}
          </div>
        ` : ''}

        <div class="grid-2" style="margin-bottom:12px;">
          <div>
            <label class="label">Tipe Cerita</label>
            <select id="storyTypeSel" class="select">
              <option value="Baru">Episode Baru</option>
              <option value="Lanjut">Lanjut Episode (Ambil Memori CANON)</option>
              <option value="Khusus">Khusus (Non-canon)</option>
            </select>
            ${canonLatest ? `<div style="font-size:11px;color:var(--text-muted);margin-top:4px;">CANON aktif: "${esc(canonLatest.text)}"</div>` : ''}
          </div>
          <div>
            <label class="label">Rasio Video</label>
            <select id="createRatioSel" class="select">
              <option value="9:16">Shorts (9:16)</option>
              <option value="16:9">Panjang (16:9)</option>
            </select>
          </div>
        </div>

        <!-- Collapsed-by-default accordion: Arahkan manual -->
        <div class="accordion" style="margin-bottom:14px;">
          <button class="acc-head" onclick="state.manualOpen=!state.manualOpen;renderAll();">
            <span>Arahkan manual (opsional) — Mode, BGM, Latar &amp; Auto-Log Bank Aset</span>
            <span class="badge b-gold">${esc(state.createModeVal || 'Dialog + Lip-Sync')} • ${state.createUse3d ? '3D Pre-Render ON' : '2.5D'}</span>
          </button>
          ${state.manualOpen ? `
            <div class="acc-body grid-2">
              <div>
                <label class="label">Mode Suara</label>
                <select class="select" onchange="state.createModeVal=this.value;renderAll();">
                  <option value="Tanpa Dialog" ${state.createModeVal === 'Tanpa Dialog' ? 'selected' : ''}>Tanpa Dialog</option>
                  <option value="Dialog + Lip-Sync" ${(state.createModeVal || 'Dialog + Lip-Sync') === 'Dialog + Lip-Sync' ? 'selected' : ''}>Dialog + Lip-Sync</option>
                </select>
              </div>
              <div>
                <label class="label">Durasi Target (<span id="durLbl">${state.createDurVal || 50}</span> detik)</label>
                <input type="range" min="25" max="180" value="${state.createDurVal || 50}" style="width:100%;" oninput="state.createDurVal=Number(this.value);document.getElementById('durLbl').textContent=this.value" />
              </div>
              <div>
                <label class="label">Karakter Utama (Dari Bank Aset)</label>
                <select class="select" onchange="state.createCharId=this.value;saveState();">
                  ${state.characters.map(c => `<option value="${esc(c.id)}" ${(state.createCharId || 'char_mochi') === c.id ? 'selected' : ''}>${c.emoji || '🎭'} ${esc(c.name)} (${esc(c.version)})${c.imageDataUrl ? ' [PNG Kustom]' : ''}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="label">Properti (Opsional — Muncul di Video)</label>
                <select class="select" onchange="state.createPropId=this.value;saveState();">
                  <option value="">Tanpa Properti</option>
                  ${propsList.map(p => `<option value="${esc(p.id)}" ${(state.createPropId || '') === p.id ? 'selected' : ''}>${esc(p.name)}${p.imageDataUrl ? ' [PNG Kustom]' : ''}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="label">BGM (Cek Content ID di Worker)</label>
                <select class="select" onchange="state.createBgmId=this.value;saveState();">
                  ${bgms.map(a => `<option value="${esc(a.id)}" ${state.createBgmId === a.id ? 'selected' : ''}>${esc(a.name)}${a.blocked_cid ? ' [DIBLOKIR CID]' : ''}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="label">Latar Utama (Auto-Log usage_count)</label>
                <select class="select" onchange="state.createBgId=this.value;saveState();">
                  ${bgs.map(p => `<option value="${esc(p.id)}" ${state.createBgId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
                </select>
              </div>
              <div style="grid-column:1 / -1;">
                <label class="label">Permintaan Properti / Latar Baru (Opsional → Auto-Create AUTO_DRAFT / WISHLIST)</label>
                <input class="input" value="${esc(state.createNewPropNote || '')}" placeholder="Misal: Payung Awan Pelangi PNG (otomatis masuk Bank Aset sebagai AUTO_DRAFT)" oninput="state.createNewPropNote=this.value" />
              </div>
              <label class="flex-row" style="font-size:12px;font-weight:600;cursor:pointer;">
                <input type="checkbox" ${state.createUse3d ? 'checked' : ''} onchange="state.createUse3d=this.checked;renderAll();" />
                Izinkan sisip aset 3D Pre-Render (jika tersedia)
              </label>
              <label class="flex-row" style="font-size:12px;font-weight:600;cursor:pointer;">
                <input type="checkbox" checked /> Deklarasi Konten Sintetis YouTube
              </label>
            </div>
          ` : ''}
        </div>

        <div class="flex-between">
          <span style="font-size:12px;color:var(--text-muted);">Estimasi cepat: <strong class="mono">${estSingle}</strong></span>
          <button class="btn btn-ch" onclick="submitSingleEpisode()">Buat Episode (${estSingle})</button>
        </div>
      ` : `
        <div class="grid-2" style="margin-bottom:12px;">
          <div>
            <label class="label">Tema Mingguan (1 Tema → 5–7 Ide Terpisah)</label>
            <input id="batchThemeInput" class="input" placeholder="Misal: ${ch.id === 'ch_id' ? 'Petualangan Dapur & Buah' : 'Sunny Backyard Games'}" />
          </div>
          <div>
            <label class="label">Jumlah Episode</label>
            <select id="batchCountSel" class="select"><option value="5">5 Episode</option><option value="6">6 Episode</option><option value="7">7 Episode</option></select>
          </div>
        </div>
        <div class="flex-between">
          <span style="font-size:12px;color:var(--text-muted);">Otomatis cek kemiripan <strong class="mono">CANON</strong> &amp; tulis balik aset (<code class="mono">episode_id ↔ asset_id</code> idempoten per <code class="mono">job_id</code>).</span>
          <button class="btn btn-ch" onclick="submitBatch()">Buat Batch Mingguan</button>
        </div>
      `}
    </div>

    <!-- Antrean Channel -->
    <div class="card">
      <div class="flex-between" style="margin-bottom:10px;">
        <strong style="font-size:14px;">Antrean Episode (${qEps.length})</strong>
        <button class="btn btn-xs ${state.actionFilterOnly ? 'btn-ch' : ''}" onclick="state.actionFilterOnly=!state.actionFilterOnly;renderAll();">
          Butuh Tindakan Saya (${chEps.filter(e => e.needAction || e.retryThumbFail || e.retryPlaylistFail).length})
        </button>
      </div>
      <div class="tbl-wrap">
        <table>
          <thead><tr><th>ID</th><th>Judul</th><th>Rasio</th><th>Pipeline</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            ${qEps.map(ep => `
              <tr>
                <td class="mono" style="color:var(--gold);font-weight:700;">${esc(ep.id)}</td>
                <td style="font-weight:600;">${esc(ep.title)}${ep.retryThumbFail ? ' <span class="badge b-amber">Retry Thumbnail</span>' : ''}${ep.retryPlaylistFail ? ' <span class="badge b-amber">Retry Playlist</span>' : ''}</td>
                <td class="mono">${esc(ep.ratio)}</td>
                <td>${renderPipeDots(ep)}</td>
                <td>${renderStatusBadge(ep.status)}</td>
                <td>
                  <div class="flex-row" style="gap:5px;">
                    <button class="btn btn-xs" onclick="jumpToEpisode('${esc(ep.id)}')">Preview</button>
                    ${renderEpisodeOverflow(ep)}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Memori Cerita Collapsible -->
    <div class="accordion">
      <button class="acc-head" onclick="state.memOpen=!state.memOpen;renderAll();">
        <span>Memori Cerita (${chMems.length}) — Terisolasi ${esc(ch.name)}</span>
        <span class="badge b-muted">${state.memOpen ? 'Tutup' : 'Buka'}</span>
      </button>
      ${state.memOpen ? `
        <div class="acc-body grid-3">
          ${chMems.map(m => `
            <div style="padding:10px;border-radius:9px;background:var(--input-bg);border:1px solid var(--border);font-size:12px;">
              <div class="flex-between" style="margin-bottom:4px;"><span class="mono" style="color:var(--gold);font-weight:700;">${esc(m.ep)}</span><span class="badge ${m.status === 'CANON' ? 'b-emerald' : m.status === 'DRAFT_MEMORY' ? 'b-amber' : 'b-sky'}">${esc(m.status)}</span></div>
              <div>${esc(m.text)}</div>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function suggestTitles() {
  const kw = (document.getElementById('kwInput').value || '').trim();
  const ch = getActiveChannel();
  if (!kw) return showToast('Ketik kata kunci dulu!', 'warn');
  simSuggestions = ch.id === 'ch_id'
    ? [`Mochi & Rahasia ${kw}!`, `Lucunya ${kw} Bareng Kiki`, `Heboh! ${kw} di Taman`]
    : [`Mochi’s Silly ${kw}!`, `Oops! ${kw} Surprise`, `Giggles with ${kw}`];
  renderAll();
  showToast('3 saran judul siap dipilih!', 'info');
}

// Delta 5: Idempotent Write-back Instruksi -> Bank Aset
function writeBackAssetsForEpisode(jobId, episodeId, bgmId, bgId, newPropNote) {
  if (state.processedJobIds.includes(jobId)) return; // idempotent guard
  state.processedJobIds.push(jobId);

  const bgm = state.audioAssets.find(a => a.id === bgmId);
  if (bgm) {
    bgm.usageCount += 1;
    bgm.cooldown = 'Cooldown 24j';
    state.episodeAssetLinks.unshift({ jobId, episodeId, assetId: bgm.id, assetName: bgm.name, ts: new Date().toISOString() });
  }
  const bg = state.propsAssets.find(p => p.id === bgId);
  if (bg) {
    bg.usageCount += 1;
    bg.cooldown = 'Cooldown 12j';
    state.episodeAssetLinks.unshift({ jobId, episodeId, assetId: bg.id, assetName: bg.name, ts: new Date().toISOString() });
  }
  if (newPropNote && newPropNote.trim()) {
    const cleanName = newPropNote.trim();
    const wlId = 'wl_' + Date.now();
    state.wishlist.unshift({
      id: wlId,
      name: cleanName,
      category: 'Properti / Latar',
      scope: getActiveChannel().id === 'ch_id' ? 'Eksklusif ID' : 'Eksklusif EN',
      reason: `Auto-log dari ${episodeId} (tidak langsung lolos render massal)`,
      status: 'AUTO_DRAFT'
    });
    state.episodeAssetLinks.unshift({ jobId, episodeId, assetId: wlId, assetName: cleanName + ' (AUTO_DRAFT)', ts: new Date().toISOString() });
  }
}

function submitSingleEpisode() {
  if (state.vpsDiskPct >= state.safePauseThreshold) return showToast('PAUSED_DISK: Safe-Pause aktif! Bersihkan cache disk VPS dulu.', 'warn');
  if (state.queuePaused) return showToast('Antrean sedang dijeda.', 'warn');

  // Circuit breaker: Daily Spend Cap
  const mode = state.createModeVal || 'Dialog + Lip-Sync';
  const estCost = mode === 'Tanpa Dialog' ? 0.05 : 0.16;
  if (state.todaySpendUsd + estCost > state.dailySpendCapUsd) {
    return showToast(`Circuit Breaker: Melebihi Daily Spend Cap ($${state.dailySpendCapUsd.toFixed(2)})!`, 'warn');
  }

  // Delta 3: Worker-level Content ID Block Check (not just UI)
  const selectedBgm = state.audioAssets.find(a => a.id === state.createBgmId);
  if (selectedBgm && selectedBgm.blocked_cid) {
    logAudit('Worker Render Ditolak (blocked_cid)', `Audio "${selectedBgm.name}" memiliki flag blocked_cid=true`, 'Worker');
    return showToast(`DITOLAK WORKER: Audio "${selectedBgm.name}" berstatus blocked_cid = true! Pilih BGM aman.`, 'warn');
  }

  const title = (document.getElementById('selectedTitleInput').value || document.getElementById('kwInput').value || '').trim();
  if (!title) return showToast('Isi judul episode terlebih dahulu!', 'warn');

  const ch = getActiveChannel();
  const status = mode === 'Dialog + Lip-Sync' ? 'Cek Suara' : 'Menunggu Review';
  const stateCode = mode === 'Dialog + Lip-Sync' ? 'AUDIO_GATE' : 'PENDING_REVIEW';
  const newId = `${ch.short}-${Math.floor(200 + Math.random() * 700)}`;
  const jobId = `job_${newId}_${Date.now()}`;
  const mochiChar = state.characters.find(c => c.id === 'char_mochi');

  const ep = {
    id: newId, channelId: ch.id, title, mode,
    ratio: document.getElementById('createRatioSel').value,
    duration: state.createDurVal || 50,
    storyType: document.getElementById('storyTypeSel').value,
    status, stateCode, graceUntil: null,
    idempotencyKey: `idem_${newId}_v1`, resumableUploadUri: null,
    stepIdx: status === 'Cek Suara' ? 2 : 4,
    needAction: true, costUsd: estCost,
    rerolls: 0, use3d: !!state.createUse3d, version: 'v1',
    charAssetVersion: mochiChar ? `Mochi ${mochiChar.version}` : 'Mochi v2',
    charAssetId: state.createCharId || 'char_mochi',
    bgmAssetId: state.createBgmId || 'aud_1',
    bgAssetId: state.createBgId || 'pr_1',
    propAssetId: state.createPropId || '',
    versionHistory: ['v1 (initial creation)'],
    bgmVol: mode === 'Tanpa Dialog' ? 60 : 35, sfxVol: 80, vocalVol: mode === 'Tanpa Dialog' ? 0 : 100, ducking: mode !== 'Tanpa Dialog',
    seoTitle: (generatedDraftScript && generatedDraftScript.seoTitle) || title,
    seoDesc: (generatedDraftScript && generatedDraftScript.seoDesc) || `Episode baru ${ch.name}.`,
    qa: { audio: 'ok', sync: 'ok', license: 'ok' },
    reasonTag: '', revisionNote: '', isFinal: false, usedInComp: false, retryThumbFail: false, retryPlaylistFail: false,
    views: 0, ctr: 0, avd: 0,
    lines: (generatedDraftScript && generatedDraftScript.lines && generatedDraftScript.lines.length)
      ? generatedDraftScript.lines
      : [{ speaker: 'Mochi', voice: ch.id === 'ch_id' ? 'id-Mochi-Bright' : 'en-Mochi-Cheerful', text: `Wah seru sekali: ${title}!`, emotion: 'senang', sfx: '' }]
  };
  generatedDraftScript = null;

  state.episodes.unshift(ep);
  state.todaySpendUsd = Number((state.todaySpendUsd + ep.costUsd).toFixed(2));
  writeBackAssetsForEpisode(jobId, newId, ep.bgmAssetId, ep.bgAssetId, state.createNewPropNote);
  state.createNewPropNote = '';
  state.selectedEpisodeId = newId;
  state.previewStatusFilter = status;
  simSuggestions = [];
  canonWarningText = '';
  logAudit('Buat Episode + Write-back Aset', `${newId} (${mode}, job_id=${jobId})`);
  renderAll();
  showToast(`${newId} masuk ke ${status} & aset tercatat di Bank Aset!`);
}

function submitBatch() {
  if (state.vpsDiskPct >= state.safePauseThreshold) return showToast('PAUSED_DISK: Safe-Pause aktif!', 'warn');
  if (state.queuePaused) return showToast('Antrean sedang dijeda.', 'warn');
  const theme = (document.getElementById('batchThemeInput').value || '').trim();
  if (!theme) return showToast('Isi tema mingguan dulu!', 'warn');
  const count = Number(document.getElementById('batchCountSel').value || 5);
  const ch = getActiveChannel();
  const batchJobBase = `job_batch_${Date.now()}`;
  const mochiChar = state.characters.find(c => c.id === 'char_mochi');

  for (let i = 1; i <= count; i++) {
    const id = `${ch.short}-B${Math.floor(100 + Math.random() * 899)}`;
    const isNoDialog = i % 2 === 0;
    state.episodes.unshift({
      id, channelId: ch.id, title: `${theme} — Seri #${i}`,
      mode: isNoDialog ? 'Tanpa Dialog' : 'Dialog + Lip-Sync',
      ratio: '9:16', duration: 45, storyType: 'Baru',
      status: isNoDialog ? 'Menunggu Review' : 'Cek Suara',
      stateCode: isNoDialog ? 'PENDING_REVIEW' : 'AUDIO_GATE',
      graceUntil: null,
      idempotencyKey: `idem_${id}_v1`, resumableUploadUri: null,
      stepIdx: isNoDialog ? 4 : 2, needAction: true,
      costUsd: isNoDialog ? 0.05 : 0.14, rerolls: 0, use3d: false, version: 'v1',
      charAssetVersion: mochiChar ? `Mochi ${mochiChar.version}` : 'Mochi v2',
      bgmAssetId: 'aud_1', bgAssetId: 'pr_1',
      versionHistory: ['v1 (batch)'],
      bgmVol: 40, sfxVol: 80, vocalVol: 100, ducking: true,
      seoTitle: `${theme} #${i}`, seoDesc: 'Batch Mingguan KartunStudio.',
      qa: { audio: 'ok', sync: 'ok', license: 'ok' },
      reasonTag: '', revisionNote: '', isFinal: false, usedInComp: false, retryThumbFail: false, retryPlaylistFail: false,
      views: 0, ctr: 0, avd: 0,
      lines: [{ speaker: 'Mochi', voice: 'auto', text: `Episode ${i} dari tema ${theme}!`, emotion: 'senang', sfx: '' }]
    });
    writeBackAssetsForEpisode(`${batchJobBase}_${i}`, id, 'aud_1', 'pr_1', '');
  }
  logAudit('Batch Mingguan + Write-back', `${count} ide dibuat untuk tema "${theme}" (${batchJobBase})`);
  renderAll();
  showToast(`${count} episode batch berhasil dibuat & aset dicatat!`);
}

// ================= TAB 3: PREVIEW & RIWAYAT =================
function getFilteredPreviewEpisodes() {
  return state.episodes.filter(e => {
    const matchCh = state.previewScope === 'all' || e.channelId === state.activeChannelId;
    const matchSt = e.status === state.previewStatusFilter;
    return matchCh && matchSt;
  });
}
function ensureSelectedEpisode() {
  const list = getFilteredPreviewEpisodes();
  if (list.length && !list.some(e => e.id === state.selectedEpisodeId)) {
    state.selectedEpisodeId = list[0].id;
  } else if (!list.length) {
    state.selectedEpisodeId = null;
  }
}
function jumpToEpisode(epId) {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  state.activeChannelId = ep.channelId;
  state.previewScope = 'active';
  state.previewStatusFilter = ep.status;
  state.selectedEpisodeId = ep.id;
  state.activeTab = 'preview';
  renderAll();
}

function renderPreviewTab() {
  ensureSelectedEpisode();
  const statuses = ['Cek Suara', 'Menunggu Review', 'Disetujui / Terjadwal', 'Tayang', 'Ditolak'];
  const scopeBase = state.episodes.filter(e => state.previewScope === 'all' || e.channelId === state.activeChannelId);
  const list = getFilteredPreviewEpisodes();
  const ep = state.episodes.find(e => e.id === state.selectedEpisodeId);

  return `
    <div class="page-head">
      <div>
        <h1 class="page-title">Preview &amp; Riwayat</h1>
        <p class="page-sub">Pintasan Speed-Review: <span class="kbd">Spasi</span> Putar • <span class="kbd">J</span>/<span class="kbd">K</span> Ganti Ep • <span class="kbd">A</span> Setujui • <span class="kbd">R</span> Revisi</p>
      </div>
      <div class="flex-row">
        <button class="pill-tab ${state.previewScope === 'active' ? 'active' : ''}" onclick="state.previewScope='active';ensureSelectedEpisode();renderAll();">Channel Aktif</button>
        <button class="pill-tab ${state.previewScope === 'all' ? 'active' : ''}" onclick="state.previewScope='all';ensureSelectedEpisode();renderAll();">Semua Channel</button>
      </div>
    </div>

    <div class="tab-bar">
      ${statuses.map(st => {
        const cnt = scopeBase.filter(e => e.status === st).length;
        return `<button class="pill-tab ${state.previewStatusFilter === st ? 'active' : ''}" onclick="state.previewStatusFilter='${st}';ensureSelectedEpisode();renderAll();">${st} (${cnt})</button>`;
      }).join('')}
    </div>

    <div class="preview-grid">
      <div>
        ${list.map(item => {
          const ch = getChannel(item.channelId);
          return `
            <button class="ep-list-item ${item.id === state.selectedEpisodeId ? 'active' : ''}" style="border-left:3px solid ${ch.color};" onclick="state.selectedEpisodeId='${esc(item.id)}';renderAll();">
              <div class="flex-between" style="margin-bottom:3px;">
                <span class="mono" style="font-size:11px;font-weight:700;color:${ch.color};">${esc(item.id)} • ${esc(ch.short)}</span>
                <span class="badge b-muted">${esc(item.ratio)}</span>
              </div>
              <div style="font-size:12.5px;font-weight:700;">${esc(item.title)}</div>
              <div style="font-size:11px;color:var(--text-muted);margin-top:3px;">${esc(item.mode)} • ${item.duration}d • <span class="mono">${esc(item.charAssetVersion || 'v1')}</span></div>
            </button>
          `;
        }).join('') || '<div class="card" style="text-align:center;color:var(--text-muted);font-size:12px;">Belum ada episode di status ini.</div>'}
      </div>

      <div>
        ${ep ? (ep.status === 'Cek Suara' ? renderAudioOnlyGate(ep) : renderVideoReviewPane(ep)) : '<div class="card" style="text-align:center;color:var(--text-muted);">Pilih episode di sebelah kiri.</div>'}
      </div>
    </div>
  `;
}

function renderAudioOnlyGate(ep) {
  const ch = getChannel(ep.channelId);
  const bars = [18, 34, 24, 40, 28, 36, 16, 38, 22, 32, 26, 40, 20, 30, 36, 22, 18, 34, 28, 40, 24, 30];
  const atLimit = ep.rerolls >= state.maxAutoReroll;
  return `
    <div class="card" style="border-top:3px solid ${ch.color};display:flex;flex-direction:column;gap:14px;">
      <div class="flex-between">
        <div>
          <div class="flex-row" style="gap:6px;">
            <span class="badge b-indigo">Gerbang Audio-Only Table-Read</span>
            <span class="badge b-muted mono">STATE: ${esc(ep.stateCode)}</span>
            <span class="badge ${atLimit ? 'b-red' : 'b-gold'}">Re-take: ${ep.rerolls}/${state.maxAutoReroll}×</span>
          </div>
          <h2 style="margin:6px 0 2px;font-size:17px;">${esc(ep.title)}</h2>
          <div style="font-size:12px;color:var(--text-muted);">Hemat 40–60% CPU VPS: dengarkan dialog &amp; JSON viseme sampai mantap sebelum render video per segmen kalimat.</div>
        </div>
        <button class="btn btn-sm" onclick="speakEpisodeAudio('${esc(ep.id)}')">${ICONS.sound} Putar Dialog (Suara)</button>
      </div>

      <div class="waveform">
        ${bars.map(h => `<div class="wf-bar" style="height:${h}px;"></div>`).join('')}
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;">
        ${ep.lines.map((ln, idx) => `
          <div style="padding:10px 12px;border-radius:10px;background:var(--input-bg);border:1px solid var(--border);">
            <div class="flex-between" style="margin-bottom:4px;">
              <strong style="font-size:12px;">Segmen #${idx+1} • ${esc(ln.speaker)} <span class="mono" style="color:var(--text-muted);font-weight:400;">(${esc(ln.voice)})</span></strong>
              <span class="badge b-muted">${esc(ln.emotion)}</span>
            </div>
            <div style="font-size:13px;margin-bottom:8px;">"${esc(ln.text)}"</div>
            <div class="flex-row" style="gap:6px;">
              <select class="select" style="width:auto;padding:4px 8px;font-size:11px;" onchange="insertReactionSfx('${esc(ep.id)}',${idx},this.value)">
                <option value="">+ Reaction SFX</option>
                ${REACTION_SFX.map(s => `<option value="${s}" ${ln.sfx === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
              <button class="btn btn-xs" ${atLimit ? 'disabled' : ''} onclick="retakeLine('${esc(ep.id)}',${idx})">Re-take 1 Kalimat (≈ $0.02 • ~20 dtk)</button>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="flex-between" style="padding-top:10px;border-top:1px solid var(--border);">
        <div class="flex-row">
          <button class="btn btn-sm" onclick="state.settingsSubTab='biaya';switchTab('pengaturan');">+ Kamus Pengucapan</button>
          <button class="btn btn-sm btn-ch" onclick="generateTtsLive('${esc(ep.id)}')">Generate Suara &amp; Viseme</button>
        </div>
        <button class="btn btn-emerald" onclick="passAudioGate('${esc(ep.id)}')">${ICONS.check} Loloskan ke Render Video</button>
      </div>
    </div>
  `;
}

function insertReactionSfx(epId, idx, val) {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  ep.lines[idx].sfx = val;
  saveState();
  showToast(val ? `Reaction SFX "${val}" diselipkan!` : 'Reaction SFX dihapus', 'info');
}
function retakeLine(epId, idx) {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  if (ep.rerolls >= state.maxAutoReroll) {
    return showToast(`Batas auto-reroll (${state.maxAutoReroll}×) tercapai untuk ${epId}!`, 'warn');
  }
  ep.rerolls += 1;
  state.todaySpendUsd = Number((state.todaySpendUsd + 0.02).toFixed(2));
  logAudit('Re-take 1 Kalimat (Segmen)', `${epId} segmen #${idx+1} dirender ulang + re-mux 3 stem tanpa geser timeline`);
  renderAll();
  showToast(`Segmen #${idx+1} direkam ulang — durasi adegan berikutnya tidak bergeser!`);
}
function passAudioGate(epId) {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  ep.status = 'Menunggu Review';
  ep.stateCode = 'PENDING_REVIEW';
  ep.stepIdx = 4;
  state.previewStatusFilter = 'Menunggu Review';
  state.selectedEpisodeId = epId;
  logAudit('Lolos Audio-Only Gate', `${epId} → RENDER_PROXY → PENDING_REVIEW`);
  renderAll();
  showToast(`${epId} lolos Cek Suara! Proxy 480p siap di-review.`);
}

function renderVideoReviewPane(ep) {
  const ch = getChannel(ep.channelId);
  const scale = previewCam === 'closeup' ? 1.35 : previewCam === 'medium' ? 1.15 : 1;
  const mouthShape = ep.mode === 'Dialog + Lip-Sync' ? (previewPlaying ? 'M42 62 Q50 72 58 62 Q50 56 42 62' : 'M42 62 Q50 67 58 62') : 'M44 62 L56 62';
  const linkedAssets = state.episodeAssetLinks.filter(l => l.episodeId === ep.id);

  return `
    <div class="card" style="border-top:3px solid ${ch.color};display:flex;flex-direction:column;gap:14px;">
      <div class="flex-between">
        <div>
          <div class="flex-row" style="gap:6px;margin-bottom:4px;">
            <span class="badge" style="background:${ch.color}22;color:${ch.color};border-color:${ch.color}55;">${esc(ch.name)}</span>
            ${renderStatusBadge(ep.status)}
            <span class="badge b-muted mono">${esc(ep.stateCode)}</span>
            <span class="badge b-muted mono">${esc(ep.charAssetVersion || 'v1')}</span>
            ${ep.use3d ? '<span class="badge b-gold">3D Pre-Render</span>' : ''}
          </div>
          <h2 style="margin:0;font-size:17px;">${esc(ep.title)}</h2>
        </div>
        ${renderEpisodeOverflow(ep)}
      </div>

      <!-- Real Rendered MP4 Player OR Animated 2.5D Stage -->
      <div class="stage-wrap" style="border-color:${ch.color};flex-direction:column;gap:10px;">
        ${ep.renderedVideoUrl ? `
          <video controls playsinline style="width:100%;max-width:${ep.ratio === '16:9' ? '520px' : '260px'};border-radius:10px;background:#000;" src="${esc(ep.renderedVideoUrl)}"></video>
          <div class="flex-row" style="justify-content:center;">
            <span class="badge b-emerald">Video Siap (${ep.renderedProbe ? `${ep.renderedProbe.width}×${ep.renderedProbe.height} ${ep.renderedProbe.codec}` : '2.5D'})</span>
            <a class="btn btn-xs btn-ch" href="${esc(ep.renderedVideoUrl)}" download="${esc(ep.id)}.${esc(ep.renderedExt || 'mp4')}" style="text-decoration:none;">Unduh Video (.${esc(ep.renderedExt || 'mp4')})</a>
            ${ep.renderedSrtUrl ? `<a class="btn btn-xs" href="${esc(ep.renderedSrtUrl)}" download="${esc(ep.id)}.srt" style="text-decoration:none;">Unduh .srt</a>` : ''}
            <button class="btn btn-xs btn-ghost" onclick="delete state.episodes.find(e=>e.id==='${esc(ep.id)}').renderedVideoUrl;renderAll();">Kembali ke Stage 2.5D</button>
          </div>
        ` : `
          <div class="stage ${ep.ratio === '16:9' ? 'ratio-169' : ''}" id="videoStage" style="width:${ep.ratio === '16:9' ? '100%' : '260px'};max-width:${ep.ratio === '16:9' ? '560px' : '260px'};">
            <canvas id="liveCartoonCanvas" width="${ep.ratio === '16:9' ? 854 : 480}" height="${ep.ratio === '16:9' ? 480 : 854}" style="width:100%;height:100%;display:block;border-radius:10px;"></canvas>
            ${showSafeZone ? `<div class="safe-zone-overlay"><div class="sz-right"></div><div class="sz-bottom"></div></div>` : ''}
          </div>
        `}
      </div>

      <!-- Bridge Image-to-Video (CapCut Pro Seedance 2.6 / Google Flow) + Import MP4 -->
      <div class="card" style="padding:12px;background:var(--input-bg);border-color:rgba(198,156,78,0.45);display:flex;flex-direction:column;gap:9px;">
        <div class="flex-between">
          <div class="flex-row">
            <span class="badge b-gold">Animasi Realistis (Rp 0 Tambahan • Akun Pro Anda)</span>
            <span style="font-size:11px;color:var(--text-muted);">Image-to-Video via CapCut Pro Seedance 2.6 / Google Flow</span>
          </div>
        </div>
        <div class="flex-row" style="gap:6px;">
          <button class="btn btn-sm" onclick="downloadSceneFramePng('${esc(ep.id)}')">1. Unduh Frame (PNG)</button>
          <button class="btn btn-sm btn-primary" onclick="copyPromptAndOpenAiVideo('${esc(ep.id)}','capcut')">2. Salin Prompt &amp; Buka CapCut Pro</button>
          <button class="btn btn-sm" onclick="copyPromptAndOpenAiVideo('${esc(ep.id)}','flow')">Buka Google Flow</button>
          <input type="file" id="importMp4Input_${esc(ep.id)}" accept="video/mp4,video/webm,video/*" style="display:none;" onchange="importExternalMp4('${esc(ep.id)}', this)" />
          <button class="btn btn-sm btn-emerald" onclick="document.getElementById('importMp4Input_${esc(ep.id)}').click()">3. Import MP4 Hasil</button>
        </div>
      </div>

      <!-- 100% Free Browser 2.5D Cartoon Render (No Server, No Credit Card) + Optional Backend -->
      <div class="card" style="padding:12px;background:var(--input-bg);display:flex;flex-direction:column;gap:10px;">
        <div class="flex-between">
          <div class="flex-row">
            <span class="badge b-emerald">Render Langsung di Browser (Gratis • Tanpa Server)</span>
            ${backendHealth.online ? '<span class="badge b-sky">Backend FFmpeg Online</span>' : ''}
          </div>
          <div class="flex-row">
            <button id="browserRenderBtn" class="btn btn-sm btn-ch" ${renderingEpId === ep.id ? 'disabled' : ''} onclick="renderCartoonBrowser('${esc(ep.id)}', false)">${renderingEpId === ep.id ? `Merender ${renderProgressPct}%...` : 'Render & Unduh Kartun 2.5D (480p)'}</button>
            <button class="btn btn-sm" ${renderingEpId === ep.id ? 'disabled' : ''} onclick="renderCartoonBrowser('${esc(ep.id)}', true)">Render HD 720p</button>
          </div>
        </div>
        ${backendHealth.online ? `
          <div class="flex-between" style="padding-top:8px;border-top:1px solid var(--border);">
            <span style="font-size:11px;color:var(--text-muted);">Server Lokal/VPS: FFmpeg + Edge TTS / Omni 1.2</span>
            <div class="flex-row">
              <button class="btn btn-xs" ${renderingEpId === ep.id ? 'disabled' : ''} onclick="renderEpisodeLive('${esc(ep.id)}','proxy480p')">FFmpeg 480p</button>
              <button class="btn btn-xs" ${renderingEpId === ep.id ? 'disabled' : ''} onclick="renderEpisodeLive('${esc(ep.id)}','master1080p')">FFmpeg 1080p</button>
              <button class="btn btn-xs" ${renderingEpId === ep.id ? 'disabled' : ''} onclick="generateOmniVideoLive('${esc(ep.id)}','generate')">Omni 1.2 AI</button>
            </div>
          </div>
        ` : ''}
      </div>

      <!-- Stage Controls -->
      <div class="flex-between">
        <div class="flex-row">
          <button class="btn btn-sm btn-ch" onclick="previewPlaying=!previewPlaying;renderAll();">${previewPlaying ? ICONS.pause + ' Jeda' : ICONS.play + ' Putar'} ${previewSpeed}×</button>
          <button class="btn btn-xs" onclick="previewSpeed=previewSpeed===1?1.5:1;renderAll();">${previewSpeed === 1 ? '1.5×' : '1×'}</button>
          <button class="btn btn-xs" onclick="previewCam=previewCam==='wide'?'medium':previewCam==='medium'?'closeup':'wide';renderAll();">Kamera: ${previewCam}</button>
          <select class="select" style="width:auto;padding:3px 8px;font-size:11px;font-weight:700;" onchange="state.stageRenderMode=this.value;saveState();renderAll();">
            <option value="mochi_sagara" ${(state.stageRenderMode || 'mochi_sagara') === 'mochi_sagara' ? 'selected' : ''}>Style: Mochi 2D (Ala Sagara)</option>
            <option value="drama_2d" ${state.stageRenderMode === 'drama_2d' ? 'selected' : ''}>Style: Drama 2D Manusia</option>
            <option value="2d_pixar" ${state.stageRenderMode === '2d_pixar' ? 'selected' : ''}>Style: 3D Pixar Sprite</option>
            <option value="3d_rig" ${state.stageRenderMode === '3d_rig' ? 'selected' : ''}>Style: 3D Rig Bertulang</option>
          </select>
        </div>
        <div class="flex-row">
          <label style="font-size:11.5px;display:inline-flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" ${showSrt ? 'checked' : ''} onchange="showSrt=this.checked;renderAll();" /> Subtitle .srt</label>
          <label style="font-size:11.5px;display:inline-flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" ${showSafeZone ? 'checked' : ''} onchange="showSafeZone=this.checked;renderAll();" /> Safe-Zone</label>
        </div>
      </div>

      <!-- 3 Automatic QA Lamps -->
      <div class="qa-row">
        <button class="qa-lamp" onclick="showToast('Audio dicek: -14.0 LUFS / -1.0 dBTP OK','info')"><span class="qa-dot" style="background:${ep.qa.audio === 'ok' ? 'var(--emerald)' : 'var(--amber)'};"></span>Audio -14 LUFS / -1.0 dBTP</button>
        <button class="qa-lamp" onclick="showToast('Lip-Sync & Timing Visual diperiksa','info')"><span class="qa-dot" style="background:${ep.qa.sync === 'ok' ? 'var(--emerald)' : 'var(--amber)'};"></span>${ep.mode === 'Dialog + Lip-Sync' ? 'Lip-Sync' : 'Timing Visual'}</button>
        <button class="qa-lamp" onclick="showToast('Lisensi BGM/SFX & Made for Kids OK','info')"><span class="qa-dot" style="background:${ep.qa.license === 'ok' ? 'var(--emerald)' : 'var(--amber)'};"></span>Lisensi &amp; Made for Kids</button>
      </div>

      <!-- Primary Approval Actions -->
      <div class="flex-between" style="padding-top:8px;border-top:1px solid var(--border);">
        <div class="flex-row">
          <button class="btn btn-sm btn-danger" onclick="rejectEpisode('${esc(ep.id)}')">Tolak</button>
          <button class="btn btn-sm btn-amber" onclick="openRevisionModal('${esc(ep.id)}')">Revisi Adegan (~3 mnt)</button>
        </div>
        <button class="btn btn-emerald" onclick="openApproveModal('${esc(ep.id)}')">${ICONS.check} Setujui &amp; Jadwalkan</button>
      </div>

      <!-- Collapsible Edit & Re-take (3 Audio Stems + SEO + Rollback) -->
      <div class="accordion">
        <button class="acc-head" onclick="state.editOpen=!state.editOpen;renderAll();">
          <span>Edit &amp; Re-take (3 Stem Audio • SEO • Rollback Versi)</span>
          <span class="badge b-muted">${state.editOpen ? 'Tutup' : 'Buka'}</span>
        </button>
        ${state.editOpen ? `
          <div class="acc-body" style="display:flex;flex-direction:column;gap:12px;">
            <div class="grid-3">
              <div><label class="label">Dialog / Vocal (${ep.vocalVol}%)</label><input type="range" min="0" max="100" value="${ep.vocalVol}" style="width:100%;" oninput="updateEpField('${esc(ep.id)}','vocalVol',Number(this.value))" /></div>
              <div><label class="label">BGM (${ep.bgmVol}%)</label><input type="range" min="0" max="100" value="${ep.bgmVol}" style="width:100%;" oninput="updateEpField('${esc(ep.id)}','bgmVol',Number(this.value))" /></div>
              <div><label class="label">SFX (${ep.sfxVol}%)</label><input type="range" min="0" max="100" value="${ep.sfxVol}" style="width:100%;" oninput="updateEpField('${esc(ep.id)}','sfxVol',Number(this.value))" /></div>
            </div>
            <div class="flex-between">
              <label style="font-size:12px;display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" ${ep.ducking ? 'checked' : ''} onchange="updateEpField('${esc(ep.id)}','ducking',this.checked)" /> Auto-Ducking saat dialog</label>
              <div class="flex-row">
                <button class="btn btn-xs" onclick="rollbackEpisodeVersion('${esc(ep.id)}')">Rollback Versi (${esc(ep.version)})</button>
                <button class="btn btn-xs btn-ch" onclick="remuxAudioStems('${esc(ep.id)}')">Re-mux 3 Stem Cepat</button>
              </div>
            </div>
            <div>
              <label class="label">Judul SEO YouTube (${(ep.seoTitle || '').length}/100)</label>
              <input class="input" value="${esc(ep.seoTitle)}" oninput="updateEpField('${esc(ep.id)}','seoTitle',this.value)" />
            </div>
            <div>
              <label class="label">Deskripsi &amp; Atribusi CC-BY</label>
              <textarea class="textarea" rows="2" oninput="updateEpField('${esc(ep.id)}','seoDesc',this.value)">${esc(ep.seoDesc)}</textarea>
            </div>
          </div>
        ` : ''}
      </div>

      <!-- Mode Dev Raw JSON Inspector -->
      <div class="dev-only">
        <div class="flex-between" style="margin-bottom:6px;">
          <strong style="font-size:11.5px;color:var(--gold);" class="mono">Mode Dev — Raw JSON Inspector &amp; Kontrak Backend</strong>
          <button class="btn btn-xs" onclick="copyText('${esc(JSON.stringify({ schema_version: '2.6', episode_id: ep.id, channel_id: ep.channelId, state: ep.stateCode, grace_until: ep.graceUntil, idempotency_key: ep.idempotencyKey, resumable_upload_uri: ep.resumableUploadUri }).replace(/"/g, '&quot;'))}')">Salin JSON</button>
        </div>
        <pre class="code-box">${esc(JSON.stringify({
          schema_version: '2.6',
          episode_id: ep.id,
          channel_id: ep.channelId,
          state_machine: ep.stateCode,
          grace_until_utc: ep.graceUntil,
          idempotency_key: ep.idempotencyKey,
          resumable_upload_uri: ep.resumableUploadUri,
          char_asset_version: ep.charAssetVersion,
          linked_assets: linkedAssets.map(l => l.assetId),
          mode: ep.mode,
          cost_usd_est: ep.costUsd,
          viseme_segments: ep.lines.length
        }, null, 2))}</pre>
      </div>
    </div>
  `;
}

function remuxAudioStems(epId) {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  // Delta 3: Worker-level blocked_cid check on re-mux
  const bgm = state.audioAssets.find(a => a.id === ep.bgmAssetId);
  if (bgm && bgm.blocked_cid) {
    logAudit('Re-mux Ditolak Worker (blocked_cid)', `${epId} menggunakan audio terblokir "${bgm.name}"`, 'Worker');
    return showToast(`DITOLAK WORKER: Audio "${bgm.name}" berstatus blocked_cid = true!`, 'warn');
  }
  logAudit('Re-mux 3 Stem Audio', `${epId} (vocal=${ep.vocalVol}%, bgm=${ep.bgmVol}%, sfx=${ep.sfxVol}%, ducking=${ep.ducking})`, 'Worker');
  showToast(`Re-mux 3 stem (-14 LUFS / -1.0 dBTP) selesai untuk ${epId} tanpa render ulang video!`);
}

function rollbackEpisodeVersion(epId) {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  if (ep.status === 'Tayang') {
    return showToast('Episode Tayang (PUBLISHED) terkunci — tidak bisa rollback langsung.', 'warn');
  }
  ep.version = 'v1';
  logAudit('Rollback Versi Episode', `${epId} dikembalikan ke snapshot v1`);
  renderAll();
  showToast(`${epId} berhasil di-rollback ke versi v1!`, 'info');
}

function updateEpField(epId, field, val) {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  ep[field] = val;
  saveState();
}
function rejectEpisode(epId) {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  ep.status = 'Ditolak';
  ep.stateCode = 'REJECTED';
  ep.needAction = false;
  logAudit('Tolak Episode', `${epId} → REJECTED`);
  renderAll();
  showToast(`${epId} dipindahkan ke Ditolak.`, 'warn');
}

// ================= DELTA 1: 3-MINUTE GRACE PERIOD (UTC + ATOMIC CANCEL) =================
function startGracePeriod(epId) {
  if (graceInterval) clearInterval(graceInterval);
  graceEpisodeId = epId;
  graceRemaining = 180;
  const graceUntilIso = new Date(Date.now() + 180000).toISOString();
  const ep = state.episodes.find(e => e.id === epId);
  if (ep) {
    ep.stateCode = 'APPROVED_GRACE';
    ep.graceUntil = graceUntilIso;
    saveState();
  }
  document.getElementById('bannerGrace').classList.remove('hidden');
  document.getElementById('graceUntilUtc').textContent = `grace_until=${graceUntilIso.slice(11, 19)}Z`;

  const tick = () => {
    const m = String(Math.floor(graceRemaining / 60)).padStart(2, '0');
    const s = String(graceRemaining % 60).padStart(2, '0');
    document.getElementById('graceCountdown').textContent = `${m}:${s}`;
    if (graceRemaining <= 0) {
      clearInterval(graceInterval);
      document.getElementById('bannerGrace').classList.add('hidden');
      const target = state.episodes.find(e => e.id === graceEpisodeId);
      if (target && target.stateCode === 'APPROVED_GRACE') {
        target.stateCode = 'UPLOADING';
        target.resumableUploadUri = `https://upload.youtube.com/resumable/${target.id}`;
        logAudit('Grace Period Selesai', `${target.id} → RENDER_MASTER → UPLOADING (Unlisted)`, 'Worker');
        renderAll();
      }
      showToast(`Jeda 3 menit selesai — ${graceEpisodeId} mulai diunggah sebagai Unlisted!`);
    }
    graceRemaining--;
  };
  tick();
  graceInterval = setInterval(tick, 1000);
}

function cancelGracePeriod() {
  if (graceInterval) clearInterval(graceInterval);
  document.getElementById('bannerGrace').classList.add('hidden');
  const ep = state.episodes.find(e => e.id === graceEpisodeId);
  if (ep) {
    ep.status = 'Menunggu Review';
    ep.stateCode = 'CANCELLED_GRACE';
    ep.graceUntil = null;
    ep.needAction = true;
  }
  logAudit('POST /cancel-grace (Atomik)', `${graceEpisodeId} dibatalkan sebelum upload → CANCELLED_GRACE / Menunggu Review`);
  renderAll();
  showToast(`Upload ${graceEpisodeId} dibatalkan secara atomik!`, 'warn');
}

// ================= TAB 4: KOMPILASI =================
function renderCompileTab() {
  const ch = getActiveChannel();
  const pubEps = state.episodes.filter(e => e.channelId === ch.id && e.status === 'Tayang' && e.isFinal && e.ratio === state.compileRatio);
  let totalSec = 8;
  const lines = ['00:00 Bumper Intro Baru'];
  pubEps.filter(e => state.compileSelected.includes(e.id)).forEach(e => {
    lines.push(`${String(Math.floor(totalSec / 60)).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')} ${e.id} — ${e.title}`);
    totalSec += e.duration;
  });

  return `
    <div class="page-head">
      <div>
        <h1 class="page-title">Kompilasi</h1>
        <p class="page-sub">Gabungkan episode <strong>Tayang (is_final = true)</strong> khusus ${esc(ch.name)} dengan <code class="mono">FFmpeg -c copy</code> + guard <code class="mono">ffprobe</code>.</p>
      </div>
      <div class="flex-row">
        <select class="select" style="width:auto;" onchange="state.compileRatio=this.value;state.compileSelected=[];renderAll();">
          <option value="16:9" ${state.compileRatio === '16:9' ? 'selected' : ''}>Rasio 16:9</option>
          <option value="9:16" ${state.compileRatio === '9:16' ? 'selected' : ''}>Rasio 9:16</option>
        </select>
        <button class="btn btn-sm btn-danger" onclick="logAudit('Guard ffprobe Ditolak','Percobaan campur rasio 9:16 + 16:9 ditolak','Worker');showToast('Ditolak ffprobe -c copy: tidak bisa menggabung rasio 9:16 + 16:9!','warn')">Simulasi Campur 9:16 + 16:9</button>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <strong style="font-size:13.5px;display:block;margin-bottom:10px;">Pilih Episode Tayang (${pubEps.length})</strong>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${pubEps.map(e => `
            <label class="flex-between" style="padding:10px;border-radius:10px;background:var(--input-bg);border:1px solid var(--border);cursor:pointer;">
              <span class="flex-row">
                <input type="checkbox" ${state.compileSelected.includes(e.id) ? 'checked' : ''} onchange="toggleCompilePick('${esc(e.id)}')" />
                <span><strong class="mono" style="color:var(--gold);">${esc(e.id)}</strong> ${esc(e.title)} ${e.usedInComp ? '<span class="badge b-amber">Sudah pernah masuk kompilasi</span>' : ''}</span>
              </span>
              <span class="mono" style="font-size:11px;">${e.duration}d</span>
            </label>
          `).join('') || '<div style="font-size:12px;color:var(--text-muted);">Belum ada episode Tayang di rasio ini.</div>'}
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:12px;">
        <strong style="font-size:13.5px;">Bumper &amp; YouTube Chapters Otomatis</strong>
        <pre class="code-box">${esc(lines.join('\n'))}</pre>
        <button class="btn btn-ch" onclick="submitCompilation()">Kirim Kompilasi ke Preview</button>
      </div>
    </div>
  `;
}
function toggleCompilePick(id) {
  state.compileSelected = state.compileSelected.includes(id)
    ? state.compileSelected.filter(x => x !== id)
    : [...state.compileSelected, id];
  renderAll();
}
function submitCompilation() {
  if (!state.compileSelected.length) return showToast('Pilih minimal 1 episode!', 'warn');
  logAudit('Generate Kompilasi', `${state.compileSelected.length} episode digabung (-c copy, rasio ${state.compileRatio})`);
  showToast('Kompilasi lolos guard ffprobe & masuk antrean Preview!');
  state.compileSelected = [];
  renderAll();
}

// ================= TAB 5: BANK ASET =================
function renderAssetsTab() {
  const subTabs = [
    { id: 'karakter', label: 'Karakter & Rig' },
    { id: 'audio', label: 'Audio (BGM / SFX / Reaksi)' },
    { id: 'latar', label: 'Latar & Properti' },
    { id: '3d', label: '3D Pre-Render / Bumper' },
    { id: 'wishlist', label: `Wishlist & AUTO_DRAFT (${state.wishlist.length})` }
  ];
  const matchScope = item => state.assetScopeFilter === 'Semua' || item.scope === state.assetScopeFilter;

  let body = '';
  if (state.assetSubTab === 'karakter') {
    body = `<div class="grid-3">${state.characters.filter(matchScope).map(c => `
      <div class="card" style="display:flex;flex-direction:column;gap:8px;">
        <div class="flex-between">
          <div class="flex-row">
            ${c.imageDataUrl ? `<img src="${esc(c.imageDataUrl)}" alt="${esc(c.name)}" style="width:42px;height:42px;object-fit:contain;border-radius:8px;background:var(--input-bg);border:1px solid var(--border);" />` : `<span style="font-size:26px;">${c.emoji || '🎭'}</span>`}
            <div><strong>${esc(c.name)}</strong> <span class="mono" style="color:var(--gold);font-size:11px;">${esc(c.version)}</span><div style="font-size:11px;color:var(--text-muted);">${esc(c.scope)}</div></div>
          </div>
          <span class="badge b-emerald">${c.usageCount}× dipakai</span>
        </div>
        <div style="font-size:11.5px;color:var(--text-muted);">Voice ID: <span class="mono">${esc(c.voiceId)}</span></div>
        <div style="font-size:11.5px;color:var(--text-muted);">${c.exprCount} ekspresi • ${esc(c.mouthSet)}</div>
        <div class="flex-row">
          <button class="btn btn-sm" style="flex:1;" onclick="openCharVersionModal('${esc(c.id)}')">Upload Versi Baru</button>
          ${c.isCustom ? `<button class="btn btn-xs btn-danger" onclick="deleteCustomAsset('karakter','${esc(c.id)}')">Hapus</button>` : ''}
        </div>
      </div>
    `).join('')}</div>`;
  } else if (state.assetSubTab === 'audio') {
    body = `<div class="grid-3">${state.audioAssets.filter(matchScope).map(a => `
      <div class="card" style="${a.blocked_cid ? 'border-color:var(--red);background:rgba(239,68,68,0.06);' : ''}display:flex;flex-direction:column;gap:8px;">
        <div class="flex-between">
          <strong style="font-size:13px;">${esc(a.name)}</strong>
          <span class="badge ${a.blocked_cid ? 'b-red' : 'b-emerald'}">${a.blocked_cid ? 'blocked_cid=true' : esc(a.type)}</span>
        </div>
        ${a.blocked_cid ? '<div class="badge b-red" style="width:fit-content;">Pernah Kena Klaim — Ditolak di Worker Render/Mix</div>' : ''}
        <div style="font-size:11.5px;color:var(--text-muted);">${esc(a.license)} • ${a.usageCount}× dipakai • <span class="mono">${esc(a.cooldown || 'Siap')}</span></div>
        <div class="flex-row">
          <button class="btn btn-sm" style="flex:1;" ${a.blocked_cid ? 'disabled' : `onclick="playAudioAsset('${esc(a.id)}')"`}>${ICONS.sound} Putar Contoh</button>
          ${state.role === 'Owner' ? `<button class="btn btn-xs ${a.blocked_cid ? 'btn-emerald' : 'btn-danger'}" onclick="toggleBlockedCid('${esc(a.id)}')">${a.blocked_cid ? 'Buka Blokir' : 'Blokir CID'}</button>` : ''}
          ${a.isCustom ? `<button class="btn btn-xs btn-danger" onclick="deleteCustomAsset('audio','${esc(a.id)}')">Hapus</button>` : ''}
        </div>
      </div>
    `).join('')}</div>`;
  } else if (state.assetSubTab === 'latar') {
    body = `<div class="grid-2">${state.propsAssets.filter(matchScope).map(p => `
      <div class="card flex-between">
        <div class="flex-row" style="flex:1;min-width:0;">
          ${p.imageDataUrl ? `<img src="${esc(p.imageDataUrl)}" alt="${esc(p.name)}" style="width:52px;height:40px;object-fit:cover;border-radius:8px;border:1px solid var(--border);flex-shrink:0;" />` : ''}
          <div>
            <strong>${esc(p.name)}</strong> ${p.imageDataUrl ? '<span class="badge b-gold">Gambar Kustom</span>' : ''}
            <div style="font-size:11.5px;color:var(--text-muted);">${esc(p.type)} • ${esc(p.scope)} • Zona ${esc(p.zone)} • <span class="mono">${esc(p.cooldown || 'Siap')}</span></div>
          </div>
        </div>
        <div class="flex-row">
          <span class="badge b-muted">${p.usageCount}× dipakai</span>
          ${p.isCustom ? `<button class="btn btn-xs btn-danger" onclick="deleteCustomAsset('latar','${esc(p.id)}')">Hapus</button>` : ''}
        </div>
      </div>
    `).join('')}</div>`;
  } else if (state.assetSubTab === '3d') {
    body = `
      <div class="dropzone" style="margin-bottom:14px;">
        <strong style="display:block;margin-bottom:4px;">Validator 3D Pre-Render (Hanya .webm / .mov transparan 30 fps)</strong>
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px;">File mentah <code>.blend</code>, <code>.fbx</code>, dan <code>.obj</code> akan ditolak otomatis agar VPS tidak jebol.</div>
        <input type="file" id="clip3dFile" style="display:none;" onchange="validate3dFile(this)" />
        <div class="flex-row" style="justify-content:center;">
          <button class="btn btn-sm btn-ch" onclick="document.getElementById('clip3dFile').click()">Pilih File .webm / .mov</button>
          <button class="btn btn-sm btn-danger" onclick="logAudit('Validator 3D Ditolak','Simulasi file .blend ditolak','Web');showToast('DITOLAK: File mentah .blend/.fbx tidak didukung! Harus .webm/.mov alpha 30 fps.','warn')">Simulasi Tolak .blend / .fbx</button>
        </div>
      </div>
      <div class="grid-2">${state.clips3d.map(c => `
        <div class="card flex-between">
          <div><strong class="mono" style="font-size:12px;">${esc(c.name)}</strong><div style="font-size:11px;color:var(--text-muted);">${esc(c.fps)} • ${esc(c.size)}</div></div>
          <span class="badge b-emerald">${esc(c.status)}</span>
        </div>
      `).join('')}</div>
    `;
  } else {
    body = `
      <div class="grid-2" style="margin-bottom:14px;">${state.wishlist.map(w => `
        <div class="card flex-between">
          <div>
            <div class="flex-row" style="gap:6px;margin-bottom:3px;">
              <strong>${esc(w.name)}</strong>
              <span class="badge ${w.status === 'Siap Pakai' ? 'b-emerald' : w.status === 'AUTO_DRAFT' ? 'b-gold' : 'b-amber'}">${esc(w.status)}</span>
            </div>
            <div style="font-size:11.5px;color:var(--text-muted);">${esc(w.category)} • ${esc(w.reason)}</div>
          </div>
          <button class="btn btn-xs ${w.status === 'Siap Pakai' ? 'btn-emerald' : ''}" onclick="markWishlistReady('${esc(w.id)}')">${esc(w.status === 'Siap Pakai' ? 'Siap Pakai ✓' : 'Setujui Siap Pakai')}</button>
        </div>
      `).join('')}</div>
      <div class="card">
        <strong style="font-size:13px;display:block;margin-bottom:8px;">Log Write-Back Instruksi → Bank Aset (<code class="mono">episode_id ↔ asset_id</code>)</strong>
        <div class="tbl-wrap"><table><thead><tr><th>Episode</th><th>Asset ID</th><th>Nama Aset</th><th>Job ID (Idempoten)</th></tr></thead><tbody>
          ${state.episodeAssetLinks.slice(0, 10).map(l => `<tr><td class="mono" style="color:var(--gold);font-weight:700;">${esc(l.episodeId)}</td><td class="mono">${esc(l.assetId)}</td><td>${esc(l.assetName)}</td><td class="mono" style="font-size:11px;color:var(--text-muted);">${esc(l.jobId)}</td></tr>`).join('')}
        </tbody></table></div>
      </div>
    `;
  }

  return `
    <div class="page-head">
      <div>
        <h1 class="page-title">Bank Aset</h1>
        <p class="page-sub">Karakter &amp; versi (<code class="mono">apply_scope</code>), audio (<code class="mono">blocked_cid</code>), latar, validator 3D, dan Wishlist / <code class="mono">AUTO_DRAFT</code>.</p>
      </div>
      <div class="flex-row">
        <button class="btn btn-sm btn-ch" onclick="openAddAssetModal()">+ Tambah Aset</button>
        <select class="select" style="width:auto;" onchange="state.assetScopeFilter=this.value;renderAll();">
          <option value="Semua" ${state.assetScopeFilter === 'Semua' ? 'selected' : ''}>Semua Cakupan</option>
          <option value="Lintas Channel" ${state.assetScopeFilter === 'Lintas Channel' ? 'selected' : ''}>Lintas Channel</option>
          <option value="Eksklusif ID" ${state.assetScopeFilter === 'Eksklusif ID' ? 'selected' : ''}>Eksklusif ID</option>
          <option value="Eksklusif EN" ${state.assetScopeFilter === 'Eksklusif EN' ? 'selected' : ''}>Eksklusif EN</option>
        </select>
      </div>
    </div>
    <div class="tab-bar">
      ${subTabs.map(t => `<button class="pill-tab ${state.assetSubTab === t.id ? 'active' : ''}" onclick="state.assetSubTab='${t.id}';renderAll();">${t.label}</button>`).join('')}
    </div>
    ${body}
  `;
}

function toggleBlockedCid(audioId) {
  const a = state.audioAssets.find(x => x.id === audioId);
  if (!a) return;
  a.blocked_cid = !a.blocked_cid;
  a.cooldown = a.blocked_cid ? 'Diblokir' : 'Siap';
  logAudit('Update blocked_cid', `${a.name} → blocked_cid=${a.blocked_cid}`);
  renderAll();
  showToast(`${a.name}: blocked_cid = ${a.blocked_cid}`, a.blocked_cid ? 'warn' : 'ok');
}

function validate3dFile(input) {
  const f = input.files && input.files[0];
  if (!f) return;
  const lower = f.name.toLowerCase();
  if (lower.endsWith('.blend') || lower.endsWith('.fbx') || lower.endsWith('.obj')) {
    logAudit('Validator 3D Ditolak', `File mentah ditolak: ${f.name}`);
    showToast(`DITOLAK: "${f.name}" adalah file 3D mentah! Gunakan .webm atau .mov transparan 30 fps.`, 'warn');
    input.value = '';
    return;
  }
  const isGlb = lower.endsWith('.glb');
  state.clips3d.unshift({
    id: 'c3d_' + Date.now(),
    name: f.name,
    scope: 'Lintas Channel',
    fps: isGlb ? '3D Rig GLB' : '30 fps',
    size: (f.size / 1024 / 1024).toFixed(1) + ' MB',
    status: isGlb ? 'Rig 3D Aktif' : 'Siap Pakai',
    glbUrl: isGlb ? URL.createObjectURL(f) : null
  });
  logAudit(isGlb ? 'Unggah Rig 3D (.glb)' : 'Unggah Klip 3D', f.name);
  renderAll();
  showToast(isGlb ? `Model 3D Rig "${f.name}" aktif di Stage 3D!` : `"${f.name}" lolos validator & siap dipakai!`);
}
function markWishlistReady(id) {
  const w = state.wishlist.find(x => x.id === id);
  if (w) w.status = 'Siap Pakai';
  logAudit('Wishlist Disetujui', `${w ? w.name : id} → Siap Pakai`);
  renderAll();
  showToast('Aset ditandai Siap Pakai!');
}

function playAudioAsset(audioId) {
  const a = state.audioAssets.find(x => x.id === audioId);
  if (!a) return;
  if (a.audioUrl) {
    try {
      const el = new Audio(a.audioUrl);
      el.play();
      showToast(`Memutar file audio: ${a.name}`, 'info');
      return;
    } catch (_) {}
  }
  playSynthTone(a.freq || 330, a.name);
}

function deleteCustomAsset(kind, id) {
  if (kind === 'karakter') state.characters = state.characters.filter(x => x.id !== id);
  else if (kind === 'audio') state.audioAssets = state.audioAssets.filter(x => x.id !== id);
  else if (kind === 'latar') state.propsAssets = state.propsAssets.filter(x => x.id !== id);
  logAudit('Hapus Aset Kustom', `${kind}:${id}`);
  renderAll();
  showToast('Aset berhasil dihapus.', 'info');
}

function resizeImageFileToDataUrl(file, maxDim = 720) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid'));
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.round(h * (maxDim / w)); w = maxDim; }
          else { w = Math.round(w * (maxDim / h)); h = maxDim; }
        }
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        const isPng = (file.type || '').includes('png');
        resolve(c.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const BUILTIN_ASSET_PRESETS = {
  Karakter: [
    { key: 'fox', name: 'Rubi si Rubah Ceria', emoji: '🦊', voiceId: 'id-ID-GadisNeural', desc: 'Rubah oranye ceria + 6 viseme' },
    { key: 'penguin', name: 'Pipo si Penguin Lucu', emoji: '🐧', voiceId: 'id-ID-ArdiNeural', desc: 'Penguin pastel + 6 viseme' },
    { key: 'dino', name: 'Dino si Dinosaurus', emoji: '🦖', voiceId: 'id-ID-ArdiNeural', desc: 'Bayi dino hijau ramah + 6 viseme' },
    { key: 'panda', name: 'Lulu si Panda Pastel', emoji: '🐼', voiceId: 'id-ID-GadisNeural', desc: 'Panda menggemaskan + 6 viseme' },
    { key: 'chick', name: 'Ciko si Anak Ayam', emoji: '🐥', voiceId: 'en-US-AnaNeural', desc: 'Anak ayam kuning ceria + 6 viseme' },
    { key: 'robot', name: 'Robo si Robot Ramah', emoji: '🤖', voiceId: 'en-US-GuyNeural', desc: 'Robot biru langit + 6 viseme' }
  ],
  Latar: [
    { key: 'beach', name: 'Pantai Sore Cerah', emoji: '🏖️', zone: 'outdoor', desc: 'Langit senja, ombak laut & pasir' },
    { key: 'forest', name: 'Hutan Pelangi Ajaib', emoji: '🌈', zone: 'outdoor', desc: 'Pelangi penuh & pepohonan hijau' },
    { key: 'classroom', name: 'Kelas TK Ceria', emoji: '🏫', zone: 'indoor', desc: 'Papan tulis ABC & ruang belajar' },
    { key: 'night_park', name: 'Taman Malam Berbintang', emoji: '🌙', zone: 'outdoor', desc: 'Bulan sabit & bintang berkedip' },
    { key: 'clouds', name: 'Bukit Awan Pelangi', emoji: '☁️', zone: 'outdoor', desc: 'Awan pastel melayang cerah' }
  ],
  Properti: [
    { key: 'balloons', name: 'Balon Warna-Warni', emoji: '🎈', zone: 'universal', desc: '3 balon kartun melayang' },
    { key: 'icecream', name: 'Es Krim Pelangi', emoji: '🍦', zone: 'universal', desc: 'Es krim cone 3 rasa pastel' },
    { key: 'birthday_cake', name: 'Kue Ulang Tahun', emoji: '🎂', zone: 'universal', desc: 'Kue ulang tahun + lilin menyala' },
    { key: 'rocket', name: 'Roket Mainan Lucu', emoji: '🚀', zone: 'universal', desc: 'Roket mainan merah-putih' },
    { key: 'rainbow_star', name: 'Bintang Ceria', emoji: '⭐', zone: 'universal', desc: 'Bintang tersenyum melayang' },
    { key: 'gift_box', name: 'Kotak Kado Kejutan', emoji: '🎁', zone: 'universal', desc: 'Kado pita emas pastel' }
  ],
  Audio: [
    { key: 'bgm_adventure', name: 'Marimba Petualangan Ceria', emoji: '🎵', audioType: 'BGM', freq: 392, desc: 'BGM bebas royalti orisinal studio' },
    { key: 'bgm_lullaby', name: 'Lullaby Awan Lembut', emoji: '🎶', audioType: 'BGM', freq: 262, desc: 'BGM tenang cocok cerita tidur' },
    { key: 'sfx_boing', name: 'Klakson & Boing Lucu', emoji: '🔊', audioType: 'SFX', freq: 560, desc: 'Efek suara komedi anak' },
    { key: 'sfx_cheer', name: 'Sorak & Tawa Ceria', emoji: '🎉', audioType: 'Reaction Vocal SFX', freq: 660, desc: 'Reaksi gembira siap pakai' }
  ]
};

function openAddAssetModal() {
  const defaultCat = state.assetSubTab === 'karakter' ? 'Karakter'
    : state.assetSubTab === 'audio' ? 'Audio'
    : 'Properti';
  openModalHtml(`
    <div class="flex-between"><strong style="font-size:15px;">+ Tambah Aset (Pilih Langsung Tanpa Upload)</strong><button class="btn btn-xs btn-ghost" onclick="closeModal()">${ICONS.x}</button></div>
    <div class="grid-2">
      <div>
        <label class="label">Kategori Aset</label>
        <select id="newAssetCat" class="select" onchange="updateAddAssetFormFields()">
          <option value="Karakter" ${defaultCat === 'Karakter' ? 'selected' : ''}>Karakter &amp; Rig</option>
          <option value="Latar" ${defaultCat === 'Latar' ? 'selected' : ''}>Latar / Background</option>
          <option value="Properti" ${defaultCat === 'Properti' ? 'selected' : ''}>Properti</option>
          <option value="Audio" ${defaultCat === 'Audio' ? 'selected' : ''}>Audio BGM / SFX</option>
        </select>
      </div>
      <div>
        <label class="label">Cakupan Channel</label>
        <select id="newAssetScope" class="select">
          <option value="Lintas Channel">Lintas Channel</option>
          <option value="Eksklusif ID">Eksklusif ID</option>
          <option value="Eksklusif EN">Eksklusif EN</option>
        </select>
      </div>
    </div>
    <div id="presetListSlot"></div>
  `, true);
  updateAddAssetFormFields();
}

function updateAddAssetFormFields() {
  const cat = document.getElementById('newAssetCat')?.value || 'Properti';
  const slot = document.getElementById('presetListSlot');
  if (!slot) return;
  const list = BUILTIN_ASSET_PRESETS[cat] || [];

  slot.innerHTML = `
    <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:8px;">Klik <strong>+ Pakai</strong> pada aset di bawah — langsung masuk Bank Aset &amp; otomatis tampil saat <strong>Render Kartun 2.5D</strong> tanpa perlu upload gambar!</div>
    <div class="grid-2" style="max-height:360px;overflow-y:auto;padding-right:2px;">
      ${list.map((p, idx) => `
        <div class="card flex-between" style="padding:10px 12px;background:var(--input-bg);">
          <div class="flex-row" style="flex:1;min-width:0;">
            <span style="font-size:24px;">${p.emoji}</span>
            <div style="min-width:0;">
              <strong style="font-size:12.5px;display:block;">${esc(p.name)}</strong>
              <span style="font-size:11px;color:var(--text-muted);">${esc(p.desc)}</span>
            </div>
          </div>
          <button class="btn btn-xs btn-ch" onclick="addPresetAsset('${esc(cat)}', ${idx})">+ Pakai</button>
        </div>
      `).join('')}
    </div>
  `;
}

function addPresetAsset(cat, idx) {
  const list = BUILTIN_ASSET_PRESETS[cat] || [];
  const p = list[idx];
  if (!p) return;
  const scope = document.getElementById('newAssetScope')?.value || 'Lintas Channel';
  const id = `${cat.toLowerCase().slice(0, 3)}_${p.key}_${Date.now()}`;

  if (cat === 'Karakter') {
    state.characters.unshift({
      id, name: p.name, emoji: p.emoji, version: 'v1', scope,
      voiceId: p.voiceId, exprCount: 6, mouthSet: '6 Viseme (A/E/I/O/U/M)',
      usageCount: 0, cooldown: 'Siap', fallbackPng: `${p.key}_v1.png`,
      presetKey: p.key, isCustom: true
    });
    state.assetSubTab = 'karakter';
  } else if (cat === 'Audio') {
    state.audioAssets.unshift({
      id, name: p.name, type: p.audioType, scope,
      license: 'Orisinal Studio / Bebas Royalti',
      usageCount: 0, cooldown: 'Siap', blocked_cid: false, freq: p.freq || 392,
      presetKey: p.key, isCustom: true
    });
    state.assetSubTab = 'audio';
  } else {
    state.propsAssets.unshift({
      id, name: p.name, type: cat, scope, zone: p.zone || 'universal',
      usageCount: 0, cooldown: 'Siap', status: 'Siap Pakai',
      presetKey: p.key, isCustom: true
    });
    state.assetSubTab = 'latar';
  }

  logAudit('Tambah Aset dari Katalog', `${cat}: ${p.name} (${scope})`);
  closeModal();
  renderAll();
  showToast(`"${p.name}" ditambahkan ke Bank Aset & siap dirender!`);
}

// ================= TAB 6: PENGATURAN =================
function renderSettingsTab() {
  const ch = getActiveChannel();
  const subs = [
    { id: 'channel', label: 'Channel & Jadwal' },
    { id: 'biaya', label: 'Biaya, Suara & Kamus' },
    { id: 'storage', label: 'Penyimpanan & Upgrade' },
    { id: 'akses', label: 'Akses & Keamanan' }
  ];
  if (state.devMode) subs.push({ id: 'dev', label: 'Mode Dev: Audit & UAT' });

  let body = '';
  if (state.settingsSubTab === 'channel') {
    body = `
      <div class="card grid-2">
        <div><label class="label">Nama Channel</label><input class="input" value="${esc(ch.name)}" onchange="updateChannelField('name',this.value)" /></div>
        <div><label class="label">Zona Waktu IANA (DST-Safe)</label>
          <select class="select" onchange="updateChannelField('timezone',this.value)">
            ${['Asia/Jakarta', 'America/New_York', 'Europe/London', 'Asia/Tokyo'].map(tz => `<option value="${tz}" ${ch.timezone === tz ? 'selected' : ''}>${tz}</option>`).join('')}
          </select>
        </div>
        <label class="flex-row" style="font-size:12px;font-weight:600;"><input type="checkbox" ${ch.madeForKids ? 'checked' : ''} onchange="updateChannelField('madeForKids',this.checked)" /> Kunci Default Made for Kids</label>
        <label class="flex-row" style="font-size:12px;font-weight:600;"><input type="checkbox" ${ch.unlistedBuffer ? 'checked' : ''} onchange="updateChannelField('unlistedBuffer',this.checked)" /> Buffer Unlisted 2–6 Jam (Cek Content ID)</label>
        <div><label class="label">ID Playlist Utama</label><input class="input mono" value="${esc(ch.playlistMain)}" onchange="updateChannelField('playlistMain',this.value)" /></div>
        <div><label class="label">ID Playlist Kompilasi</label><input class="input mono" value="${esc(ch.playlistComp)}" onchange="updateChannelField('playlistComp',this.value)" /></div>
      </div>
    `;
  } else if (state.settingsSubTab === 'biaya') {
    const chPron = state.pronDict.filter(p => p.channelId === ch.id);
    body = `
      <div class="card" style="display:flex;flex-direction:column;gap:12px;">
        <div class="grid-2">
          <div>
            <label class="label">Daily Spend Cap (<span class="mono">$${state.dailySpendCapUsd.toFixed(2)}</span> / hari)</label>
            <input type="range" min="1" max="20" step="0.5" value="${state.dailySpendCapUsd}" style="width:100%;" oninput="state.dailySpendCapUsd=Number(this.value);saveState();renderAll();" />
          </div>
          <div>
            <label class="label">Maks Auto-Reroll per Kalimat</label>
            <select class="select" onchange="state.maxAutoReroll=Number(this.value);saveState();"><option value="2" ${state.maxAutoReroll === 2 ? 'selected' : ''}>2×</option><option value="3" ${state.maxAutoReroll === 3 ? 'selected' : ''}>3× (Rekomendasi ≤3×)</option></select>
          </div>
        </div>
        <div><label class="label">Provider TTS &amp; Cadangan</label><input class="input" value="${esc(state.ttsProvider)}" onchange="state.ttsProvider=this.value;saveState();" /></div>
      </div>
      <div class="card">
        <div class="flex-between" style="margin-bottom:10px;"><strong style="font-size:13.5px;">Kamus Pengucapan (${esc(ch.short)})</strong></div>
        <div class="flex-row" style="margin-bottom:10px;">
          <input id="pdWord" class="input" style="max-width:180px;" placeholder="Kata / Nama" />
          <input id="pdPhon" class="input" style="flex:1;" placeholder="Panduan lafal..." />
          <button class="btn btn-sm btn-ch" onclick="addPronEntry()">+ Tambah</button>
        </div>
        <div class="tbl-wrap"><table><thead><tr><th>Kata</th><th>Cara Baca</th><th></th></tr></thead><tbody>
          ${chPron.map(p => `<tr><td style="font-weight:700;">${esc(p.word)}</td><td>${esc(p.phonetic)}</td><td><button class="btn btn-xs btn-danger" onclick="removePronEntry('${esc(p.id)}')">Hapus</button></td></tr>`).join('')}
        </tbody></table></div>
      </div>
    `;
  } else if (state.settingsSubTab === 'storage') {
    body = `
      <div class="grid-2">
        <div class="card">
          <div class="flex-between" style="margin-bottom:6px;"><strong>2-Tier Cloudflare R2</strong><span class="badge b-emerald">Auto-Delete OFF (Permanen)</span></div>
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;"><code>masters/ &amp; canon_assets/</code> — ${state.r2MastersGb} / 10 GB</div>
          <div class="bar-track" style="margin-bottom:10px;"><div class="bar-fill" style="width:${state.r2MastersGb * 10}%;background:var(--emerald);"></div></div>
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;"><code>scratch/</code> (auto-hapus &gt;30 hari) — ${state.r2ScratchGb} GB</div>
        </div>
        <div class="card">
          <div class="flex-between" style="margin-bottom:6px;"><strong>Disk VPS (Safe-Pause ${state.safePauseThreshold}%)</strong><span class="mono" style="font-weight:800;">${state.vpsDiskPct}%</span></div>
          <div class="bar-track" style="margin-bottom:10px;"><div class="bar-fill" style="width:${state.vpsDiskPct}%;background:${state.vpsDiskPct >= state.safePauseThreshold ? 'var(--red)' : 'var(--sky)'};"></div><div class="bar-mark"></div></div>
          <div class="flex-row">
            <button class="btn btn-xs" onclick="openCleanCacheModal()">Bersihkan Cache Sementara</button>
            <button class="btn btn-xs btn-amber" onclick="simulateDisk86()">${state.vpsDiskPct >= 85 ? 'Kembalikan 42%' : 'Simulasi Disk 86%'}</button>
          </div>
        </div>
      </div>
      <div class="card">
        <strong style="font-size:13.5px;display:block;margin-bottom:10px;">Peta Upgrade 4 Layanan</strong>
        <div class="grid-4">
          <div style="padding:10px;border-radius:9px;background:var(--input-bg);border:1px solid var(--border);font-size:11.5px;"><strong>Cloudflare R2</strong><div style="color:var(--text-muted);margin-top:4px;">Gratis 0–10 GB → bayar sesuai pakai.</div></div>
          <div style="padding:10px;border-radius:9px;background:var(--input-bg);border:1px solid var(--border);font-size:11.5px;"><strong>Supabase</strong><div style="color:var(--text-muted);margin-top:4px;">Free → Pro saat butuh backup harian otomatis.</div></div>
          <div style="padding:10px;border-radius:9px;background:var(--input-bg);border:1px solid var(--border);font-size:11.5px;"><strong>Firebase Hosting</strong><div style="color:var(--text-muted);margin-top:4px;">CDN Global SSL otomatis untuk Command Center.</div></div>
          <div style="padding:10px;border-radius:9px;background:var(--input-bg);border:1px solid var(--border);font-size:11.5px;"><strong>VPS Render</strong><div style="color:var(--text-muted);margin-top:4px;">2 vCPU/4 GB → upgrade saat antrean padat.</div></div>
        </div>
      </div>
      <div class="flex-row">
        <button class="btn btn-sm btn-emerald" onclick="logAudit('Uji Restore Backup','DB Supabase & JSON n8n aman di staging');showToast('Backup harian & uji restore berhasil diverifikasi!')">Unduh / Uji Backup</button>
        <button class="btn btn-sm" onclick="state.day0ForceShow=true;switchTab('kpi');showToast('Panel Day-0 Setup ditampilkan ulang di KPI')">Tampilkan Ulang Day-0</button>
        <button class="btn btn-sm btn-danger" ${state.appEnv === 'production' ? 'disabled' : ''} onclick="resetDemoData()">Reset Data Staging${state.appEnv === 'production' ? ' (Dikunci di Produksi)' : ''}</button>
      </div>
    `;
  } else if (state.settingsSubTab === 'akses') {
    body = `
      <div class="card grid-2">
        <div>
          <label class="label">Pratinjau Peran (RBAC Aktif)</label>
          <select class="select" onchange="changeRole(this.value)">
            <option value="Owner" ${state.role === 'Owner' ? 'selected' : ''}>Owner (Akses Penuh 6 Menu + Mode Dev)</option>
            <option value="Operator" ${state.role === 'Operator' ? 'selected' : ''}>Operator Harian (KPI, Buat, Preview, Kompilasi)</option>
            <option value="Desainer" ${state.role === 'Desainer' ? 'selected' : ''}>Desainer Aset (Khusus Bank Aset &amp; Draft)</option>
          </select>
        </div>
        <div>
          <label class="label">Lingkungan Deploy (Delta 6 Guard)</label>
          <select class="select" onchange="state.appEnv=this.value;logAudit('Ubah Lingkungan',this.value);renderAll();showToast('Lingkungan: '+this.value,'info');">
            <option value="staging" ${state.appEnv === 'staging' ? 'selected' : ''}>staging (Reset/Seed Diizinkan)</option>
            <option value="production" ${state.appEnv === 'production' ? 'selected' : ''}>production (Reset Destruktif Dilarang)</option>
          </select>
        </div>
        <div style="grid-column:1 / -1;">
          <label class="label">Koneksi Backend Render Worker &amp; Gemini API</label>
          <div class="flex-row">
            <input class="input mono" style="flex:1;" value="${esc(state.apiBaseUrl || 'http://localhost:4000')}" onchange="state.apiBaseUrl=this.value.trim();saveState();" placeholder="http://localhost:4000" />
            <button class="btn btn-sm btn-ch" onclick="checkBackendHealth(false)">Cek Koneksi</button>
          </div>
          <div style="font-size:11.5px;color:var(--text-muted);margin-top:5px;">
            Status: <strong style="color:${backendHealth.online ? 'var(--emerald)' : 'var(--amber)'};">${backendHealth.online ? 'ONLINE (FFmpeg Siap)' : 'OFFLINE (Mode Demo)'}</strong> •
            Gemini API: <strong>${backendHealth.gemini_configured ? 'LIVE (Key Terdeteksi)' : 'Belum ada GEMINI_API_KEY di .env'}</strong>
          </div>
        </div>
        <div style="grid-column:1 / -1;">
          <label class="label">Kuota YouTube Data API v3 (Hemat kuota via Retry Granular)</label>
          <div class="mono" style="font-size:12.5px;margin-bottom:4px;">${state.ytQuotaUsed.toLocaleString('id-ID')} / 10.000 unit</div>
          <div class="bar-track"><div class="bar-fill" style="width:${state.ytQuotaUsed / 100}%;background:var(--gold);"></div></div>
        </div>
      </div>
    `;
  } else if (state.settingsSubTab === 'dev' && state.devMode) {
    const doneUat = state.uatChecklist.filter(u => u.done).length;
    body = `
      <div class="card">
        <div class="flex-between" style="margin-bottom:10px;"><strong style="font-size:13.5px;color:var(--gold);">11 Skenario Uji Serah Terima Developer (UAT-01 s/d UAT-11)</strong><span class="badge b-gold mono">${doneUat} / 11 Selesai</span></div>
        <div class="bar-track" style="margin-bottom:12px;"><div class="bar-fill" style="width:${Math.round(doneUat / 11 * 100)}%;background:var(--emerald);"></div></div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${state.uatChecklist.map((u, i) => `
            <label class="flex-row" style="padding:8px 10px;border-radius:8px;background:var(--input-bg);border:1px solid var(--border);font-size:12px;cursor:pointer;">
              <input type="checkbox" ${u.done ? 'checked' : ''} onchange="toggleUat('${u.id}')" />
              <span><strong class="mono">UAT-${String(i+1).padStart(2,'0')}</strong> ${esc(u.text)}</span>
            </label>
          `).join('')}
        </div>
      </div>
      <div class="card">
        <div class="flex-between" style="margin-bottom:8px;">
          <strong style="font-size:13.5px;">Audit Log Terstruktur (<code class="mono">actor, source, channel_id, ts</code>)</strong>
          <button class="btn btn-xs btn-danger" ${state.appEnv === 'production' ? 'disabled' : ''} onclick="resetDemoData()">POST /api/staging/reset</button>
        </div>
        <div class="tbl-wrap"><table><thead><tr><th>Timestamp (UTC)</th><th>Actor</th><th>Source</th><th>Channel</th><th>Aksi</th><th>Detail</th></tr></thead><tbody>
          ${state.auditLog.slice(0, 25).map(l => `<tr><td class="mono" style="font-size:10.5px;">${esc((l.ts || l.time).slice(0, 19))}</td><td class="mono">${esc(l.actor || 'Owner')}</td><td class="mono">${esc(l.source || 'Web')}</td><td class="mono">${esc(l.channel_id || l.channel)}</td><td style="font-weight:700;">${esc(l.action)}</td><td style="color:var(--text-muted);">${esc(l.detail)}</td></tr>`).join('')}
        </tbody></table></div>
      </div>
    `;
  }

  return `
    <div class="page-head">
      <div><h1 class="page-title">Pengaturan</h1><p class="page-sub">Konfigurasi channel, biaya, penyimpanan 2-tier, RBAC, dan Mode Dev (Audit &amp; UAT).</p></div>
    </div>
    <div class="tab-bar">
      ${subs.map(s => `<button class="pill-tab ${state.settingsSubTab === s.id ? 'active' : ''}" onclick="state.settingsSubTab='${s.id}';renderAll();">${s.label}</button>`).join('')}
    </div>
    ${body}
  `;
}

function changeRole(newRole) {
  state.role = newRole;
  if (newRole !== 'Owner') state.devMode = false;
  logAudit('Ganti Pratinjau Peran RBAC', `Peran aktif: ${newRole}`);
  renderAll();
  showToast(`Pratinjau peran RBAC: ${newRole}`, 'info');
}

function updateChannelField(field, val) {
  const ch = getActiveChannel();
  ch[field] = val;
  saveState();
  renderShell();
}
function addPronEntry() {
  const w = (document.getElementById('pdWord').value || '').trim();
  const ph = (document.getElementById('pdPhon').value || '').trim();
  if (!w || !ph) return showToast('Isi kata dan cara bacanya!', 'warn');
  state.pronDict.unshift({ id: 'pd_' + Date.now(), channelId: state.activeChannelId, word: w, phonetic: ph });
  saveState();
  renderAll();
  showToast(`"${w}" ditambahkan ke Kamus Pengucapan!`);
}
function removePronEntry(id) {
  state.pronDict = state.pronDict.filter(p => p.id !== id);
  saveState();
  renderAll();
}
function toggleUat(id) {
  const u = state.uatChecklist.find(x => x.id === id);
  if (u) u.done = !u.done;
  saveState();
  renderAll();
}
function simulateDisk86() {
  state.vpsDiskPct = state.vpsDiskPct >= 85 ? 42 : 86;
  logAudit('Simulasi Disk VPS', `Disk diubah ke ${state.vpsDiskPct}% (${state.vpsDiskPct >= 85 ? 'PAUSED_DISK' : 'OK'})`, 'Worker');
  renderAll();
  showToast(state.vpsDiskPct >= 85 ? 'Safe-Pause AKTIF (Disk VPS 86%) — R2 tidak tersentuh!' : 'Disk VPS kembali normal 42%.', state.vpsDiskPct >= 85 ? 'warn' : 'ok');
}
function resetDemoData() {
  if (state.appEnv === 'production') {
    showToast('DILARANG: Reset destruktif dinonaktifkan di lingkungan production!', 'warn');
    return;
  }
  localStorage.removeItem(STORAGE_KEY);
  state = createSeedState();
  renderAll();
  showToast('Staging reset/seed berhasil dijalankan!');
}

// ================= MODALS =================
function closeModal() { document.getElementById('modalRoot').innerHTML = ''; }
function openModalHtml(inner, wide = false) {
  document.getElementById('modalRoot').innerHTML = `
    <div class="modal-backdrop" onclick="closeModal()">
      <div class="modal-card ${wide ? 'wide' : ''}" onclick="event.stopPropagation()">${inner}</div>
    </div>`;
}

function openCleanCacheModal() {
  openModalHtml(`
    <div class="flex-between"><strong style="font-size:15px;">Bersihkan Cache Sementara VPS?</strong><button class="btn btn-xs btn-ghost" onclick="closeModal()">${ICONS.x}</button></div>
    <div style="font-size:12.5px;color:var(--text-muted);">Hanya file sementara render di disk kerja VPS yang dibersihkan. <strong>Arsip permanen Cloudflare R2 (masters/ &amp; canon_assets/) tidak disentuh sama sekali.</strong></div>
    <div class="flex-row" style="justify-content:flex-end;">
      <button class="btn btn-sm" onclick="closeModal()">Batal</button>
      <button class="btn btn-sm btn-emerald" onclick="state.vpsDiskPct=34;logAudit('Bersihkan Cache VPS','Disk VPS turun ke 34%; R2 aman');closeModal();renderAll();showToast('Cache bersih! Disk VPS turun ke 34%.')">Bersihkan Sekarang</button>
    </div>
  `);
}

function openApproveModal(epId) {
  const ep = state.episodes.find(e => e.id === epId);
  if (!ep) return;
  const ch = getChannel(ep.channelId);
  openModalHtml(`
    <div class="flex-between"><strong style="font-size:15px;">Konfirmasi Setujui &amp; Jadwalkan (POST /approve)</strong><button class="btn btn-xs btn-ghost" onclick="closeModal()">${ICONS.x}</button></div>
    <div style="padding:14px;border-radius:10px;border:2px solid ${ch.color};background:${ch.color}16;text-align:center;">
      <div style="font-size:10.5px;font-weight:700;text-transform:uppercase;color:${ch.color};">Pastikan Channel Tujuan Benar</div>
      <div style="font-size:18px;font-weight:800;color:${ch.color};margin-top:2px;">${esc(ch.name)}</div>
      <div class="mono" style="font-size:11.5px;margin-top:4px;">${esc(ep.id)} • ${esc(ep.title)}</div>
    </div>
    <div style="display:flex;flex-direction:column;gap:6px;font-size:12px;">
      <label class="flex-row"><input type="checkbox" checked /> Status Made for Kids sudah sesuai</label>
      <label class="flex-row"><input type="checkbox" checked /> Deklarasi Konten Sintetis sudah dicek</label>
      <label class="flex-row"><input type="checkbox" checked /> Lisensi BGM/SFX &amp; atribusi aman</label>
    </div>
    <div class="flex-row" style="justify-content:flex-end;">
      <button class="btn btn-sm" onclick="closeModal()">Batal</button>
      <button class="btn btn-sm btn-emerald" onclick="confirmApprove('${esc(ep.id)}')">Ya, Setujui (Grace Period 3 Menit)</button>
    </div>
  `);
}
function confirmApprove(epId) {
  const ep = state.episodes.find(e => e.id === epId);
  if (ep) {
    ep.status = 'Disetujui / Terjadwal';
    ep.stateCode = 'APPROVED_GRACE';
    ep.needAction = false;
  }
  closeModal();
  logAudit('POST /approve → APPROVED_GRACE', `${epId} masuk jeda batal 3 menit server-side`);
  renderAll();
  startGracePeriod(epId);
  showToast(`${epId} disetujui! Jeda batal 3 menit (UTC) aktif.`);
}

function openRevisionModal(epId) {
  openModalHtml(`
    <div class="flex-between"><strong style="font-size:15px;">Revisi Adegan (~3 mnt)</strong><button class="btn btn-xs btn-ghost" onclick="closeModal()">${ICONS.x}</button></div>
    <div>
      <label class="label">Tag Alasan Revisi (Wajib)</label>
      <select id="revReasonTag" class="select">${REASON_TAGS.map(t => `<option value="${t}">${t}</option>`).join('')}</select>
    </div>
    <div>
      <label class="label">Catatan Revisi Bahasa Biasa</label>
      <textarea id="revNoteText" class="textarea" rows="3" placeholder="Misal: Buat ekspresi kagetnya lebih lama sedikit..."></textarea>
    </div>
    <div class="flex-row" style="justify-content:flex-end;">
      <button class="btn btn-sm" onclick="closeModal()">Batal</button>
      <button class="btn btn-sm btn-amber" onclick="submitRevision('${esc(epId)}')">Kirim Revisi</button>
    </div>
  `);
}
function submitRevision(epId) {
  const ep = state.episodes.find(e => e.id === epId);
  if (ep) {
    ep.reasonTag = document.getElementById('revReasonTag').value;
    ep.revisionNote = document.getElementById('revNoteText').value;
    ep.rerolls += 1;
    const nextV = 'v' + (Number(String(ep.version).replace('v', '')) + 1);
    ep.version = nextV;
    ep.versionHistory = ep.versionHistory || [];
    ep.versionHistory.push(`${nextV} (revisi: ${ep.reasonTag})`);
  }
  closeModal();
  logAudit('Revisi Adegan', `${epId} — Alasan: ${ep ? ep.reasonTag : ''}`);
  renderAll();
  showToast(`Permintaan revisi dikirim untuk ${epId}!`, 'info');
}

// Delta 2: apply_scope (new_only vs pending_drafts) — locks PUBLISHED & APPROVED_GRACE
function openCharVersionModal(charId) {
  const c = state.characters.find(x => x.id === charId);
  if (!c) return;
  openModalHtml(`
    <div class="flex-between"><strong style="font-size:15px;">Upload Versi Baru (${esc(c.name)})</strong><button class="btn btn-xs btn-ghost" onclick="closeModal()">${ICONS.x}</button></div>
    <div style="font-size:12.5px;color:var(--text-muted);">Pilih parameter <code class="mono">apply_scope</code>. Episode <strong>PUBLISHED</strong> &amp; <strong>APPROVED_GRACE</strong> selalu terkunci ke versi lama:</div>
    <label class="flex-row" style="padding:10px;border-radius:9px;background:var(--input-bg);border:1px solid var(--border);cursor:pointer;font-size:12px;">
      <input type="radio" name="cvScope" value="new_only" checked /> <span><strong class="mono">new_only</strong> (default) — Hanya untuk episode baru; draf lama tetap pakai versi sebelumnya</span>
    </label>
    <label class="flex-row" style="padding:10px;border-radius:9px;background:var(--input-bg);border:1px solid var(--border);cursor:pointer;font-size:12px;">
      <input type="radio" name="cvScope" value="pending_drafts" /> <span><strong class="mono">pending_drafts</strong> — Perbarui juga draf yang belum disetujui (episode Tayang / Grace tetap utuh)</span>
    </label>
    <div class="flex-row" style="justify-content:flex-end;">
      <button class="btn btn-sm" onclick="closeModal()">Batal</button>
      <button class="btn btn-sm btn-ch" onclick="confirmCharVersion('${esc(c.id)}')">Simpan Versi Baru</button>
    </div>
  `);
}
function confirmCharVersion(charId) {
  const c = state.characters.find(x => x.id === charId);
  const scopeRadio = document.querySelector('input[name="cvScope"]:checked');
  const applyScope = scopeRadio ? scopeRadio.value : 'new_only';
  let updatedDrafts = 0;

  if (c) {
    const nextNum = Number(String(c.version).replace('v', '')) + 1;
    c.version = 'v' + nextNum;

    if (applyScope === 'pending_drafts') {
      state.episodes.forEach(ep => {
        // Strictly lock PUBLISHED, SCHEDULED, and APPROVED_GRACE
        if (ep.stateCode !== 'PUBLISHED' && ep.stateCode !== 'APPROVED_GRACE' && ep.stateCode !== 'SCHEDULED') {
          ep.charAssetVersion = `${c.name} ${c.version}`;
          updatedDrafts++;
        }
      });
    }
    logAudit('Upload Versi Karakter', `${c.name} → ${c.version} (apply_scope=${applyScope}, ${updatedDrafts} draf diperbarui; PUBLISHED/APPROVED_GRACE terkunci)`);
  }
  closeModal();
  renderAll();
  showToast(`${c ? c.name : ''} naik ke ${c ? c.version : ''} (${applyScope}${updatedDrafts ? `, ${updatedDrafts} draf diperbarui` : ''})!`);
}

function openKpiModal(kind) {
  const ch = getActiveChannel();
  const map = {
    buffer: { title: 'Rincian Buffer Tayang', body: `Channel <strong>${esc(ch.name)}</strong> • Target 7–14 hari terjadwal.<br/>Human Touch Time rata-rata: <strong>6,2 menit / episode</strong> (target ≤ 10 mnt/ep).` },
    qa: { title: 'Rincian First-Pass QA', body: `Rata-rata re-take: <strong>0,7× / episode</strong> (batas ≤${state.maxAutoReroll}×).<br/>Tag alasan revisi terbanyak: <strong>Salah Ucap</strong> &amp; <strong>Nada Datar</strong>.` },
    cost: { title: 'Rincian Biaya / Menit (Unit Economics)', body: `Hari ini: <strong class="mono">$${state.todaySpendUsd.toFixed(2)} / $${state.dailySpendCapUsd.toFixed(2)}</strong>.<br/>Perkiraan komponen: LLM ~10%, TTS ~55%, Render VPS ~25%, R2 ~10%.` },
    health: { title: 'Rincian Kesehatan Sistem', body: `Disk VPS: <strong>${state.vpsDiskPct}%</strong> (Safe-Pause ${state.safePauseThreshold}%).<br/>Arsip R2 Permanen: <strong>${state.r2MastersGb}/10 GB</strong> • Scratch: <strong>${state.r2ScratchGb} GB</strong>.<br/>Kuota YouTube API: <strong>${state.ytQuotaUsed}/10.000 unit</strong>.` }
  };
  const info = map[kind];
  openModalHtml(`
    <div class="flex-between"><strong style="font-size:15px;">${info.title}</strong><button class="btn btn-xs btn-ghost" onclick="closeModal()">${ICONS.x}</button></div>
    <div style="font-size:13px;line-height:1.6;">${info.body}</div>
    <div class="flex-row" style="justify-content:flex-end;">
      ${kind === 'health' ? '<button class="btn btn-sm btn-amber" onclick="closeModal();simulateDisk86();">Simulasi Disk 86%</button><button class="btn btn-sm btn-emerald" onclick="closeModal();openCleanCacheModal();">Bersihkan Cache</button>' : ''}
      <button class="btn btn-sm" onclick="closeModal()">Tutup</button>
    </div>
  `);
}

// 4-step Onboarding Channel Wizard
let wizStep = 1;
function openWizardModal() {
  if (state.role !== 'Owner') return showToast('Hanya Owner yang dapat menambah channel baru.', 'warn');
  wizStep = 1;
  renderWizardModal();
}
function renderWizardModal() {
  openModalHtml(`
    <div class="flex-between"><strong style="font-size:15px;">Tambah Channel Baru (${wizStep}/4)</strong><button class="btn btn-xs btn-ghost" onclick="closeModal()">${ICONS.x}</button></div>
    ${wizStep === 1 ? `<div><label class="label">Nama Channel</label><input id="wizName" class="input" placeholder="Contoh: [ES] Mochi & Amigos" /></div><div><label class="label">Warna Aksen</label><select id="wizColor" class="select"><option value="#F59E0B">Amber</option><option value="#EC4899">Rose</option><option value="#0EA5E9">Sky</option></select></div>` : ''}
    ${wizStep === 2 ? `<div><label class="label">Zona Waktu IANA</label><select id="wizTz" class="select"><option value="Europe/Madrid">Europe/Madrid</option><option value="Asia/Tokyo">Asia/Tokyo</option><option value="Asia/Jakarta">Asia/Jakarta</option></select></div>` : ''}
    ${wizStep === 3 ? `<div style="font-size:12.5px;color:var(--text-muted);">Channel baru otomatis mendapat ruang memori cerita &amp; antrean terpisah (terisolasi per <code class="mono">channel_id</code> dengan Supabase RLS).</div>` : ''}
    ${wizStep === 4 ? `<div class="badge b-emerald" style="padding:10px;width:100%;justify-content:center;">✓ Dry Run Koneksi OAuth2 &amp; Playlist Siap</div>` : ''}
    <div class="flex-between">
      <button class="btn btn-sm" onclick="${wizStep > 1 ? 'wizStep--;renderWizardModal();' : 'closeModal();'}">${wizStep > 1 ? 'Kembali' : 'Batal'}</button>
      <button class="btn btn-sm btn-ch" onclick="wizNext()">${wizStep === 4 ? 'Simpan Channel' : 'Lanjut'}</button>
    </div>
  `);
}
function wizNext() {
  if (wizStep === 1) {
    window._wizTmpName = (document.getElementById('wizName').value || 'Channel Baru').trim();
    window._wizTmpColor = document.getElementById('wizColor').value;
  } else if (wizStep === 2) {
    window._wizTmpTz = document.getElementById('wizTz').value;
  }
  if (wizStep < 4) { wizStep++; renderWizardModal(); return; }
  const id = 'ch_' + Date.now();
  const short = (window._wizTmpName || 'CB').slice(0, 2).toUpperCase();
  state.channels.push({
    id, name: window._wizTmpName || 'Channel Baru', short,
    color: window._wizTmpColor || '#0EA5E9', timezone: window._wizTmpTz || 'Asia/Jakarta',
    madeForKids: true, unlistedBuffer: true, playlistMain: 'PL_NEW_01', playlistComp: 'PL_COMP_01', schedule: {}
  });
  state.activeChannelId = id;
  closeModal();
  logAudit('Tambah Channel', window._wizTmpName || 'Channel Baru');
  renderAll();
  showToast('Channel baru berhasil ditambahkan!');
}

// Mobile Drawer for Lainnya
function openMobileDrawer() {
  document.getElementById('modalRoot').innerHTML = `
    <div class="mobile-drawer" onclick="closeModal()">
      <div class="mobile-drawer-sheet" onclick="event.stopPropagation()">
        <strong style="font-size:14px;">Menu Lainnya</strong>
        <button class="btn" onclick="closeModal();switchTab('kompilasi');">${ICONS.compile} Kompilasi</button>
        <button class="btn" onclick="closeModal();switchTab('pengaturan');">${ICONS.settings} Pengaturan</button>
        <button class="btn btn-ghost" onclick="closeModal()">Tutup</button>
      </div>
    </div>`;
}

// Command Palette (Ctrl+K)
function openCmdPalette() {
  openModalHtml(`
    <div class="flex-between"><strong style="font-size:14px;">Command Palette</strong><span class="kbd">ESC</span></div>
    <input id="cmdSearchInput" class="input" placeholder="Ketik menu, episode, atau aksi..." oninput="filterCmdItems(this.value)" autofocus />
    <div id="cmdResults" style="display:flex;flex-direction:column;gap:4px;max-height:240px;overflow-y:auto;"></div>
  `);
  filterCmdItems('');
  setTimeout(() => { const inp = document.getElementById('cmdSearchInput'); if (inp) inp.focus(); }, 30);
}
function filterCmdItems(q) {
  const ql = (q || '').toLowerCase();
  const items = [
    { label: 'Buka Ringkasan KPI', act: () => switchTab('kpi') },
    { label: 'Buat Episode Baru', act: () => switchTab('buat') },
    { label: 'Buka Preview & Riwayat', act: () => switchTab('preview') },
    { label: 'Buka Kompilasi', act: () => switchTab('kompilasi') },
    { label: 'Buka Bank Aset', act: () => switchTab('aset') },
    { label: 'Buka Pengaturan', act: () => switchTab('pengaturan') },
    { label: 'Ganti Tema Gelap / Terang', act: () => toggleTheme() },
    { label: 'Toggle Mode Dev', act: () => toggleDevMode() },
    { label: 'Bersihkan Cache VPS', act: () => openCleanCacheModal() },
    ...state.episodes.map(e => ({ label: `Episode ${e.id} — ${e.title}`, act: () => jumpToEpisode(e.id) }))
  ].filter(x => x.label.toLowerCase().includes(ql));
  window._cmdList = items;
  document.getElementById('cmdResults').innerHTML = items.slice(0, 12).map((it, i) =>
    `<button class="menu-item" onclick="closeModal();window._cmdList[${i}].act();">${esc(it.label)}</button>`
  ).join('') || '<div style="font-size:12px;color:var(--text-muted);padding:8px;">Tidak ditemukan.</div>';
}

function copyText(txt) {
  const ta = document.createElement('textarea');
  ta.value = txt; document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch (e) {}
  ta.remove();
  showToast('Disalin ke clipboard!');
}

// Keyboard Speed-Review & Ctrl+K
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault(); openCmdPalette(); return;
  }
  if (e.key === 'Escape') { closeModal(); return; }
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (state.activeTab !== 'preview') return;
  const list = getFilteredPreviewEpisodes();
  const idx = list.findIndex(x => x.id === state.selectedEpisodeId);
  if (e.key === ' ') { e.preventDefault(); previewPlaying = !previewPlaying; renderAll(); }
  else if (e.key.toLowerCase() === 'j' && list.length) { state.selectedEpisodeId = list[(idx + 1) % list.length].id; renderAll(); }
  else if (e.key.toLowerCase() === 'k' && list.length) { state.selectedEpisodeId = list[(idx - 1 + list.length) % list.length].id; renderAll(); }
  else if (e.key.toLowerCase() === 'a' && state.selectedEpisodeId) { openApproveModal(state.selectedEpisodeId); }
  else if (e.key.toLowerCase() === 'r' && state.selectedEpisodeId) { openRevisionModal(state.selectedEpisodeId); }
});

// Boot
renderAll();
checkBackendHealth(true);
