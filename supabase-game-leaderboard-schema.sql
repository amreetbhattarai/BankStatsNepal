-- BankStatsNepal: No-Login Game Leaderboard Schema (1 best score per player token)
-- Run this once in your Supabase SQL Editor.

create table if not exists public.game_scores (
  id uuid primary key default gen_random_uuid(),
  game text not null default 'logo-recognizer' check (game in ('logo-recognizer')),
  player_token text,
  nickname text not null check (
    char_length(trim(nickname)) between 2 and 24
    and nickname !~* 'https?://'
  ),
  score integer not null check (score >= 0 and score <= 25000),
  best_streak integer not null default 0 check (best_streak >= 0 and best_streak <= 150),
  rounds_correct integer not null default 0 check (rounds_correct >= 0 and rounds_correct <= 150),
  created_at timestamptz not null default now()
);

alter table public.game_scores add column if not exists player_token text;

create unique index if not exists idx_game_scores_one_per_token
  on public.game_scores (game, player_token)
  where player_token is not null;

create index if not exists idx_game_scores_leaderboard
  on public.game_scores (game, score desc, created_at asc);

alter table public.game_scores enable row level security;
grant select on public.game_scores to anon, authenticated;

drop policy if exists "Public read game scores" on public.game_scores;
create policy "Public read game scores"
  on public.game_scores for select
  using (true);

create or replace function public.submit_game_score(
  p_game text,
  p_player_token text,
  p_nickname text,
  p_score integer,
  p_best_streak integer,
  p_rounds_correct integer
)
returns table (
  global_rank integer,
  saved_score integer,
  is_new_best boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tok text := trim(coalesce(p_player_token, ''));
  v_nick text := left(trim(coalesce(p_nickname, '')), 24);
  v_prev integer;
  v_saved integer;
  v_best boolean := false;
  v_rank integer;
begin
  if p_game <> 'logo-recognizer' then
    raise exception 'Invalid game';
  end if;
  if char_length(v_tok) < 8 or char_length(v_tok) > 80 then
    raise exception 'Invalid player token';
  end if;
  if char_length(v_nick) < 2 or v_nick ~* 'https?://' then
    raise exception 'Invalid nickname';
  end if;
  if p_score < 0 or p_score > 25000 then
    raise exception 'Invalid score';
  end if;

  select score into v_prev
  from public.game_scores
  where game = p_game and player_token = v_tok;

  if v_prev is null then
    insert into public.game_scores (game, player_token, nickname, score, best_streak, rounds_correct)
    values (p_game, v_tok, v_nick, p_score, greatest(0, p_best_streak), greatest(0, p_rounds_correct));
    v_saved := p_score;
    v_best := true;
  elsif p_score > v_prev then
    update public.game_scores
    set nickname = v_nick,
        score = p_score,
        best_streak = greatest(0, p_best_streak),
        rounds_correct = greatest(0, p_rounds_correct),
        created_at = now()
    where game = p_game and player_token = v_tok;
    v_saved := p_score;
    v_best := true;
  else
    update public.game_scores
    set nickname = v_nick
    where game = p_game and player_token = v_tok;
    v_saved := v_prev;
    v_best := false;
  end if;

  select count(*)::integer + 1 into v_rank
  from public.game_scores
  where game = p_game and score > v_saved;

  return query select v_rank, v_saved, v_best;
end;
$$;

grant execute on function public.submit_game_score(text, text, text, integer, integer, integer) to anon, authenticated;
