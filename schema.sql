-- 내 서재: Supabase(Postgres) 구조
-- 기록은 쓴 사람만 보고, 쓰고, 고치고, 지울 수 있다(행 수준 보안, RLS).
-- 로그인하지 않은 사용자(anon)는 기록 표에 아무 권한이 없다.

create table public.entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('book', 'movie')),
  title      text not null check (char_length(btrim(title)) between 1 and 200),
  done_on    date not null default current_date,
  rating     smallint not null check (rating between 1 and 5),
  review     text check (review is null or char_length(review) <= 300),
  quote      text check (quote is null or char_length(quote) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.entries is '독서·영화 기록. 각 행은 작성한 사용자만 보고 고칠 수 있다.';

create index entries_user_done_idx on public.entries (user_id, done_on desc);

alter table public.entries enable row level security;

revoke all on public.entries from anon;
grant select, insert, update, delete on public.entries to authenticated;

create policy "본인 기록 보기" on public.entries
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "본인 기록 추가" on public.entries
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "본인 기록 수정" on public.entries
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "본인 기록 삭제" on public.entries
  for delete to authenticated using ((select auth.uid()) = user_id);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger entries_touch_updated_at
  before update on public.entries
  for each row execute function public.touch_updated_at();

-- 하루 한 번 Vercel 크론이 불러 프로젝트가 잠들지 않게 하는 함수.
-- 어떤 표도 읽지 않고 데이터베이스 시각만 돌려준다.
create or replace function public.keepalive()
returns timestamptz
language sql
stable
security invoker
set search_path = ''
as $$ select now() $$;

revoke all on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated;
