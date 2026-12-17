-- Phone notifications (Web Push): devices that said yes, and a trigger that calls the push function for every new notification.
create table public.push_subs(endpoint text primary key, user_id uuid not null references public.profiles(id) on delete cascade, p256dh text not null, auth text not null, created_at timestamptz not null default now());
create index on public.push_subs(user_id);
create table public.push_keys(id int primary key check (id=1), public_key text not null, private_key text not null);
create table public.push_sent(note_id uuid primary key references public.notifications(id) on delete cascade);
alter table public.push_subs enable row level security;
alter table public.push_keys enable row level security;
alter table public.push_sent enable row level security;
revoke all on public.push_subs, public.push_keys, public.push_sent from anon, authenticated;
grant all on public.push_subs, public.push_keys, public.push_sent to service_role;

create function public.slp_push_save(p_endpoint text, p_p256dh text, p_auth text) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if not exists(select 1 from public.profiles where id=uid) then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  -- only the real browser push services, so the server can never be made to call another address
  if p_endpoint is null or char_length(p_endpoint) > 1000
     or p_endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/'
     or coalesce(p_p256dh,'') !~ '^[A-Za-z0-9_-]{80,100}$' or coalesce(p_auth,'') !~ '^[A-Za-z0-9_-]{16,40}$' then
    return jsonb_build_object('error','This phone cannot get notifications.'); end if;
  insert into public.push_subs(endpoint,user_id,p256dh,auth) values (p_endpoint,uid,p_p256dh,p_auth)
    on conflict (endpoint) do update set user_id=excluded.user_id, p256dh=excluded.p256dh, auth=excluded.auth;
  delete from public.push_subs where user_id=uid and endpoint not in
    (select endpoint from public.push_subs where user_id=uid order by (endpoint=p_endpoint) desc, created_at desc limit 10);
  return jsonb_build_object('ok',true);
end $$;

create function public.slp_push_remove(p_endpoint text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
  delete from public.push_subs where endpoint=p_endpoint and user_id=auth.uid();
  return jsonb_build_object('ok',true);
end $$;
revoke execute on function public.slp_push_save(text,text,text), public.slp_push_remove(text) from public, anon;
grant execute on function public.slp_push_save(text,text,text), public.slp_push_remove(text) to authenticated;

create function private.note_push() returns trigger language plpgsql security definer set search_path='' as $$
begin
  -- Never block or undo a payment because a phone notification could not be queued.
  begin
    if exists(select 1 from public.push_subs where user_id=new.user_id) then
      perform net.http_post(
        url := 'https://iorqovtgrpqfsoramdfo.supabase.co/functions/v1/push',
        headers := '{"Content-Type":"application/json"}'::jsonb,
        body := jsonb_build_object('id', new.id),
        timeout_milliseconds := 5000);
    end if;
  exception when others then
    null;
  end;
  return new;
end $$;
create trigger note_push_after_insert after insert on public.notifications for each row execute function private.note_push();
