-- Reset codes can now be sent on WhatsApp as well as by email. Run this once in the Supabase SQL editor.
-- Written to be safe to re-run.
-- A code sent to WhatsApp proves the person holds the phone, not the email address. So when a WhatsApp code is used,
-- the email is NOT marked as verified (that would raise the account to the higher limit without checking the email).
-- Only the 'password' and 'pin' purposes may go by WhatsApp. The server enforces that.

alter table public.email_codes add column if not exists channel text not null default 'email' check (channel in ('email','whatsapp'));

-- Same as before, but a new code always starts as an email code until the server says it went by WhatsApp.
create or replace function public.slp_make_code(uid uuid, p_purpose text) returns text language plpgsql security definer set search_path='' as $$
declare c text; b bytea := extensions.gen_random_bytes(4);
begin
  perform 1 from public.secrets where user_id=uid for update;
  delete from public.email_log where sent_at < now()-interval '1 day';
  if exists(select 1 from public.email_log where user_id=uid and sent_at>now()-interval '1 minute')
     or (select count(*) from public.email_log where user_id=uid and sent_at>now()-interval '1 hour') >= 5
     or (select count(*) from public.email_log) >= 250 then return null; end if;
  c := lpad((((get_byte(b,0)::bigint<<24) + (get_byte(b,1)<<16) + (get_byte(b,2)<<8) + get_byte(b,3)) % 1000000)::text, 6, '0');
  insert into public.email_codes(user_id,purpose,code_hash,expires_at,channel) values (uid,p_purpose,extensions.crypt(c, extensions.gen_salt('bf')), now()+interval '10 minutes','email')
    on conflict (user_id,purpose) do update set code_hash=excluded.code_hash, expires_at=excluded.expires_at, tries=0, channel='email';
  insert into public.email_log(user_id) values (uid);
  return c;
end $$;

-- Called by the server right after it sends a code on WhatsApp.
create or replace function public.slp_code_channel(uid uuid, p_purpose text, p_channel text) returns void language sql security definer set search_path='' as $$
  update public.email_codes set channel=p_channel where user_id=uid and purpose=p_purpose and p_channel in ('email','whatsapp') $$;

-- Same checks as before. The email is marked verified only when the code really went to the email.
create or replace function public.slp_use_code(uid uuid, p_purpose text, p_code text) returns boolean language plpgsql security definer set search_path='' as $$
declare r public.email_codes;
begin
  select * into r from public.email_codes where user_id=uid and purpose=p_purpose for update;
  if not found or r.expires_at<now() or r.tries>=5 then return false; end if;
  if p_code is null or r.code_hash <> extensions.crypt(p_code, r.code_hash) then
    update public.email_codes set tries=tries+1 where user_id=uid and purpose=p_purpose; return false;
  end if;
  delete from public.email_codes where user_id=uid and purpose=p_purpose;
  if r.channel='email' then update public.profiles set email_verified=true where id=uid; end if;
  return true;
end $$;

revoke execute on function public.slp_make_code(uuid,text), public.slp_use_code(uuid,text,text), public.slp_code_channel(uuid,text,text) from public, anon, authenticated;
grant execute on function public.slp_make_code(uuid,text), public.slp_use_code(uuid,text,text), public.slp_code_channel(uuid,text,text) to service_role;
