-- No email while a withdrawal or mobile money payment is pending.
-- Success: one "done" email. Failure: only the "money returned" email.
create or replace function private.txn_mail_send(p_id uuid) returns void language plpgsql security definer set search_path='' as $f$
begin
  begin
    perform net.http_post(url := 'https://iorqovtgrpqfsoramdfo.supabase.co/functions/v1/txn-email',
      headers := '{"Content-Type":"application/json"}'::jsonb, body := jsonb_build_object('id', p_id), timeout_milliseconds := 5000);
  exception when others then null;
  end;
end $f$;

create or replace function private.txn_mail() returns trigger language plpgsql security definer set search_path='' as $f$
begin
  if (new.kind = 'cash' and new.title like 'Withdrawal to %') or (new.kind = 'send' and new.title like 'Sent to % (mobile money)') then
    return new;
  end if;
  perform private.txn_mail_send(new.id);
  return new;
end $f$;

create or replace function public.slp_withdraw_settle(p_id uuid, p_paid boolean) returns void language plpgsql security definer set search_path='' as $f$
declare w public.withdrawals; t uuid;
begin
  select * into w from public.withdrawals where id=p_id for update;
  if not found or w.status<>'pending' then return; end if;
  if p_paid then
    update public.withdrawals set status='completed' where id=p_id;
    perform private.note(w.user_id, case when w.send then 'You sent '||private.le(w.amount)||' to '||w.phone||'.' else 'Withdrawal of '||private.le(w.amount)||' sent to '||w.phone||'.' end);
    select id into t from public.transactions
      where user_id=w.user_id and amount=w.amount and created_at >= w.created_at - interval '1 minute'
        and ((w.send and kind='send' and title='Sent to '||w.phone||' (mobile money)') or (not w.send and kind='cash' and title='Withdrawal to '||w.phone))
      order by created_at desc limit 1;
    if t is not null then perform private.txn_mail_send(t); end if;
  else
    update public.withdrawals set status='failed' where id=p_id;
    update public.profiles set balance=balance+w.amount+w.fee where id=w.user_id;
    perform private.rec(w.user_id,'in',case when w.send then 'Payment returned' else 'Withdrawal returned' end,w.amount+w.fee);
    perform private.note(w.user_id, case when w.send then 'Your payment of '||private.le(w.amount)||' to '||w.phone||' failed. The money is back in your wallet.' else 'Your withdrawal of '||private.le(w.amount)||' failed. The money is back in your wallet.' end);
  end if;
end $f$;
revoke execute on function private.txn_mail_send(uuid) from public, anon, authenticated;
