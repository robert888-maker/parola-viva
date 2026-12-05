create table if not exists pv_progress (
  user_id text primary key,
  data text not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists pv_quiz (
  user_id text primary key,
  data text not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists pv_lettori (
  user_id text primary key,
  data text not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists pv_groups (
  id text primary key,
  name text not null,
  created_by text not null,
  created_at timestamptz not null default now()
);

create table if not exists pv_group_members (
  group_id text not null references pv_groups (id) on delete cascade,
  user_id text not null,
  display_name text not null,
  color text not null default '#2c4a6e',
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists pv_group_members_user_idx on pv_group_members (user_id);

create table if not exists pv_blocks (
  email text primary key,
  message text not null default 'Questo account è stato bloccato',
  created_at timestamptz not null default now()
);

create table if not exists pv_done (
  user_id text not null,
  kind text not null,
  item_id text not null,
  finished_at timestamptz not null default now(),
  primary key (user_id, kind, item_id)
);
