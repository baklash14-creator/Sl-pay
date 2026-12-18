-- Admin tools, loan rules and activity log. Applied to the live database on 17-18 Dec 2026.
-- Loan limits follow how long a member has been with SL Pay; the rules are editable in the admin tools.
create table if not exists private.loan_rules (id boolean primary key default true check (id), fee_pct int not null default 5 check (fee_pct between 0 and 50), term_days int not null default 30 check (term_days between 7 and 90), step_months int not null default 3 check (step_months between 1 and 24), step_amount bigint not null default 1000 check (step_amount between 100 and 200000), max_amount bigint not null default 4000 check (max_amount between 100 and 200000));
insert into private.loan_rules default values on conflict do nothing;
create table if not exists private.admin_log (id bigint generated always as identity primary key, at timestamptz not null default now(), msg text not null);
revoke all on private.loan_rules, private.admin_log from anon, authenticated;

CREATE OR REPLACE FUNCTION private.loan_fee(a bigint)
 RETURNS bigint
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$ select round(a * fee_pct / 100.0)::bigint from private.loan_rules $function$
;

CREATE OR REPLACE FUNCTION private.loan_limit(u uuid)
 RETURNS bigint
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select coalesce((select least(r.max_amount, floor((extract(year from age(now(), p.created_at)) * 12 + extract(month from age(now(), p.created_at))) / r.step_months)::bigint * r.step_amount) from public.profiles p, private.loan_rules r where p.id = u), 0) $function$
;

CREATE OR REPLACE FUNCTION private.loan_term()
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select term_days from private.loan_rules $function$
;

CREATE OR REPLACE FUNCTION private.log_loan()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.status is distinct from old.status then
    insert into private.admin_log(msg) select 'Loan of '||private.le(new.amount)||' for '||name||': '||old.status||' to '||new.status from public.profiles where id = new.user_id;
  end if; return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.slp_admin(p_action text, p_args jsonb DEFAULT '{}'::jsonb, p_pin text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := auth.uid(); me public.profiles; u public.profiles; l public.loans; err text; txt text; n int; amt bigint; on_ boolean;
begin
  select * into me from public.profiles where id = uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if not me.is_admin or me.frozen then return jsonb_build_object('error','Admins only.'); end if;

  if p_action in ('balance','reverse','rules','maintenance') then
    err := private.check_pin(uid, p_pin);
    if err is not null then return jsonb_build_object('error', err); end if;
  end if;

  if p_action = 'dashboard' then
    return (select jsonb_build_object(
      'users', (select count(*) from public.profiles),
      'wallets', (select coalesce(sum(balance),0) from public.profiles),
      'owed', (select coalesce(sum(amount+fee),0) from public.loans where status='approved'),
      'late', (select count(*) from public.loans where status='approved' and due_at < now()),
      'deposits', (select coalesce(sum(amount),0) from public.transactions where kind='add' and created_at >= date_trunc('day', now())),
      'withdrawals', (select coalesce(sum(amount),0) from public.withdrawals where created_at >= date_trunc('day', now()) and status not in ('failed','cancelled'))));

  elsif p_action = 'search' then
    txt := trim(coalesce(p_args->>'q',''));
    return jsonb_build_object('people', coalesce((select jsonb_agg(x) from (select id, name, phone, balance, frozen from public.profiles where txt = '' or strpos(lower(name), lower(txt)) > 0 or strpos(phone, txt) > 0 order by created_at desc limit 30) x), '[]'::jsonb));

  elsif p_action = 'user' then
    select * into u from public.profiles where id = (p_args->>'id')::uuid;
    if not found then return jsonb_build_object('error','User not found.'); end if;
    return jsonb_build_object('id',u.id,'name',u.name,'phone',u.phone,'balance',u.balance,'frozen',u.frozen,'joined',u.created_at,
      'kyc', coalesce((select status from public.kyc where user_id=u.id order by created_at desc limit 1),'none'),
      'loans', coalesce((select jsonb_agg(private.loan_json(x) order by x.created_at desc) from public.loans x where x.user_id=u.id), '[]'::jsonb),
      'history', coalesce((select jsonb_agg(t) from (select title, kind, amount, created_at as at from public.transactions where user_id=u.id order by created_at desc limit 20) t), '[]'::jsonb));

  elsif p_action = 'message' then
    txt := trim(coalesce(p_args->>'text',''));
    if char_length(txt) not between 2 and 500 then return jsonb_build_object('error','Write a message of 2 to 500 characters.'); end if;
    if p_args->>'id' is null then
      insert into public.notifications(user_id,msg) select id, txt from public.profiles where id <> uid;
      get diagnostics n = row_count;
      insert into private.admin_log(msg) values ('Message to everyone ('||n||'): '||txt);
    else
      select * into u from public.profiles where id = (p_args->>'id')::uuid;
      if not found then return jsonb_build_object('error','User not found.'); end if;
      perform private.note(u.id, txt); n := 1;
      insert into private.admin_log(msg) values ('Message to '||u.name||': '||txt);
    end if;
    return jsonb_build_object('sent', n);

  elsif p_action = 'balance' then
    txt := trim(coalesce(p_args->>'reason','')); amt := (p_args->>'amount')::bigint;
    if char_length(txt) not between 3 and 140 then return jsonb_build_object('error','Write the reason.'); end if;
    if amt is null or amt < 0 then return jsonb_build_object('error','Enter a balance of 0 or more.'); end if;
    select * into u from public.profiles where id = (p_args->>'id')::uuid for update;
    if not found then return jsonb_build_object('error','User not found.'); end if;
    if u.balance <> (p_args->>'was')::bigint then return jsonb_build_object('error','Their balance just changed. Open the user again.'); end if;
    if amt = u.balance then return jsonb_build_object('error','That is already their balance.'); end if;
    begin
      update public.profiles set balance = amt where id = u.id;
    exception when raise_exception then return jsonb_build_object('error','Maintenance is on. Turn it off first to take money out.');
    end;
    perform private.rec(u.id, case when amt > u.balance then 'in' else 'bill' end, 'Balance correction', abs(amt - u.balance));
    perform private.note(u.id, 'SL Pay changed your balance from '||private.le(u.balance)||' to '||private.le(amt)||'. Reason: '||txt);
    insert into private.admin_log(msg) values ('Balance of '||u.name||': '||private.le(u.balance)||' to '||private.le(amt)||'. Reason: '||txt);
    return jsonb_build_object('ok', true);

  elsif p_action = 'reverse' then
    select * into l from public.loans where id = (p_args->>'id')::uuid for update;
    if not found or l.status <> 'approved' then return jsonb_build_object('error','This loan cannot be reversed.'); end if;
    select * into u from public.profiles where id = l.user_id for update;
    if u.balance < l.amount then return jsonb_build_object('error','They only have '||private.le(u.balance)||' in their wallet. The loan is '||private.le(l.amount)||'.'); end if;
    begin
      update public.profiles set balance = balance - l.amount where id = u.id;
    exception when raise_exception then return jsonb_build_object('error','Maintenance is on. Turn it off first to take money out.');
    end;
    update public.loans set status='cancelled', admin_note='Loan reversed by admin. Nothing to repay.' where id = l.id;
    perform private.rec(u.id, 'bill', 'Loan reversed', l.amount);
    perform private.note(u.id, 'Your loan of '||private.le(l.amount)||' was reversed. The money was taken back from your wallet and you owe nothing.');
    return jsonb_build_object('ok', true);

  elsif p_action = 'get_rules' then
    return (select to_jsonb(r) - 'id' from private.loan_rules r);

  elsif p_action = 'rules' then
    begin
      update private.loan_rules set fee_pct=(p_args->>'fee_pct')::int, term_days=(p_args->>'term_days')::int, step_months=(p_args->>'step_months')::int, step_amount=(p_args->>'step_amount')::bigint, max_amount=(p_args->>'max_amount')::bigint where id;
    exception when check_violation or not_null_violation or invalid_text_representation then
      return jsonb_build_object('error','Check the numbers: fee 0-50%, days 7-90, months 1-24, amounts NLe 1-2,000.');
    end;
    insert into private.admin_log(msg) select 'Loan rules: fee '||fee_pct||'%, '||term_days||' days, '||private.le(step_amount)||' every '||step_months||' months, max '||private.le(max_amount) from private.loan_rules;
    return jsonb_build_object('ok', true);

  elsif p_action = 'get_maintenance' then
    return jsonb_build_object('on', (select maintenance from private.app_flags) or (select is_on from public.maintenance where id=1));

  elsif p_action = 'maintenance' then
    on_ := (p_args->>'on')::boolean;
    update private.app_flags set maintenance = on_ where id;
    update public.maintenance set is_on = on_ where id = 1;
    insert into private.admin_log(msg) values ('Maintenance turned '||case when on_ then 'on' else 'off' end);
    return jsonb_build_object('on', on_);

  elsif p_action = 'log' then
    return jsonb_build_object('log', coalesce((select jsonb_agg(x) from (select at, msg from private.admin_log order by id desc limit 100) x), '[]'::jsonb));
  end if;
  return jsonb_build_object('error','Unknown action.');
end $function$
;

CREATE OR REPLACE FUNCTION public.slp_loan_mine()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := auth.uid(); joined timestamptz; ru private.loan_rules;
begin
  select created_at into joined from public.profiles where id = uid;
  if uid is null or joined is null then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  select * into ru from private.loan_rules;
  return jsonb_build_object('joined_at', joined, 'stepMonths', ru.step_months, 'stepAmount', ru.step_amount, 'maxAmount', ru.max_amount,
    'limit', private.loan_limit(uid), 'min', 100, 'feePct', ru.fee_pct, 'days', ru.term_days,
    'minAge', private.loan_min_age(), 'minDays', private.loan_min_days(), 'ageError', private.loan_age_error(uid),
    'loans', coalesce((select jsonb_agg(private.loan_json(l) order by l.created_at desc) from public.loans l
      where l.id in (select id from public.loans where user_id = uid order by created_at desc limit 10)), '[]'::jsonb));
end $function$
;

CREATE OR REPLACE FUNCTION public.slp_maintenance(p_on boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if p_on is not null then
    if not exists(select 1 from public.profiles where id=auth.uid() and is_admin and not frozen) then return jsonb_build_object('error','Admins only.'); end if;
    update public.maintenance set is_on=p_on where id=1;
    update private.app_flags set maintenance=p_on where id;
    insert into private.admin_log(msg) values ('Maintenance turned '||case when p_on then 'on' else 'off' end);
  end if;
  return jsonb_build_object('on',(select is_on from public.maintenance where id=1) or (select maintenance from private.app_flags));
end $function$
;

alter table public.loans alter column term_days set default private.loan_term();
drop trigger if exists loans_log on public.loans;
create trigger loans_log after update of status on public.loans for each row execute function private.log_loan();
revoke execute on function public.slp_admin(text,jsonb,text) from public, anon;
grant execute on function public.slp_admin(text,jsonb,text) to authenticated, service_role;
revoke execute on function public.slp_maintenance(boolean) from public, anon;
grant execute on function public.slp_maintenance(boolean) to authenticated, service_role;
