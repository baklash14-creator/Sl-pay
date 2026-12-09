-- Send money to anyone's mobile money number (they need no SL Pay account).
-- It is the same Monime payout as a withdrawal, but history, receipts and notifications read as a send.
alter table public.withdrawals add column if not exists send boolean not null default false;

drop function if exists public.slp_withdraw_new(uuid, text, text, bigint, text);

create or replace function public.slp_withdraw_new(uid uuid, p_phone text, p_provider text, p_amount bigint, p_pin text, p_send boolean default false)
returns jsonb
language plpgsql security definer set search_path = '' as $function$
declare me public.profiles; w uuid; fee bigint; err text;
begin
  select * into me from public.profiles where id=uid for update;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if p_phone is null or p_phone !~ '^0[0-9]{8}$' then return jsonb_build_object('error','Enter a 9-digit number starting with 0.'); end if;
  if p_provider is null or p_provider not in ('m17','m18') then return jsonb_build_object('error','Choose a network.'); end if;
  if p_send and p_phone = me.phone then return jsonb_build_object('error','Use Withdraw to move money to your own number.'); end if;
  if p_amount is null or p_amount < 100 then return jsonb_build_object('error','Enter at least NLe 1.'); end if;
  if p_amount > (case when me.email_verified then 5000000 else 500000 end) then return jsonb_build_object('error','That is above your tier limit.'); end if;
  if (select count(*) from public.withdrawals where user_id=uid and created_at>now()-interval '1 hour') >= 6 then return jsonb_build_object('error','Too many withdrawals. Wait a while.'); end if;
  fee := round(p_amount * 0.02);
  if p_amount + fee > me.balance then return jsonb_build_object('error','Not enough balance for this amount and fee.'); end if;
  err := private.check_pin(uid, p_pin);
  if err is not null then return jsonb_build_object('error', err); end if;
  update public.profiles set balance = balance - (p_amount + fee) where id=uid;
  insert into public.withdrawals(user_id,phone,provider,amount,fee,send) values (uid,p_phone,p_provider,p_amount,fee,coalesce(p_send,false)) returning id into w;
  if coalesce(p_send,false) then
    perform private.rec(uid,'send','Sent to '||p_phone||' (mobile money)',p_amount,fee);
  else
    perform private.rec(uid,'cash','Withdrawal to '||p_phone,p_amount,fee);
  end if;
  return jsonb_build_object('id', w, 'amount', p_amount);
end $function$;

revoke all on function public.slp_withdraw_new(uuid, text, text, bigint, text, boolean) from public, anon, authenticated;
grant execute on function public.slp_withdraw_new(uuid, text, text, bigint, text, boolean) to service_role;

create or replace function public.slp_withdraw_settle(p_id uuid, p_paid boolean)
returns void
language plpgsql security definer set search_path = '' as $function$
declare w public.withdrawals;
begin
  select * into w from public.withdrawals where id=p_id for update;
  if not found or w.status<>'pending' then return; end if;
  if p_paid then
    update public.withdrawals set status='completed' where id=p_id;
    perform private.note(w.user_id, case when w.send then 'You sent '||private.le(w.amount)||' to '||w.phone||'.' else 'Withdrawal of '||private.le(w.amount)||' sent to '||w.phone||'.' end);
  else
    update public.withdrawals set status='failed' where id=p_id;
    update public.profiles set balance=balance+w.amount+w.fee where id=w.user_id;
    perform private.rec(w.user_id,'in',case when w.send then 'Payment returned' else 'Withdrawal returned' end,w.amount+w.fee);
    perform private.note(w.user_id, case when w.send then 'Your payment of '||private.le(w.amount)||' to '||w.phone||' failed. The money is back in your wallet.' else 'Your withdrawal of '||private.le(w.amount)||' failed. The money is back in your wallet.' end);
  end if;
end $function$;

revoke all on function public.slp_withdraw_settle(uuid, boolean) from public, anon, authenticated;
grant execute on function public.slp_withdraw_settle(uuid, boolean) to service_role;
