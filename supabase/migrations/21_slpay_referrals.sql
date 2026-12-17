-- Invite friends: the inviter gets NLe 10 once, when a friend who entered their code has their ID approved.
create table public.referrals(user_id uuid primary key references public.profiles(id) on delete cascade, referrer_id uuid not null references public.profiles(id) on delete cascade, paid_at timestamptz, amount bigint, created_at timestamptz not null default now(), check (user_id<>referrer_id));
create index on public.referrals(referrer_id);
-- IDs that already earned somebody a reward. Kept after an account is deleted, so the same ID cannot earn twice.
create table public.referral_ids(id_hash text primary key);
alter table public.referrals enable row level security;
alter table public.referral_ids enable row level security;
revoke all on public.referrals, public.referral_ids from anon, authenticated;

create function public.slp_referral(p_code text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); me public.profiles; friend public.profiles; reward constant bigint := 1000;
begin
  select * into me from public.profiles where id=uid for update;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if p_code is not null then
    if exists(select 1 from public.referrals where user_id=uid) then return jsonb_build_object('error','You already used a friend''s code.'); end if;
    if me.created_at < now()-interval '30 days' or private.kyc_ok(uid) then return jsonb_build_object('error','Codes are for new users who have not verified their ID yet.'); end if;
    select * into friend from public.profiles where ref_code=upper(trim(p_code)) and not frozen;
    if not found then return jsonb_build_object('error','That code does not exist. Check it and try again.'); end if;
    if friend.id=uid then return jsonb_build_object('error','That is your own code.'); end if;
    if exists(select 1 from public.referrals where user_id=friend.id and referrer_id=uid) then return jsonb_build_object('error','This friend joined with your code, so you cannot use theirs.'); end if;
    insert into public.referrals(user_id,referrer_id) values (uid,friend.id);
  end if;
  return jsonb_build_object('code',me.ref_code,'reward',reward,
    'used',exists(select 1 from public.referrals where user_id=uid),
    'earned',coalesce((select sum(amount) from public.referrals where referrer_id=uid and paid_at is not null),0),
    'waiting',(select count(*) from public.referrals where referrer_id=uid and paid_at is null));
end $$;
revoke execute on function public.slp_referral(text) from public, anon;
grant execute on function public.slp_referral(text) to authenticated;

create function private.referral_pay() returns trigger language plpgsql security definer set search_path='' as $$
declare r public.referrals; reward constant bigint := 1000;
begin
  -- A problem with the reward must never stop an admin approving an ID.
  begin
    select * into r from public.referrals where user_id=new.user_id and paid_at is null for update;
    if not found then return new; end if;
    perform 1 from public.profiles where id=r.referrer_id and not frozen for update;
    if not found then return new; end if;
    insert into public.referral_ids values (encode(extensions.digest(new.id_type||':'||new.id_number,'sha256'),'hex')) on conflict do nothing;
    if not found then return new; end if;
    update public.profiles set balance=balance+reward where id=r.referrer_id;
    update public.referrals set paid_at=now(), amount=reward where user_id=r.user_id;
    perform private.rec(r.referrer_id,'in','Invite reward',reward);
    perform private.note(r.referrer_id,'Your friend verified their ID. You got NLe 10.00 for inviting them.');
  exception when others then
    raise warning 'referral_pay: %', sqlerrm;
  end;
  return new;
end $$;
create trigger kyc_referral_pay after update of status on public.kyc for each row
  when (new.status='approved' and old.status is distinct from 'approved') execute function private.referral_pay();
