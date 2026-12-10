-- Agents: people with an agent code who take cash from customers (cash in) and give cash to customers (cash out).
--
-- RECORD OF WHAT IS ALREADY LIVE. This was applied straight to the database before it was added to the repo,
-- so it is written to be safe to run twice. Do not run it against the live project: it is here so a new project
-- built from these migrations matches production.
--
--   * An admin makes someone an agent (slp_make_agent, called by the auth function after it checks is_admin).
--   * A customer asks an agent for cash in or cash out with the agent's code and their PIN.
--       cash out: the customer's money is held at once. The agent gives the cash, then confirms with their PIN,
--                 and the held money goes to the agent. If nothing happens for 15 minutes, or the customer cancels, it goes back.
--       cash in:  nothing moves until the agent confirms with their PIN that they got the cash. The money then moves
--                 from the agent's wallet to the customer's.
--   * Everything is reached only through server functions (service_role).

create table if not exists public.agents(
  user_id uuid primary key references public.profiles(id) on delete cascade,
  agent_code text not null unique check (agent_code ~ '^AG[0-9]{6}$'),
  shop_name text not null check (char_length(shop_name) between 2 and 60),
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz not null default now());

create table if not exists public.agent_requests(
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('in','out')),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  agent_id uuid not null references public.profiles(id) on delete cascade,
  agent_code text not null,
  amount bigint not null check (amount between 100 and 5000000),
  fee bigint not null default 0 check (fee >= 0),
  status text not null default 'pending' check (status in ('pending','done','cancelled','expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '15 minutes',
  done_at timestamptz,
  check (customer_id <> agent_id));
create index if not exists agent_requests_agent on public.agent_requests(agent_id, status, created_at desc);
create index if not exists agent_requests_customer on public.agent_requests(customer_id, status, created_at desc);

alter table public.agents enable row level security;
alter table public.agent_requests enable row level security;
revoke all on public.agents, public.agent_requests from anon, authenticated;

create or replace function private.agent_code() returns text language plpgsql set search_path='' as $$
declare c text;
begin
  loop
    c := 'AG' || lpad((('x'||encode(extensions.gen_random_bytes(4),'hex'))::bit(32)::bigint % 1000000)::text, 6, '0');
    exit when not exists(select 1 from public.agents where agent_code=c);
  end loop;
  return c;
end $$;

-- Ends requests nobody finished. A cash out gives the held money back. Runs at the start of every agent call, so no timer is needed.
create or replace function private.agent_expire() returns void language plpgsql set search_path='' as $$
declare r public.agent_requests;
begin
  for r in select * from public.agent_requests where status='pending' and expires_at < now() order by created_at for update skip locked loop
    if r.kind='out' then
      update public.profiles set balance=balance+r.amount+r.fee where id=r.customer_id;
      perform private.rec(r.customer_id,'in','Cash out expired, money returned',r.amount+r.fee);
      perform private.note(r.customer_id,'Your cash out request to agent '||r.agent_code||' expired. '||private.le(r.amount+r.fee)||' was returned.');
    end if;
    update public.agent_requests set status='expired' where id=r.id;
  end loop;
end $$;

-- The auth function checks the caller is an admin before it calls this one.
create or replace function public.slp_make_agent(p_phone text, p_shop text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u public.profiles; a public.agents;
begin
  select * into u from public.profiles where phone=p_phone;
  if not found then return jsonb_build_object('error','No account with that number.'); end if;
  if u.frozen then return jsonb_build_object('error','That account is frozen.'); end if;
  select * into a from public.agents where user_id=u.id;
  if found then
    update public.agents set status='active', shop_name=coalesce(nullif(p_shop,''),shop_name) where user_id=u.id returning * into a;
  else
    insert into public.agents(user_id,agent_code,shop_name) values (u.id, private.agent_code(), p_shop) returning * into a;
    perform private.note(u.id,'You are now an SL Pay agent. Your agent code is '||a.agent_code||'.');
  end if;
  return jsonb_build_object('agent_code',a.agent_code,'shop',a.shop_name,'name',u.name,'status',a.status);
end $$;

-- Not called by the app yet: turns an agent off or on by code. Run it from the SQL editor to suspend someone.
create or replace function public.slp_set_agent_status(p_code text, p_status text) returns jsonb language plpgsql security definer set search_path='' as $$
declare a public.agents;
begin
  if p_status not in ('active','suspended') then return jsonb_build_object('error','Bad status.'); end if;
  update public.agents set status=p_status where agent_code=upper(p_code) returning * into a;
  if not found then return jsonb_build_object('error','No agent with that code.'); end if;
  return jsonb_build_object('agent_code',a.agent_code,'status',a.status);
end $$;

create or replace function public.slp_my_agent(p_user uuid) returns jsonb language sql security definer set search_path='' as $$
  select coalesce((select jsonb_build_object('agent_code',agent_code,'shop',shop_name,'status',status) from public.agents where user_id=p_user),'null'::jsonb)
$$;

create or replace function public.slp_agent_lookup(p_code text) returns jsonb language plpgsql security definer set search_path='' as $$
declare a public.agents; u public.profiles;
begin
  select * into a from public.agents where agent_code=upper(trim(p_code));
  if not found or a.status<>'active' then return jsonb_build_object('error','No active agent with that code.'); end if;
  select * into u from public.profiles where id=a.user_id;
  return jsonb_build_object('agent_code',a.agent_code,'shop',a.shop_name,'name',u.name);
end $$;

create or replace function public.slp_agent_request(uid uuid, p_code text, p_kind text, p_amount bigint, p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare me public.profiles; a public.agents; ag public.profiles; err text; lim bigint; r public.agent_requests;
begin
  perform private.agent_expire();
  if p_kind not in ('in','out') then return jsonb_build_object('error','Choose cash in or cash out.'); end if;
  select * into a from public.agents where agent_code=upper(trim(p_code));
  if not found or a.status<>'active' then return jsonb_build_object('error','No active agent with that code.'); end if;
  if a.user_id=uid then return jsonb_build_object('error','You cannot use your own agent code.'); end if;
  perform 1 from public.profiles where id in (uid, a.user_id) order by id for update;
  select * into me from public.profiles where id=uid;
  select * into ag from public.profiles where id=a.user_id;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if ag.frozen then return jsonb_build_object('error','That agent is not available.'); end if;
  lim := (case when me.email_verified then 5000000 else 500000 end);
  if p_amount < 100 or p_amount > lim then return jsonb_build_object('error', case when me.email_verified then 'The limit is NLe 50,000 at a time.' else 'Tier 1 limit is NLe 5,000. Confirm your email in Settings.' end); end if;
  if exists(select 1 from public.agent_requests where customer_id=uid and status='pending') then
    return jsonb_build_object('error','You already have a request waiting. Cancel it or wait for the agent.'); end if;
  err := private.check_pin(uid,p_pin);
  if err is not null then return jsonb_build_object('error',err); end if;
  if p_kind='out' then
    if p_amount > me.balance then return jsonb_build_object('error','Not enough balance.'); end if;
    update public.profiles set balance=balance-p_amount where id=uid;   -- held until the agent confirms
  end if;
  insert into public.agent_requests(kind,customer_id,agent_id,agent_code,amount) values (p_kind,uid,a.user_id,a.agent_code,p_amount) returning * into r;
  perform private.note(a.user_id,(case p_kind when 'out' then 'Cash out' else 'Cash in' end)||' request from '||me.name||': '||private.le(p_amount)||'.');
  return jsonb_build_object('id',r.id,'kind',r.kind,'amount',r.amount,'agent_code',r.agent_code,'shop',a.shop_name,'agent_name',ag.name,'expires_at',r.expires_at);
end $$;

create or replace function public.slp_agent_pending(uid uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin
  perform private.agent_expire();
  return jsonb_build_object(
   'incoming', coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'kind',r.kind,'amount',r.amount,'name',c.name,'phone',c.phone,'expires_at',r.expires_at) order by r.created_at)
      from public.agent_requests r join public.profiles c on c.id=r.customer_id where r.agent_id=uid and r.status='pending'),'[]'::jsonb),
   'mine', coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'kind',r.kind,'amount',r.amount,'agent_code',r.agent_code,'shop',s.shop_name,'status',r.status,'expires_at',r.expires_at) order by r.created_at desc)
      from (select * from public.agent_requests where customer_id=uid and (status='pending' or done_at > now() - interval '2 minutes' or created_at > now() - interval '2 minutes') order by created_at desc limit 3) r
      join public.agents s on s.user_id=r.agent_id),'[]'::jsonb));
end $$;

create or replace function public.slp_agent_confirm(uid uuid, p_id uuid, p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.agent_requests; ag public.profiles; cu public.profiles; err text;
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
  update public.agent_requests set status='done', done_at=now() where id=r.id;
  return jsonb_build_object('ok',true,'kind',r.kind,'amount',r.amount,'name',cu.name);
end $$;

create or replace function public.slp_agent_cancel(uid uuid, p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.agent_requests;
begin
  perform private.agent_expire();
  select * into r from public.agent_requests where id=p_id and customer_id=uid for update;
  if not found then return jsonb_build_object('error','Request not found.'); end if;
  if r.status<>'pending' then return jsonb_build_object('error','This request is already '||r.status||'.'); end if;
  if r.kind='out' then
    update public.profiles set balance=balance+r.amount+r.fee where id=uid;
    perform private.rec(uid,'in','Cash out cancelled, money returned',r.amount+r.fee);
  end if;
  update public.agent_requests set status='cancelled', done_at=now() where id=r.id;
  return jsonb_build_object('ok',true);
end $$;

revoke execute on function
  public.slp_make_agent(text,text), public.slp_set_agent_status(text,text), public.slp_my_agent(uuid), public.slp_agent_lookup(text),
  public.slp_agent_request(uuid,text,text,bigint,text), public.slp_agent_pending(uuid), public.slp_agent_confirm(uuid,uuid,text), public.slp_agent_cancel(uuid,uuid)
  from public, anon, authenticated;
grant execute on function
  public.slp_make_agent(text,text), public.slp_set_agent_status(text,text), public.slp_my_agent(uuid), public.slp_agent_lookup(text),
  public.slp_agent_request(uuid,text,text,bigint,text), public.slp_agent_pending(uuid), public.slp_agent_confirm(uuid,uuid,text), public.slp_agent_cancel(uuid,uuid)
  to service_role;
