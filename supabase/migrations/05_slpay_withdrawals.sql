-- Real money only: no free practice top-ups and no agent-code cash in/out.
-- Withdrawals go to a mobile money number through a Monime payout.

create table public.withdrawals(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  phone text not null check (phone ~ '^0[0-9]{8}$'),
  provider text not null check (provider in ('m17','m18')),
  amount bigint not null check (amount between 100 and 5000000),
  fee bigint not null default 0 check (fee >= 0),
  monime_id text unique,
  status text not null default 'pending' check (status in ('pending','completed','failed')),
  created_at timestamptz not null default now());
create index on public.withdrawals(user_id, created_at desc);
alter table public.withdrawals enable row level security;
revoke all on public.withdrawals from anon, authenticated;

-- Takes the money out of the wallet right away (PIN checked here) and records the payout request.
create function public.slp_withdraw_new(uid uuid, p_phone text, p_provider text, p_amount bigint, p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare me public.profiles; w uuid; fee bigint; err text;
begin
  select * into me from public.profiles where id=uid for update;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if p_phone is null or p_phone !~ '^0[0-9]{8}$' then return jsonb_build_object('error','Enter a 9-digit number starting with 0.'); end if;
  if p_provider is null or p_provider not in ('m17','m18') then return jsonb_build_object('error','Choose a network.'); end if;
  if p_amount is null or p_amount < 100 then return jsonb_build_object('error','Enter at least NLe 1.'); end if;
  if p_amount > (case when me.email_verified then 5000000 else 500000 end) then return jsonb_build_object('error','That is above your tier limit.'); end if;
  if (select count(*) from public.withdrawals where user_id=uid and created_at>now()-interval '1 hour') >= 6 then return jsonb_build_object('error','Too many withdrawals. Wait a while.'); end if;
  fee := round(p_amount * 0.02);
  if p_amount + fee > me.balance then return jsonb_build_object('error','Not enough balance for this amount and fee.'); end if;
  err := private.check_pin(uid, p_pin);
  if err is not null then return jsonb_build_object('error', err); end if;
  update public.profiles set balance = balance - (p_amount + fee) where id=uid;
  insert into public.withdrawals(user_id,phone,provider,amount,fee) values (uid,p_phone,p_provider,p_amount,fee) returning id into w;
  perform private.rec(uid,'cash','Withdrawal to '||p_phone,p_amount,fee);
  return jsonb_build_object('id', w, 'amount', p_amount);
end $$;

-- Once only: a paid payout stays taken; a failed one returns amount and fee to the wallet.
create function public.slp_withdraw_settle(p_id uuid, p_paid boolean) returns void language plpgsql security definer set search_path='' as $$
declare w public.withdrawals;
begin
  select * into w from public.withdrawals where id=p_id for update;
  if not found or w.status<>'pending' then return; end if;
  if p_paid then
    update public.withdrawals set status='completed' where id=p_id;
    perform private.note(w.user_id,'Withdrawal of '||private.le(w.amount)||' sent to '||w.phone||'.');
  else
    update public.withdrawals set status='failed' where id=p_id;
    update public.profiles set balance=balance+w.amount+w.fee where id=w.user_id;
    perform private.rec(w.user_id,'in','Withdrawal returned',w.amount+w.fee);
    perform private.note(w.user_id,'Your withdrawal of '||private.le(w.amount)||' failed. The money is back in your wallet.');
  end if;
end $$;

revoke execute on function public.slp_withdraw_new(uuid,text,text,bigint,text), public.slp_withdraw_settle(uuid,boolean) from public, anon, authenticated;
grant execute on function public.slp_withdraw_new(uuid,text,text,bigint,text), public.slp_withdraw_settle(uuid,boolean) to service_role;

-- Remove practice money ('add') and agent cash out ('cash') from the pay action. Each patch must match or the migration stops.
do $do$
declare f text := pg_get_functiondef('public.slp(text,jsonb)'::regprocedure); old text;
  swap text[][] := array[
   [$a$kind not in ('send','cash','air','data','bill','shop','add')$a$, $b$kind not in ('send','air','data','bill','shop')$b$],
   [$a$(kind in ('cash','shop','add') and dest !~ '^[0-9]{6}$')$a$, $b$(kind='shop' and dest !~ '^[0-9]{6}$')$b$],
   [$a$(case kind when 'send' then 0.01 when 'cash' then 0.02 else 0 end)$a$, $b$(case kind when 'send' then 0.01 else 0 end)$b$],
   [$a$if kind<>'add' and amt+fee > me.balance then$a$, $b$if amt+fee > me.balance then$b$],
   [$a$    if kind='add' and (select coalesce(sum(t.amount),0) from public.transactions t where t.user_id=uid and t.kind='add' and t.created_at>now()-interval '1 day') + amt > 5000000 then
      return jsonb_build_object('error','Daily practice top-up limit reached.'); end if;
$a$, ''],
   [$a$when 'cash' then 'Cash out, agent '||dest $a$, ''],
   [$a$when 'shop' then 'Merchant '||dest else 'Cash in, agent '||dest end$a$, $b$when 'shop' then 'Merchant '||dest end$b$],
   [$a$balance = balance + (case when kind='add' then amt else -(amt+fee) end)$a$, $b$balance = balance - (amt+fee)$b$]];
begin
  for i in 1..array_length(swap,1) loop
    old := f; f := replace(f, swap[i][1], swap[i][2]);
    if f = old then raise exception 'patch % did not match', i; end if;
  end loop;
  execute f;
end $do$;

revoke execute on function public.slp(text,jsonb) from public, anon;
grant execute on function public.slp(text,jsonb) to authenticated;
