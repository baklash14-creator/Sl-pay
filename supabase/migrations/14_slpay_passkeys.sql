-- Fingerprint / Face ID (WebAuthn passkeys).
-- A passkey is registered on a phone after the person enters their PIN. Later, a fingerprint or face check on that phone
-- gives the app a one-use approval token (valid 2 minutes). The token can be sent in place of the PIN: private.check_pin
-- accepts "bio:<token>". The PIN always keeps working, and a wrong biometric never counts as a wrong PIN.

create table if not exists public.passkeys (
  id text primary key,                                   -- credential id (base64url)
  user_id uuid not null references public.profiles(id) on delete cascade,
  rp_id text not null,                                   -- website the passkey belongs to (host name)
  public_key text not null,                              -- base64url COSE key
  counter bigint not null default 0,
  transports text[],
  label text not null default 'This phone',
  created_at timestamptz not null default now(),
  last_used timestamptz
);
create index if not exists passkeys_user on public.passkeys(user_id);

create table if not exists public.passkey_challenges (
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('reg','auth')),
  challenge text not null,
  expires_at timestamptz not null,
  primary key (user_id, kind)
);

create table if not exists public.bio_tokens (
  token_hash text primary key,                           -- sha256 of the token, never the token itself
  user_id uuid not null references public.profiles(id) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists bio_tokens_expiry on public.bio_tokens(expires_at);

alter table public.passkeys enable row level security;
alter table public.passkey_challenges enable row level security;
alter table public.bio_tokens enable row level security;
revoke all on public.passkeys, public.passkey_challenges, public.bio_tokens from anon, authenticated;

-- Same as before, plus: "bio:<token>" is accepted once if the token belongs to this person and has not expired.
create or replace function private.check_pin(u uuid, pin text) returns text language plpgsql set search_path='' as $$
declare s public.secrets; h text;
begin
  if pin like 'bio:%' then
    h := encode(extensions.digest(convert_to(substr(pin,5),'utf8'),'sha256'),'hex');
    delete from public.bio_tokens where token_hash=h and user_id=u and expires_at>now();
    if found then return null; end if;
    return 'Fingerprint approval expired. Try again or use your PIN.';
  end if;
  select * into s from public.secrets where user_id=u for update;
  if s.locked_until > now() then return 'Too many wrong PINs. Try again in 15 minutes.'; end if;
  if pin is not null and s.pin_hash = extensions.crypt(pin, s.pin_hash) then
    update public.secrets set fails=0, locked_until=null where user_id=u; return null;
  end if;
  update public.secrets set fails = case when fails>=4 then 0 else fails+1 end, locked_until = case when fails>=4 then now()+interval '15 minutes' end where user_id=u;
  return 'Wrong PIN. Try again';
end $$;

-- PIN only (a biometric token is refused). Used to turn fingerprint on and to remove a phone.
create or replace function public.slp_pk_pin(uid uuid, p_pin text) returns text language plpgsql security definer set search_path='' as $$
begin
  if p_pin is null or p_pin !~ '^\d{4}$' then return 'Enter your 4-digit PIN.'; end if;
  return private.check_pin(uid, p_pin);
end $$;

create or replace function public.slp_pk_challenge_set(uid uuid, p_kind text, p_challenge text) returns void language sql security definer set search_path='' as $$
  insert into public.passkey_challenges(user_id,kind,challenge,expires_at) values (uid,p_kind,p_challenge,now()+interval '5 minutes')
  on conflict (user_id,kind) do update set challenge=excluded.challenge, expires_at=excluded.expires_at
$$;

-- One use: the challenge is deleted as it is read.
create or replace function public.slp_pk_challenge_take(uid uuid, p_kind text) returns text language sql security definer set search_path='' as $$
  with d as (delete from public.passkey_challenges where user_id=uid and kind=p_kind returning challenge, expires_at)
  select challenge from d where expires_at>now()
$$;

create or replace function public.slp_pk_add(uid uuid, p_id text, p_rp text, p_key text, p_counter bigint, p_transports text[], p_label text) returns void language plpgsql security definer set search_path='' as $$
begin
  if (select count(*) from public.passkeys where user_id=uid) >= 5 then raise exception 'Too many devices'; end if;
  insert into public.passkeys(id,user_id,rp_id,public_key,counter,transports,label)
  values (p_id,uid,p_rp,p_key,p_counter,p_transports,left(coalesce(nullif(trim(p_label),''),'This phone'),40));
end $$;

create or replace function public.slp_pk_list(uid uuid, p_rp text) returns jsonb language sql security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'label',label,'created',created_at,'last_used',last_used,'transports',transports) order by created_at), '[]'::jsonb)
  from public.passkeys where user_id=uid and rp_id=p_rp
$$;

create or replace function public.slp_pk_get(uid uuid, p_id text) returns jsonb language sql security definer set search_path='' as $$
  select to_jsonb(p) - 'user_id' from public.passkeys p where p.user_id=uid and p.id=p_id
$$;

create or replace function public.slp_pk_touch(uid uuid, p_id text, p_counter bigint) returns void language sql security definer set search_path='' as $$
  update public.passkeys set counter=p_counter, last_used=now() where user_id=uid and id=p_id
$$;

create or replace function public.slp_pk_remove(uid uuid, p_id text, p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare err text;
begin
  err := public.slp_pk_pin(uid, p_pin);
  if err is not null then return jsonb_build_object('error', err); end if;
  delete from public.passkeys where user_id=uid and id=p_id;
  return jsonb_build_object('ok', true);
end $$;

-- A fingerprint check passed: hand out a one-use token that stands in for the PIN for 2 minutes.
create or replace function public.slp_bio_issue(uid uuid) returns text language plpgsql security definer set search_path='' as $$
declare t text := encode(extensions.gen_random_bytes(24),'hex');
begin
  delete from public.bio_tokens where expires_at<now();
  insert into public.bio_tokens(token_hash,user_id,expires_at) values (encode(extensions.digest(convert_to(t,'utf8'),'sha256'),'hex'), uid, now()+interval '2 minutes');
  return t;
end $$;

revoke execute on function public.slp_pk_pin(uuid,text), public.slp_pk_challenge_set(uuid,text,text), public.slp_pk_challenge_take(uuid,text),
  public.slp_pk_add(uuid,text,text,text,bigint,text[],text), public.slp_pk_list(uuid,text), public.slp_pk_get(uuid,text),
  public.slp_pk_touch(uuid,text,bigint), public.slp_pk_remove(uuid,text,text), public.slp_bio_issue(uuid) from public, anon, authenticated;
grant execute on function public.slp_pk_pin(uuid,text), public.slp_pk_challenge_set(uuid,text,text), public.slp_pk_challenge_take(uuid,text),
  public.slp_pk_add(uuid,text,text,text,bigint,text[],text), public.slp_pk_list(uuid,text), public.slp_pk_get(uuid,text),
  public.slp_pk_touch(uuid,text,bigint), public.slp_pk_remove(uuid,text,text), public.slp_bio_issue(uuid) to service_role;
