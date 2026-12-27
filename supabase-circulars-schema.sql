-- BankStatsNepal: No-Login Circular Discussion Forum Schema (Supabase / Postgres)
-- Run this once in your Supabase SQL Editor, then paste your Project URL
-- and anon public key into FORUM_CONFIG inside js/app.js.

create table if not exists public.circular_comments (
  id uuid primary key default gen_random_uuid(),
  circular_slug text not null check (char_length(trim(circular_slug)) between 2 and 160),
  parent_id uuid references public.circular_comments(id) on delete cascade,
  author_name text not null default 'Anonymous' check (char_length(trim(author_name)) between 1 and 40),
  body text not null check (
    char_length(trim(body)) between 2 and 1000
    and body !~* 'https?://'
  ),
  upvotes integer not null default 0 check (upvotes >= 0),
  downvotes integer not null default 0 check (downvotes >= 0),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_circular_comments_slug_created
  on public.circular_comments (circular_slug, created_at desc);

create index if not exists idx_circular_comments_parent
  on public.circular_comments (parent_id);

create table if not exists public.circular_votes (
  comment_id uuid not null references public.circular_comments(id) on delete cascade,
  voter_token text not null check (char_length(trim(voter_token)) between 8 and 80),
  vote smallint not null check (vote in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (comment_id, voter_token)
);

-- Enable Row-Level Security
alter table public.circular_comments enable row level security;
alter table public.circular_votes enable row level security;
grant select, insert on public.circular_comments to anon, authenticated;

-- Public can read visible comments and insert new comments (never update/delete existing rows directly)
drop policy if exists "Public read visible comments" on public.circular_comments;
create policy "Public read visible comments"
  on public.circular_comments for select
  using (is_hidden = false);

drop policy if exists "Public insert comments" on public.circular_comments;
create policy "Public insert comments"
  on public.circular_comments for insert
  with check (is_hidden = false and upvotes = 0 and downvotes = 0);

-- Votes are managed strictly through cast_circular_vote RPC
revoke all on public.circular_votes from anon, authenticated;

create or replace function public.cast_circular_vote(
  p_comment_id uuid,
  p_voter_token text,
  p_vote smallint
)
returns table (
  upvotes integer,
  downvotes integer,
  user_vote smallint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token text := trim(coalesce(p_voter_token, ''));
  v_up integer;
  v_down integer;
  v_user smallint := 0;
begin
  if char_length(v_token) < 8 or char_length(v_token) > 80 then
    raise exception 'Invalid voter token';
  end if;

  if p_vote not in (-1, 0, 1) then
    raise exception 'Vote must be -1, 0, or 1';
  end if;

  if not exists (select 1 from public.circular_comments where id = p_comment_id and is_hidden = false) then
    raise exception 'Comment not found';
  end if;

  if p_vote = 0 then
    delete from public.circular_votes
    where comment_id = p_comment_id and voter_token = v_token;
    v_user := 0;
  else
    insert into public.circular_votes (comment_id, voter_token, vote)
    values (p_comment_id, v_token, p_vote)
    on conflict (comment_id, voter_token)
    do update set vote = excluded.vote, created_at = now();
    v_user := p_vote;
  end if;

  select
    coalesce(sum(case when vote = 1 then 1 else 0 end), 0)::integer,
    coalesce(sum(case when vote = -1 then 1 else 0 end), 0)::integer
  into v_up, v_down
  from public.circular_votes
  where comment_id = p_comment_id;

  update public.circular_comments
  set upvotes = v_up, downvotes = v_down
  where id = p_comment_id;

  return query select v_up, v_down, v_user;
end;
$$;

grant execute on function public.cast_circular_vote(uuid, text, smallint) to anon, authenticated;
