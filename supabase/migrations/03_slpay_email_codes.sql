drop function public.slp_create_profile(uuid,text,text,text,text,text,text);
drop function public.slp_check_recovery(text,text);
drop function public.slp_login_phone(text);
alter table public.secrets drop column recovery_hash, add column pw_fails int not null default 0, add column pw_locked_until timestamptz;
alter table public.profiles add column email_verified boolean not null default false;
create table public.email_codes(user_id uuid not null references public.profiles(id) on delete cascade, purpose text not null check (purpose in ('password','pin','verify')), code_hash text not null, expires_at timestamptz not null, tries int not null default 0, primary key (user_id,purpose));
create table public.email_log(user_id uuid not null references public.profiles(id) on delete cascade, sent_at timestamptz not null default now());
create index on public.email_log(user_id, sent_at);
create index on public.email_log(sent_at);
alter table public.email_codes enable row level security;
alter table public.email_log enable row level security;
revoke all on public.email_codes, public.email_log from anon, authenticated;

create function public.slp_create_profile(uid uuid, p_name text, p_phone text, p_email text, p_alias text, p_pin text) returns void language plpgsql security definer set search_path='' as $$
begin
  insert into public.profiles(id,phone,name,email,alias,ref_code) values (uid,p_phone,p_name,nullif(p_email,''),nullif(p_alias,''),'SL'||private.code(6));
  insert into public.secrets(user_id,pin_hash) values (uid, extensions.crypt(p_pin, extensions.gen_salt('bf')));
  perform private.note(uid,'Welcome to SL Pay.');
end $$;

-- Which account does a phone number, email or alias belong to?
create function public.slp_find(p_ident text) returns table(id uuid, auth_email text, email text, name text) language sql security definer set search_path='' as $$
  select p.id, u.email::text, p.email, p.name from public.profiles p join auth.users u on u.id=p.id
  where p.phone=p_ident or p.email=lower(p_ident) or p.alias=lower(ltrim(p_ident,'@')) limit 1 $$;

create function public.slp_taken(p_phone text, p_email text, p_alias text) returns text language sql security definer set search_path='' as $$
  select case when exists(select 1 from public.profiles where phone=p_phone) then 'This number already has an account. Sign in instead.'
    when p_email<>'' and exists(select 1 from public.profiles where email=p_email) then 'That email is already used.'
    when p_alias<>'' and exists(select 1 from public.profiles where alias=p_alias) then 'That alias is taken.'
    when (select count(*) from public.profiles where created_at > now()-interval '1 hour') >= 100 then 'Too many new accounts right now. Try again later.' end $$;

create function public.slp_pw_locked(uid uuid) returns boolean language sql security definer set search_path='' as $$
  select coalesce((select pw_locked_until > now() from public.secrets where user_id=uid), false) $$;
create function public.slp_pw_result(uid uuid, ok boolean) returns void language sql security definer set search_path='' as $$
  update public.secrets set pw_fails = case when ok or pw_fails>=7 then 0 else pw_fails+1 end,
    pw_locked_until = case when not ok and pw_fails>=7 then now()+interval '15 minutes' end where user_id=uid $$;

-- New 6-digit code, or null when this account has asked too often.
create function public.slp_make_code(uid uuid, p_purpose text) returns text language plpgsql security definer set search_path='' as $$
declare c text; b bytea := extensions.gen_random_bytes(4);
begin
  perform 1 from public.secrets where user_id=uid for update;
  delete from public.email_log where sent_at < now()-interval '1 day';
  if exists(select 1 from public.email_log where user_id=uid and sent_at>now()-interval '1 minute')
     or (select count(*) from public.email_log where user_id=uid and sent_at>now()-interval '1 hour') >= 5
     or (select count(*) from public.email_log) >= 250 then return null; end if;
  c := lpad((((get_byte(b,0)::bigint<<24) + (get_byte(b,1)<<16) + (get_byte(b,2)<<8) + get_byte(b,3)) % 1000000)::text, 6, '0');
  insert into public.email_codes(user_id,purpose,code_hash,expires_at) values (uid,p_purpose,extensions.crypt(c, extensions.gen_salt('bf')), now()+interval '10 minutes')
    on conflict (user_id,purpose) do update set code_hash=excluded.code_hash, expires_at=excluded.expires_at, tries=0;
  insert into public.email_log(user_id) values (uid);
  return c;
end $$;

create function public.slp_use_code(uid uuid, p_purpose text, p_code text) returns boolean language plpgsql security definer set search_path='' as $$
declare r public.email_codes;
begin
  select * into r from public.email_codes where user_id=uid and purpose=p_purpose for update;
  if not found or r.expires_at<now() or r.tries>=5 then return false; end if;
  if p_code is null or r.code_hash <> extensions.crypt(p_code, r.code_hash) then
    update public.email_codes set tries=tries+1 where user_id=uid and purpose=p_purpose; return false;
  end if;
  delete from public.email_codes where user_id=uid and purpose=p_purpose;
  update public.profiles set email_verified=true where id=uid;
  return true;
end $$;

create function public.slp_set_pin(uid uuid, p_pin text) returns void language plpgsql security definer set search_path='' as $$
begin
  update public.secrets set pin_hash=extensions.crypt(p_pin, extensions.gen_salt('bf')), fails=0, locked_until=null where user_id=uid;
  perform private.note(uid,'Your PIN was reset using a code sent to your email.');
end $$;

do $do$
declare f text := pg_get_functiondef('public.slp(text,jsonb)'::regprocedure); old text;
  swap text[][] := array[
   ['lim := (case when me.email is null then 500000 else 5000000 end);', 'lim := (case when me.email_verified then 5000000 else 500000 end);'],
   [$a$update public.profiles set email=title where id=uid;
    perform private.note(uid,'You are now on Tier 2.');$a$, $b$err := private.check_pin(uid,pin);
    if err is not null then return jsonb_build_object('error',err); end if;
    update public.profiles set email=title, email_verified=false where id=uid;
    delete from public.email_codes where user_id=uid;$b$],
   [$a$('admin_state','admin_freeze','admin_gift')$a$, $b$('admin_state','admin_freeze')$b$],
   [$a$
    elsif action='admin_gift' then
      update public.profiles set balance=balance+10000 where phone=dest returning * into other;
      if found then perform private.rec(other.id,'in','Gift from admin',10000); perform private.note(other.id,'Admin sent you NLe 100.00 practice money.'); end if;$a$, ''],
   [$a$'admin',me.is_admin,$a$, $b$'admin',me.is_admin,'verified',me.email_verified,$b$]];
begin
  for i in 1..array_length(swap,1) loop
    old := f; f := replace(f, swap[i][1], swap[i][2]);
    if f = old then raise exception 'patch % did not match', i; end if;
  end loop;
  execute f;
end $do$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.slp(text,jsonb) to authenticated;
grant execute on function public.slp_contact(text,text,text) to anon, authenticated;
grant execute on all functions in schema public to service_role;
