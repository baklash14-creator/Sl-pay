create extension if not exists pgcrypto with schema extensions;
create table public.profiles(id uuid primary key references auth.users(id) on delete cascade, phone text not null unique check (phone ~ '^0[0-9]{8}$'), name text not null check (char_length(name) between 3 and 40), email text unique, alias text unique, balance bigint not null default 0 check (balance >= 0), frozen boolean not null default false, card_off boolean not null default false, is_admin boolean not null default false, ref_code text not null unique, created_at timestamptz not null default now());
create table public.secrets(user_id uuid primary key references public.profiles(id) on delete cascade, pin_hash text not null, recovery_hash text not null, fails int not null default 0, locked_until timestamptz);
create table public.transactions(id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, kind text not null, title text not null, amount bigint not null check (amount > 0), fee bigint not null default 0 check (fee >= 0), created_at timestamptz not null default clock_timestamp());
create index on public.transactions(user_id, created_at desc);
create table public.notifications(id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, msg text not null, read boolean not null default false, created_at timestamptz not null default clock_timestamp());
create index on public.notifications(user_id, created_at desc);
create table public.goals(id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, name text not null check (char_length(name) between 1 and 30), target bigint not null check (target >= 100), saved bigint not null default 0 check (saved >= 0), created_at timestamptz not null default now());
create index on public.goals(user_id);
create table public.money_requests(id uuid primary key default gen_random_uuid(), from_user uuid not null references public.profiles(id) on delete cascade, to_user uuid not null references public.profiles(id) on delete cascade, amount bigint not null check (amount between 100 and 500000), note text not null default '', created_at timestamptz not null default now());
create index on public.money_requests(to_user);
create index on public.money_requests(from_user);
create table public.osusu_groups(id uuid primary key default gen_random_uuid(), name text not null check (char_length(name) between 3 and 30), code text not null unique, owner uuid references public.profiles(id) on delete set null, amount bigint not null check (amount between 100 and 500000), round int not null default 0, pot bigint not null default 0, status text not null default 'open' check (status in ('open','running','done')), created_at timestamptz not null default now());
create index on public.osusu_groups(owner);
create table public.osusu_members(group_id uuid not null references public.osusu_groups(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade, position int not null, paid_round int not null default 0, joined_at timestamptz not null default now(), primary key (group_id, user_id));
create index on public.osusu_members(user_id);
create table public.contact_messages(id uuid primary key default gen_random_uuid(), name text not null check (char_length(name) between 2 and 60), contact text not null check (char_length(contact) between 5 and 80), message text not null check (char_length(message) between 5 and 1000), created_at timestamptz not null default now());
-- No policies on purpose: the browser can only go through server functions.
alter table public.profiles enable row level security;
alter table public.secrets enable row level security;
alter table public.transactions enable row level security;
alter table public.notifications enable row level security;
alter table public.goals enable row level security;
alter table public.money_requests enable row level security;
alter table public.osusu_groups enable row level security;
alter table public.osusu_members enable row level security;
alter table public.contact_messages enable row level security;
revoke all on all tables in schema public from anon, authenticated;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create function private.le(c bigint) returns text language sql immutable set search_path='' as $$ select 'NLe ' || to_char(c/100.0, 'FM999,999,999,990.00') $$;
create function private.note(u uuid, m text) returns void language sql set search_path='' as $$ insert into public.notifications(user_id,msg) values (u,m) $$;
create function private.rec(u uuid, k text, t text, a bigint, f bigint default 0) returns void language sql set search_path='' as $$ insert into public.transactions(user_id,kind,title,amount,fee) values (u,k,t,a,f) $$;
create function private.code(n int) returns text language sql volatile set search_path='' as $$ select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(extensions.gen_random_bytes(1),0) % 32), 1), '') from generate_series(1,n) $$;
create function private.check_pin(u uuid, pin text) returns text language plpgsql set search_path='' as $$
declare s public.secrets;
begin
  select * into s from public.secrets where user_id=u for update;
  if s.locked_until > now() then return 'Too many wrong PINs. Try again in 15 minutes.'; end if;
  if pin is not null and s.pin_hash = extensions.crypt(pin, s.pin_hash) then
    update public.secrets set fails=0, locked_until=null where user_id=u; return null;
  end if;
  update public.secrets set fails = case when fails>=4 then 0 else fails+1 end, locked_until = case when fails>=4 then now()+interval '15 minutes' end where user_id=u;
  return 'Wrong PIN. Try again';
end $$;
create function public.slp_create_profile(uid uuid, p_name text, p_phone text, p_email text, p_alias text, p_pin text, p_ref text) returns text language plpgsql security definer set search_path='' as $$
declare friend public.profiles; recovery text := private.code(10);
begin
  insert into public.profiles(id,phone,name,email,alias,balance,ref_code) values (uid,p_phone,p_name,nullif(p_email,''),nullif(p_alias,''),100000,'SL'||private.code(6));
  insert into public.secrets(user_id,pin_hash,recovery_hash) values (uid, extensions.crypt(p_pin, extensions.gen_salt('bf')), extensions.crypt(recovery, extensions.gen_salt('bf')));
  perform private.rec(uid,'in','Welcome bonus',100000);
  perform private.note(uid,'Welcome to SL Pay. You got NLe 1,000.00 practice money.');
  if coalesce(p_ref,'')<>'' then
    select * into friend from public.profiles where ref_code=upper(p_ref) and id<>uid for update;
    if found then
      update public.profiles set balance=balance+500 where id in (uid,friend.id);
      perform private.rec(uid,'in','Referral bonus',500);
      perform private.rec(friend.id,'in','Referral: '||p_name,500);
      perform private.note(friend.id,p_name||' joined with your code. You got NLe 5.00.');
    end if;
  end if;
  return recovery;
end $$;
create function public.slp_check_recovery(p_phone text, p_code text) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid; s public.secrets;
begin
  select id into u from public.profiles where phone=p_phone;
  if u is null then return null; end if;
  select * into s from public.secrets where user_id=u for update;
  if s.locked_until > now() then return null; end if;
  if s.recovery_hash = extensions.crypt(upper(p_code), s.recovery_hash) then
    update public.secrets set fails=0, locked_until=null where user_id=u; return u;
  end if;
  update public.secrets set fails = case when fails>=4 then 0 else fails+1 end, locked_until = case when fails>=4 then now()+interval '15 minutes' end where user_id=u;
  return null;
end $$;
create function public.slp_login_phone(p_ident text) returns text language sql security definer set search_path='' as $$ select phone from public.profiles where email=lower(p_ident) or alias=lower(ltrim(p_ident,'@')) limit 1 $$;
create function public.slp_contact(p_name text, p_contact text, p_message text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if p_name is null or p_contact is null or p_message is null or char_length(trim(p_name)) not between 2 and 60 or char_length(trim(p_contact)) not between 5 and 80 or char_length(trim(p_message)) not between 5 and 1000 then
    return jsonb_build_object('error','Fill in your name, a phone or email, and a message.'); end if;
  if (select count(*) from public.contact_messages where created_at > now()-interval '1 hour') >= 40 then
    return jsonb_build_object('error','Too many messages right now. Try again later.'); end if;
  insert into public.contact_messages(name,contact,message) values (trim(p_name),trim(p_contact),trim(p_message));
  return '{}'::jsonb;
end $$;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.slp_contact(text,text,text) to anon, authenticated;
grant execute on function public.slp_create_profile(uuid,text,text,text,text,text,text), public.slp_check_recovery(text,text), public.slp_login_phone(text) to service_role;
