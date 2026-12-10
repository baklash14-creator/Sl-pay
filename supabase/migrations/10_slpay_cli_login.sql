-- Terminal login by browser approval (like "gh auth login").
-- The terminal asks for a code, the school owner approves it in the SL Pay website with their PIN, and the terminal
-- then collects its own API key (labelled "Terminal ...") exactly once. The key is minted at collection time and
-- is never stored in readable form; only its hash is, like every other key.

create table public.cli_logins(
  id uuid primary key default gen_random_uuid(),
  device_hash text not null unique,                  -- sha256 of the secret the terminal holds
  user_code text not null unique,                    -- shown in the terminal and on the website, like ABCD-2345
  status text not null default 'pending' check (status in ('pending','approved','denied','used')),
  school_id uuid references public.schools(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '10 minutes');
alter table public.cli_logins enable row level security;
revoke all on public.cli_logins from anon, authenticated;

-- terminal -> server (no login yet). Limited to 30 new codes a minute across the whole system.
create function public.slp_cli_start(p_user_code text, p_device_hash text) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  delete from public.cli_logins where created_at < now() - interval '1 day';
  if (select count(*) from public.cli_logins where created_at > now() - interval '1 minute') >= 30 then
    return jsonb_build_object('error','Too many sign-in attempts. Wait a minute and try again.','status',429); end if;
  insert into public.cli_logins(user_code,device_hash) values (upper(p_user_code), p_device_hash);
  return '{}'::jsonb;
end $$;

-- website: show the school owner what is asking
create function public.slp_cli_lookup(uid uuid, p_code text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c public.cli_logins; s public.schools;
begin
  select * into s from public.schools where owner=uid;
  if not found then return jsonb_build_object('error','Register your school in Settings > School payments first.'); end if;
  select * into c from public.cli_logins where user_code=upper(trim(coalesce(p_code,'')));
  if not found or c.expires_at < now() then return jsonb_build_object('error','That code is wrong or has expired. Run login again in the terminal.'); end if;
  if c.status <> 'pending' then return jsonb_build_object('error','That code was already used.'); end if;
  return jsonb_build_object('school', s.name, 'code', c.user_code);
end $$;

-- website: the owner allows or denies, with their PIN
create function public.slp_cli_decide(uid uuid, p_code text, p_pin text, p_allow boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c public.cli_logins; s public.schools; err text;
begin
  select * into s from public.schools where owner=uid;
  if not found then return jsonb_build_object('error','Register your school first.'); end if;
  select * into c from public.cli_logins where user_code=upper(trim(coalesce(p_code,''))) for update;
  if not found or c.expires_at < now() then return jsonb_build_object('error','That code is wrong or has expired. Run login again in the terminal.'); end if;
  if c.status <> 'pending' then return jsonb_build_object('error','That code was already used.'); end if;
  err := private.check_pin(uid, p_pin);
  if err is not null then return jsonb_build_object('error', err); end if;
  update public.cli_logins set status = case when p_allow then 'approved' else 'denied' end, school_id = s.id where id=c.id;
  return '{}'::jsonb;
end $$;

-- terminal polls with its secret. On approval it receives a new key, once.
create function public.slp_cli_poll(p_device_hash text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c public.cli_logins; k text; n int;
begin
  select * into c from public.cli_logins where device_hash=p_device_hash for update;
  if not found then return jsonb_build_object('status','expired'); end if;
  if c.status='denied' then return jsonb_build_object('status','denied'); end if;
  if c.status='used' then return jsonb_build_object('status','expired'); end if;
  if c.expires_at < now() then return jsonb_build_object('status','expired'); end if;
  if c.status='pending' then return jsonb_build_object('status','pending'); end if;
  -- approved: make room if the school already has 5 keys by retiring its oldest terminal key
  select count(*) into n from public.school_keys where school_id=c.school_id and revoked_at is null;
  if n >= 5 then
    update public.school_keys set revoked_at=now() where id=(select id from public.school_keys
      where school_id=c.school_id and revoked_at is null and label like 'Terminal%' order by created_at limit 1);
    select count(*) into n from public.school_keys where school_id=c.school_id and revoked_at is null;
    if n >= 5 then return jsonb_build_object('status','error','error','You have 5 active API keys. Revoke one in the app, then run login again.'); end if;
  end if;
  k := 'slp_live_' || encode(extensions.gen_random_bytes(24),'hex');
  insert into public.school_keys(school_id,label,hint,key_hash)
    values (c.school_id, 'Terminal '||to_char(now(),'DD Mon HH24:MI'), right(k,4), encode(extensions.digest(k,'sha256'),'hex'));
  update public.cli_logins set status='used' where id=c.id;
  return jsonb_build_object('status','approved','key',k);
end $$;

revoke execute on function public.slp_cli_start(text,text), public.slp_cli_lookup(uuid,text),
  public.slp_cli_decide(uuid,text,text,boolean), public.slp_cli_poll(text) from public, anon, authenticated;
grant execute on function public.slp_cli_start(text,text), public.slp_cli_lookup(uuid,text),
  public.slp_cli_decide(uuid,text,text,boolean), public.slp_cli_poll(text) to service_role;
