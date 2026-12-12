-- Loans: a user asks, an admin approves, the user repays with a flat 5% fee. The screens are in loans.js.
-- RECORD OF WHAT IS ALREADY LIVE on the SL Pay project (it was applied outside the migration history, like 09, 10 and 12).
-- Written to be safe to re-run. Do not edit the numbers here without changing the live functions as well.
-- The money lent is new money in the user's wallet (SL Pay lends from itself). Repayment takes it back out of the wallet.
-- Terms: NLe 50 minimum, NLe 500 limit (NLe 2,000 once the email is verified), 30 days, 5% fee, one open loan per person.

create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount bigint not null check (amount >= 5000 and amount <= 200000),
  fee bigint not null check (fee >= 0),
  purpose text not null check (char_length(purpose) >= 3 and char_length(purpose) <= 140),
  term_days integer not null default 30 check (term_days >= 7 and term_days <= 90),
  status text not null default 'pending' check (status in ('pending','approved','rejected','repaid','cancelled')),
  admin_note text not null default '' check (char_length(admin_note) <= 200),
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  due_at timestamptz,
  repaid_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists loans_user_idx on public.loans(user_id, created_at desc);
create index if not exists loans_status_idx on public.loans(status, created_at);
create unique index if not exists loans_one_open on public.loans(user_id) where status in ('pending','approved');
alter table public.loans enable row level security;
revoke all on public.loans from anon, authenticated;

create or replace function private.loan_fee(a bigint) returns bigint language sql immutable set search_path='' as $$ select round(a * 0.05)::bigint $$;
create or replace function private.loan_limit(u uuid) returns bigint language sql stable set search_path='' as $$
  select case when email_verified then 200000 else 50000 end::bigint from public.profiles where id=u $$;
create or replace function private.loan_json(l public.loans) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('id',l.id,'amount',l.amount,'fee',l.fee,'total',l.amount+l.fee,'purpose',l.purpose,'status',l.status,
    'note',l.admin_note,'days',l.term_days,'due',l.due_at,'at',l.created_at,'decided',l.decided_at,'repaid',l.repaid_at) $$;

create or replace function public.slp_loan_mine() returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.profiles where id=uid) then
    return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  return jsonb_build_object('limit', private.loan_limit(uid), 'min', 5000, 'feePct', 5, 'days', 30,
    'loans', coalesce((select jsonb_agg(private.loan_json(l) order by l.created_at desc) from public.loans l
      where l.id in (select id from public.loans where user_id=uid order by created_at desc limit 10)), '[]'::jsonb));
end $$;

create or replace function public.slp_loan_request(p_amount bigint, p_purpose text, p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); me public.profiles; lim bigint; why text := trim(coalesce(p_purpose,'')); err text; l public.loans;
begin
  select * into me from public.profiles where id=uid for update;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  lim := private.loan_limit(uid);
  if p_amount is null or p_amount < 5000 then return jsonb_build_object('error','Ask for at least NLe 50.'); end if;
  if p_amount > lim then return jsonb_build_object('error','The most you can ask for is '||private.le(lim)||'.'); end if;
  if char_length(why) not between 3 and 140 then return jsonb_build_object('error','Tell us what the loan is for.'); end if;
  if exists (select 1 from public.loans where user_id=uid and status in ('pending','approved')) then
    return jsonb_build_object('error','You already have a loan that is not finished.'); end if;
  err := private.check_pin(uid,p_pin);
  if err is not null then return jsonb_build_object('error',err); end if;
  begin
    insert into public.loans(user_id,amount,fee,purpose) values (uid,p_amount,private.loan_fee(p_amount),why) returning * into l;
  exception when unique_violation then
    return jsonb_build_object('error','You already have a loan that is not finished.');
  end;
  perform private.note(uid,'Loan request of '||private.le(p_amount)||' sent. An admin will review it.');
  insert into public.notifications(user_id,msg) select id, me.name||' asked for a loan of '||private.le(p_amount)||'.' from public.profiles where is_admin and id<>uid;
  return jsonb_build_object('loan', private.loan_json(l));
end $$;

create or replace function public.slp_loan_cancel(p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  update public.loans set status='cancelled' where id=p_id and user_id=uid and status='pending';
  if not found then return jsonb_build_object('error','That request can no longer be cancelled.'); end if;
  return jsonb_build_object('ok',true);
end $$;

create or replace function public.slp_loan_repay(p_id uuid, p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); l public.loans; me public.profiles; total bigint; err text;
begin
  if uid is null then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  select * into l from public.loans where id=p_id and user_id=uid for update;
  if not found then return jsonb_build_object('error','Loan not found.'); end if;
  if l.status<>'approved' then return jsonb_build_object('error','This loan is not waiting for repayment.'); end if;
  select * into me from public.profiles where id=uid for update;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  total := l.amount + l.fee;
  if me.balance < total then return jsonb_build_object('error','Not enough balance. You need '||private.le(total)||'.'); end if;
  err := private.check_pin(uid,p_pin);
  if err is not null then return jsonb_build_object('error',err); end if;
  update public.profiles set balance = balance - total where id=uid;
  update public.loans set status='repaid', repaid_at=now() where id=l.id;
  perform private.rec(uid,'bill','Loan repayment',total);
  perform private.note(uid,'Loan repaid: '||private.le(total)||'. Thank you.');
  return jsonb_build_object('ok',true);
end $$;

create or replace function public.slp_loan_admin_list() returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); me public.profiles;
begin
  select * into me from public.profiles where id=uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if not me.is_admin then return jsonb_build_object('error','Admins only.'); end if;
  return jsonb_build_object(
    'pending', coalesce((select jsonb_agg(private.loan_json(l) || jsonb_build_object('name',p.name,'phone',p.phone,'balance',p.balance) order by l.created_at)
      from public.loans l join public.profiles p on p.id=l.user_id where l.status='pending'), '[]'::jsonb),
    'recent', coalesce((select jsonb_agg(private.loan_json(l) || jsonb_build_object('name',p.name,'phone',p.phone) order by l.created_at desc)
      from public.loans l join public.profiles p on p.id=l.user_id
      where l.id in (select id from public.loans where status in ('approved','rejected','repaid') order by created_at desc limit 20)), '[]'::jsonb));
end $$;

create or replace function public.slp_loan_decide(p_id uuid, p_approve boolean, p_note text) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); me public.profiles; l public.loans; b public.profiles; note text := left(trim(coalesce(p_note,'')),200);
begin
  select * into me from public.profiles where id=uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if not me.is_admin then return jsonb_build_object('error','Admins only.'); end if;
  select * into l from public.loans where id=p_id for update;
  if not found then return jsonb_build_object('error','That loan is gone.'); end if;
  if l.status<>'pending' then return jsonb_build_object('error','This request was already answered.'); end if;
  if l.user_id=uid then return jsonb_build_object('error','You cannot answer your own loan request.'); end if;
  select * into b from public.profiles where id=l.user_id for update;
  if p_approve then
    if b.frozen then return jsonb_build_object('error','This account is frozen.'); end if;
    update public.profiles set balance = balance + l.amount where id=b.id;
    update public.loans set status='approved', decided_by=uid, decided_at=now(), due_at=now()+make_interval(days=>l.term_days), admin_note=note where id=l.id;
    perform private.rec(b.id,'in','Loan from SL Pay',l.amount);
    perform private.note(b.id,'Your loan of '||private.le(l.amount)||' was approved and added to your wallet. Repay '||private.le(l.amount+l.fee)||' within '||l.term_days||' days.');
  else
    update public.loans set status='rejected', decided_by=uid, decided_at=now(), admin_note=note where id=l.id;
    perform private.note(b.id,'Your loan request of '||private.le(l.amount)||' was not approved.'||case when note<>'' then ' Reason: '||note else '' end);
  end if;
  return jsonb_build_object('ok',true);
end $$;

revoke execute on function public.slp_loan_mine(), public.slp_loan_request(bigint,text,text), public.slp_loan_cancel(uuid),
  public.slp_loan_repay(uuid,text), public.slp_loan_admin_list(), public.slp_loan_decide(uuid,boolean,text) from public, anon;
grant execute on function public.slp_loan_mine(), public.slp_loan_request(bigint,text,text), public.slp_loan_cancel(uuid),
  public.slp_loan_repay(uuid,text), public.slp_loan_admin_list(), public.slp_loan_decide(uuid,boolean,text) to authenticated, service_role;
