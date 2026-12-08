create table public.deposits(id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, phone text not null check (phone ~ '^0[0-9]{8}$'), amount bigint not null check (amount between 100 and 5000000), monime_id text unique, ussd text, status text not null default 'pending' check (status in ('pending','completed','failed')), created_at timestamptz not null default now());
create index on public.deposits(user_id, created_at desc);
alter table public.deposits enable row level security;
revoke all on public.deposits from anon, authenticated;

create function public.slp_deposit_new(uid uuid, p_phone text, p_amount bigint) returns jsonb language plpgsql security definer set search_path='' as $$
declare me public.profiles; d uuid;
begin
  select * into me from public.profiles where id=uid for update;
  if not found then return jsonb_build_object('error','Please sign in again.'); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if p_phone is null or p_phone !~ '^0[0-9]{8}$' then return jsonb_build_object('error','Enter a 9-digit number starting with 0.'); end if;
  if p_amount is null or p_amount < 100 then return jsonb_build_object('error','Enter at least NLe 1.'); end if;
  if p_amount > (case when me.email_verified then 5000000 else 500000 end) then return jsonb_build_object('error','That is above your tier limit.'); end if;
  if (select count(*) from public.deposits where user_id=uid and created_at>now()-interval '1 hour') >= 6 then return jsonb_build_object('error','Too many deposit tries. Wait a while.'); end if;
  insert into public.deposits(user_id,phone,amount) values (uid,p_phone,p_amount) returning id into d;
  return jsonb_build_object('id',d);
end $$;

-- Adds the money once, and only once, for a deposit Monime reports as paid.
create function public.slp_deposit_settle(p_id uuid, p_paid boolean) returns void language plpgsql security definer set search_path='' as $$
declare d public.deposits;
begin
  select * into d from public.deposits where id=p_id for update;
  if not found or d.status<>'pending' then return; end if;
  if not p_paid then update public.deposits set status='failed' where id=p_id; return; end if;
  update public.deposits set status='completed' where id=p_id;
  update public.profiles set balance=balance+d.amount where id=d.user_id;
  perform private.rec(d.user_id,'add','Mobile money deposit',d.amount);
  perform private.note(d.user_id,'Deposit of '||private.le(d.amount)||' received.');
end $$;

revoke execute on function public.slp_deposit_new(uuid,text,bigint), public.slp_deposit_settle(uuid,boolean) from public, anon, authenticated;
grant execute on function public.slp_deposit_new(uuid,text,bigint), public.slp_deposit_settle(uuid,boolean) to service_role;
