-- BankStatsNepal: No-Login Game Leaderboard Schema (Supabase / Postgres)
-- Run this once in your Supabase SQL Editor, then paste your Project URL
-- and anon public key into GAME_LEADERBOARD_CONFIG inside game/index.html.

create table if not exists public.game_scores (
  id uuid primary key default gen_random_uuid(),
  game text not null default 'logo-recognizer' check (game in ('logo-recognizer')),
  nickname text not null check (
    char_length(trim(nickname)) between 2 and 24
    and nickname !~* 'https?://'
  ),
  score integer not null check (score >= 0 and score <= 25000),
  best_streak integer not null default 0 check (best_streak >= 0 and best_streak <= 150),
  rounds_correct integer not null default 0 check (rounds_correct >= 0 and rounds_correct <= 150),
  created_at timestamptz not null default now()
);

create index if not exists idx_game_scores_leaderboard
  on public.game_scores (game, score desc, created_at asc);

alter table public.game_scores enable row level security;
grant select, insert on public.game_scores to anon, authenticated;

-- Public can read Top scores and insert new valid scores (never update/delete existing scores)
drop policy if exists "Public read game scores" on public.game_scores;
create policy "Public read game scores"
  on public.game_scores for select
  using (true);

drop policy if exists "Public insert game scores" on public.game_scores;
create policy "Public insert game scores"
  on public.game_scores for insert
  with check (
    game = 'logo-recognizer'
    and score >= 0
    and score <= 25000
    and best_streak >= 0
    and rounds_correct >= 0
  );
