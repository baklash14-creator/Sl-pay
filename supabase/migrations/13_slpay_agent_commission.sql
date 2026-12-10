-- Agent commission: SL Pay pays the agent a small commission on each completed cash in or cash out.
-- The customer pays nothing. Needs migration 12.
--
-- This credits the agent's wallet with money that no customer paid in, so SL Pay carries the cost.
-- Rules that keep it from being farmed (an agent moving money back and forth between two accounts they own):
--   * 0.5% of the amount, only on amounts of NLe 10 or more
--   * at most one commissioned request per customer, per agent, in any 24 hours
--   * at most NLe 100 of commission per agent in any 24 hours
-- To change a rule, edit the three numbers in private.agent_commission() and run this file again.
-- The total SL Pay owes in commission is: select sum(amount) from public.agent_commissions;

create table if not exists public.agent_commissions(
  request_id uuid primary key references public.agent_requests(id) on delete cascade,   -- one commission per request, ever
  agent_id uuid not null references public.profiles(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now());
create index if not exists agent_commissions_agent on public.agent_commissions(agent_id, created_at desc);
alter table public.agent_commissions enable row level security;
revoke all on public.agent_commissions from anon, authenticated;

create or replace function private.agent_commission(p_agent uuid, p_customer uuid, p_amount bigint) returns bigint language plpgsql stable set search_path='' as $$
declare rate numeric := 0.005; min_amount bigint := 1000; day_cap bigint := 10000; used bigint;
begin
  if p_amount < min_amount then return 0; end if;
  if exists(select 1 from public.agent_commissions where agent_id=p_agent and customer_id=p_customer and created_at > now() - interval '24 hours') then return 0; end if;
  select coalesce(sum(amount),0) into used from public.agent_commissions where agent_id=p_agent and created_at > now() - interval '24 hours';
  return greatest(least(round(p_amount * rate), day_cap - used), 0);
end $$;

-- Same as migration 12, plus the commission after the money has moved. The agent's wallet row is locked
-- for the whole call, so two confirmations at once cannot both slip under the daily cap.
create or replace function public.slp_agent_confirm(uid uuid, p_id uuid, p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.agent_requests; ag public.profiles; cu public.profiles; err text; comm bigint := 0;
begin
  perform private.agent_expire();
  select * into r from public.agent_requests where id=p_id and agent_id=uid for update;
  if not found then return jsonb_build_object('error','Request not found.'); end if;
  if r.status<>'pending' then return jsonb_build_object('error','This request is '||(case r.status when 'done' then 'already done' when 'cancelled' then 'cancelled' else 'expired' end)||'.'); end if;
  if not exists(select 1 from public.agents where user_id=uid and status='active') then return jsonb_build_object('error','Your agent account is not active.'); end if;
  perform 1 from public.profiles where id in (r.customer_id, uid) order by id for update;
  select * into ag from public.profiles where id=uid;
  select * into cu from public.profiles where id=r.customer_id;
  if ag.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if cu.frozen then return jsonb_build_object('error','The customer account is frozen.'); end if;
  err := private.check_pin(uid,p_pin);
  if err is not null then return jsonb_build_object('error',err); end if;
  if r.kind='out' then
    update public.profiles set balance=balance+r.amount where id=uid;    -- customer's money was already held
    perform private.rec(r.customer_id,'cash','Cash out, agent '||r.agent_code,r.amount,r.fee);
    perform private.rec(uid,'in','Cash out from '||cu.name,r.amount);
    perform private.note(r.customer_id,'Cash out '||private.le(r.amount)||' completed with agent '||r.agent_code||'.');
  else
    if r.amount > ag.balance then return jsonb_build_object('error','Not enough balance in your agent wallet. Add money first.'); end if;
    update public.profiles set balance=balance-r.amount where id=uid;
    update public.profiles set balance=balance+r.amount where id=r.customer_id;
    perform private.rec(r.customer_id,'in','Cash in, agent '||r.agent_code,r.amount);
    perform private.rec(uid,'cash','Cash in for '||cu.name,r.amount);
    perform private.note(r.customer_id,'Cash in '||private.le(r.amount)||' completed with agent '||r.agent_code||'.');
  end if;
  comm := private.agent_commission(uid, r.customer_id, r.amount);
  if comm > 0 then
    update public.profiles set balance=balance+comm where id=uid;
    insert into public.agent_commissions(request_id,agent_id,customer_id,amount) values (r.id,uid,r.customer_id,comm);
    perform private.rec(uid,'in','Agent commission',comm);
    perform private.note(uid,'You earned '||private.le(comm)||' commission.');
  end if;
  update public.agent_requests set status='done', done_at=now() where id=r.id;
  return jsonb_build_object('ok',true,'kind',r.kind,'amount',r.amount,'name',cu.name,'commission',comm);
end $$;

-- The agent page also shows what the agent has earned.
create or replace function public.slp_my_agent(p_user uuid) returns jsonb language sql security definer set search_path='' as $$
  select coalesce((select jsonb_build_object('agent_code',a.agent_code,'shop',a.shop_name,'status',a.status,
    'commission_today',(select coalesce(sum(c.amount),0) from public.agent_commissions c where c.agent_id=a.user_id and c.created_at > now() - interval '24 hours'),
    'commission_total',(select coalesce(sum(c.amount),0) from public.agent_commissions c where c.agent_id=a.user_id))
    from public.agents a where a.user_id=p_user),'null'::jsonb)
$$;
