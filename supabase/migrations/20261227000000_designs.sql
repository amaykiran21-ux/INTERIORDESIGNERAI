-- Saved rooms. Each person can only ever see and change their own.
create table public.designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  -- Room, sizes, style, budget and chosen products. Checked again by the site when it is opened.
  brief jsonb not null check (jsonb_typeof(brief) = 'object' and pg_column_size(brief) < 16384),
  -- Files in the private "rooms" bucket, under a folder named after the owner.
  before_path text check (before_path like user_id::text || '/%'),
  after_path text check (after_path like user_id::text || '/%'),
  layout_check jsonb,
  created_at timestamptz not null default now()
);

create index designs_owner on public.designs (user_id, created_at desc);

alter table public.designs enable row level security;

revoke all on public.designs from anon, authenticated;
grant select, insert, delete on public.designs to authenticated;
grant all on public.designs to service_role;

create policy "Read your own rooms" on public.designs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Save your own rooms" on public.designs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Delete your own rooms" on public.designs
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Room photos and redesigns. Private: the site hands out links that expire.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rooms', 'rooms', false, 8388608, array['image/jpeg']);

create policy "Read your own pictures" on storage.objects
  for select to authenticated
  using (bucket_id = 'rooms' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Add your own pictures" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'rooms' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Delete your own pictures" on storage.objects
  for delete to authenticated
  using (bucket_id = 'rooms' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Every AI redesign costs money, so count them. Only the server can touch this.
create table public.design_usage (
  id bigint generated always as identity primary key,
  -- A keyed hash of the visitor's address or account, never the address itself.
  visitor text not null,
  made_at timestamptz not null default now()
);

create index design_usage_time on public.design_usage (made_at);

alter table public.design_usage enable row level security;
revoke all on public.design_usage from anon, authenticated;

-- Takes one redesign from the allowance. Returns false when the visitor or the whole site has run out.
create function public.take_design_slot(p_visitor text, p_per_hour int, p_site_per_day int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- One at a time, so two requests can't both take the last slot.
  perform pg_advisory_xact_lock(hashtext('take_design_slot'));
  delete from public.design_usage where made_at < now() - interval '1 day';
  if (select count(*) from public.design_usage) >= p_site_per_day then
    return false;
  end if;
  if (select count(*) from public.design_usage
      where visitor = p_visitor and made_at > now() - interval '1 hour') >= p_per_hour then
    return false;
  end if;
  insert into public.design_usage (visitor) values (p_visitor);
  return true;
end;
$$;

revoke all on function public.take_design_slot(text, int, int) from public, anon, authenticated;
grant execute on function public.take_design_slot(text, int, int) to service_role;
