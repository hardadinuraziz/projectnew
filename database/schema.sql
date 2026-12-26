-- KartunStudio — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Isolasi ketat per channel_id, RBAC (Owner, Operator, Desainer), dan 6 Kontrak Delta Final.

create type user_role as enum ('Owner', 'Operator', 'Desainer');

create type episode_state as enum (
  'DRAFT',
  'SCRIPTING',
  'ASSET_CHECK',
  'TTS_AUDIO',
  'LIPSYNC_ALIGN',
  'AUDIO_GATE',
  'RENDER_PROXY',
  'PENDING_REVIEW',
  'APPROVED_GRACE',
  'RENDER_MASTER',
  'UPLOADING',
  'SCHEDULED',
  'PUBLISHED',
  'FAILED_RETRYABLE',
  'FAILED_FATAL',
  'PAUSED_DISK',
  'REJECTED',
  'CANCELLED_GRACE'
);

create type asset_status as enum ('READY', 'AUTO_DRAFT', 'WISHLIST', 'ARCHIVED');

-- 1. Channels
create table if not exists channels (
  id text primary key,
  name text not null,
  short_code text not null,
  accent_color text default '#10B981',
  timezone_iana text not null default 'Asia/Jakarta',
  made_for_kids boolean not null default true,
  unlisted_buffer boolean not null default true,
  playlist_main_id text,
  playlist_comp_id text,
  youtube_oauth_encrypted bytea, -- Encrypted OAuth2 token
  created_at timestamptz not null default now()
);

-- 2. Channel Memberships (RBAC)
create table if not exists channel_members (
  user_id uuid not null,
  channel_id text not null references channels(id) on delete cascade,
  role user_role not null default 'Operator',
  primary key (user_id, channel_id)
);

-- 3. Episodes
create table if not exists episodes (
  id text primary key,
  channel_id text not null references channels(id) on delete cascade,
  title text not null,
  mode text not null check (mode in ('Tanpa Dialog', 'Dialog + Lip-Sync')),
  ratio text not null check (ratio in ('9:16', '16:9')),
  duration_sec integer not null default 45,
  story_type text not null default 'Baru',
  state episode_state not null default 'DRAFT',
  grace_until timestamptz, -- Delta 1: UTC 3-minute grace period
  idempotency_key text unique not null,
  resumable_upload_uri text,
  youtube_video_id text,
  is_final boolean not null default false,
  used_in_compilation boolean not null default false,
  reroll_count integer not null default 0 check (reroll_count <= 3),
  cost_usd numeric(10,4) not null default 0,
  char_asset_version text,
  vocal_vol integer not null default 100,
  bgm_vol integer not null default 35,
  sfx_vol integer not null default 80,
  auto_ducking boolean not null default true,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Episode Segments (Audio-First & Viseme JSON)
create table if not exists episode_segments (
  id uuid primary key default gen_random_uuid(),
  episode_id text not null references episodes(id) on delete cascade,
  channel_id text not null references channels(id) on delete cascade,
  segment_index integer not null,
  speaker text not null,
  voice_id text not null,
  dialogue_text text not null,
  emotion text default 'netral',
  reaction_sfx text,
  viseme_json jsonb not null default '[]'::jsonb,
  audio_r2_key text,
  duration_ms integer not null default 0,
  unique (episode_id, segment_index)
);

-- 5. Bank Aset (2-Tier R2 + Content ID Block + Versioning)
create table if not exists assets (
  id text primary key,
  channel_id text references channels(id) on delete cascade, -- NULL = Lintas Channel
  name text not null,
  category text not null check (category in ('KARAKTER', 'BGM', 'SFX', 'REACTION_SFX', 'LATAR', 'PROPERTI', 'CLIP_3D')),
  version text not null default 'v1',
  r2_tier text not null default 'PERMANENT' check (r2_tier in ('PERMANENT', 'SCRATCH')),
  r2_key text,
  license_info text,
  blocked_cid boolean not null default false, -- Delta 3: enforced in render/mix worker
  usage_count integer not null default 0,
  cooldown_until timestamptz,
  status asset_status not null default 'READY',
  created_at timestamptz not null default now()
);

-- 6. Episode <-> Asset Mapping (Delta 5: Idempotent Write-Back per job_id)
create table if not exists episode_assets (
  job_id text not null,
  episode_id text not null references episodes(id) on delete cascade,
  asset_id text not null references assets(id) on delete cascade,
  channel_id text not null references channels(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (job_id, episode_id, asset_id)
);

-- 7. Structured Audit Logs (Delta 6)
create table if not exists audit_logs (
  id bigserial primary key,
  actor text not null,
  source text not null default 'Web',
  channel_id text references channels(id) on delete set null,
  action text not null,
  detail jsonb not null default '{}'::jsonb,
  ts timestamptz not null default now()
);

-- ================= ROW LEVEL SECURITY (RLS) =================
alter table channels enable row level security;
alter table episodes enable row level security;
alter table episode_segments enable row level security;
alter table assets enable row level security;
alter table episode_assets enable row level security;
alter table audit_logs enable row level security;

create policy "channel_isolation_episodes" on episodes
  using (exists (
    select 1 from channel_members cm
    where cm.channel_id = episodes.channel_id and cm.user_id = auth.uid()
  ));

create policy "channel_isolation_segments" on episode_segments
  using (exists (
    select 1 from channel_members cm
    where cm.channel_id = episode_segments.channel_id and cm.user_id = auth.uid()
  ));

create policy "channel_isolation_assets" on assets
  using (
    assets.channel_id is null or exists (
      select 1 from channel_members cm
      where cm.channel_id = assets.channel_id and cm.user_id = auth.uid()
    )
  );

create policy "channel_isolation_audit" on audit_logs
  using (exists (
    select 1 from channel_members cm
    where cm.channel_id = audit_logs.channel_id and cm.user_id = auth.uid()
  ));
