-- SL Pay event tickets (organiser/name/place design, 1% buyer fee, KYC for organisers).
create table if not exists public.events(
  id uuid primary key default gen_random_uuid(),
  organizer uuid not null references public.profiles(id),
  name text not null, place text not null, starts_at timestamptz not null,
  price bigint not null check (price between 100 and 500000),
  capacity int not null check (capacity between 1 and 5000),
  sold int not null default 0,
  status text not null default 'open' check (status in ('open','cancelled')),
  created_at timestamptz not null default now());
create table if not exists public.tickets(
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id),
  user_id uuid not null references public.profiles(id),
  code text not null unique, price bigint not null, fee bigint not null default 0,
  status text not null default 'valid' check (status in ('valid','used','refunded')),
  created_at timestamptz not null default now(), used_at timestamptz);
create index if not exists events_open_idx on public.events(starts_at) where status='open';
create index if not exists events_organizer_idx on public.events(organizer);
create index if not exists tickets_user_idx on public.tickets(user_id);
create index if not exists tickets_event_idx on public.tickets(event_id);
alter table public.events enable row level security;
alter table public.tickets enable row level security;
revoke all on public.events, public.tickets from anon, authenticated;

-- Old database version of tickets (organizer/name/place, 1% fee). Replaced on 2026-12-19.
CREATE OR REPLACE FUNCTION public.slp_event_cancel(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := auth.uid(); ev public.events; org public.profiles; need bigint; n int; tmp int;
begin
  select * into ev from public.events where id=p_id and organizer=uid for update;
  if not found then return jsonb_build_object('error','Event not found.'); end if;
  if ev.status<>'open' then return jsonb_build_object('error','This event is already cancelled.'); end if;
  select coalesce(sum(price),0), count(*) into need, n from public.tickets where event_id=ev.id and status='valid';
  perform 1 from public.profiles where id in (select user_id from public.tickets where event_id=ev.id and status='valid' union select uid) order by id for update;
  select * into org from public.profiles where id=uid;
  if org.balance < need then return jsonb_build_object('error','To refund the buyers you need '||private.le(need)||' in your wallet. Add money first.'); end if;
  update public.profiles set balance=balance-need where id=uid and need>0;
  with r as (update public.tickets set status='refunded' where event_id=ev.id and status='valid' returning user_id, price, fee),
    s as (select user_id, sum(price+fee)::bigint amt from r group by user_id),
    u as (update public.profiles pr set balance=pr.balance+s.amt from s where pr.id=s.user_id returning pr.id as id, s.amt as amt),
    tx as (insert into public.transactions(user_id,kind,title,amount) select id,'in','Ticket refund: '||ev.name,amt from u),
    nt as (insert into public.notifications(user_id,msg) select id,'The event '||ev.name||' was cancelled. You got '||private.le(amt)||' back.' from u)
  select 1 into tmp;
  if need > 0 then perform private.rec(uid,'bill','Refunded tickets: '||ev.name,need); end if;
  update public.events set status='cancelled' where id=ev.id;
  return jsonb_build_object('ok',true,'refunded',n);
end $function$
;

CREATE OR REPLACE FUNCTION public.slp_event_create(p_name text, p_place text, p_starts timestamp with time zone, p_price bigint, p_cap integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := auth.uid(); me public.profiles; e public.events;
begin
  select * into me from public.profiles where id=uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if not private.kyc_ok(uid) then return jsonb_build_object('error','Verify your ID in Settings before you create an event.'); end if;
  if char_length(trim(coalesce(p_name,''))) not between 3 and 60 then return jsonb_build_object('error','Give the event a name (3 letters or more).'); end if;
  if char_length(trim(coalesce(p_place,''))) not between 2 and 60 then return jsonb_build_object('error','Say where it is.'); end if;
  if p_starts is null or p_starts < now()+interval '5 minutes' or p_starts > now()+interval '1 year' then return jsonb_build_object('error','Choose a date and time in the future, within one year.'); end if;
  if p_price is null or p_price not between 100 and 500000 then return jsonb_build_object('error','The ticket price must be NLe 1 to NLe 5,000.'); end if;
  if p_cap is null or p_cap not between 1 and 5000 then return jsonb_build_object('error','Tickets available: 1 to 5,000.'); end if;
  if (select count(*) from public.events where organizer=uid and status='open' and starts_at > now()-interval '6 hours') >= 10 then return jsonb_build_object('error','You have 10 open events already.'); end if;
  insert into public.events(organizer,name,place,starts_at,price,capacity) values (uid,trim(p_name),trim(p_place),p_starts,p_price,p_cap) returning * into e;
  return jsonb_build_object('ok',true,'id',e.id);
end $function$
;

CREATE OR REPLACE FUNCTION public.slp_event_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := auth.uid();
begin
  if not exists(select 1 from public.profiles where id=uid) then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  return jsonb_build_object('kyc', private.kyc_ok(uid), 'events', coalesce((
    select jsonb_agg(jsonb_build_object('id',e.id,'name',e.name,'place',e.place,'at',e.starts_at,'price',e.price,'left',e.capacity-e.sold,'mine',e.organizer=uid,'by',split_part(p.name,' ',1)) order by e.starts_at)
    from public.events e join public.profiles p on p.id=e.organizer
    where e.status='open' and e.starts_at > now()-interval '6 hours'), '[]'::jsonb));
end $function$
;

CREATE OR REPLACE FUNCTION public.slp_event_mine()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := auth.uid();
begin
  if not exists(select 1 from public.profiles where id=uid) then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  return jsonb_build_object('events', coalesce((
    select jsonb_agg(jsonb_build_object('id',e.id,'name',e.name,'place',e.place,'at',e.starts_at,'price',e.price,'cap',e.capacity,'sold',e.sold,'status',e.status,
      'used',(select count(*) from public.tickets t where t.event_id=e.id and t.status='used'),
      'revenue',(select coalesce(sum(t.price),0) from public.tickets t where t.event_id=e.id and t.status in ('valid','used'))) order by e.starts_at desc)
    from (select * from public.events where organizer=uid order by starts_at desc limit 30) e), '[]'::jsonb));
end $function$
;

CREATE OR REPLACE FUNCTION public.slp_ticket_buy(p_event uuid, p_qty integer, p_pin text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := auth.uid(); me public.profiles; org public.profiles; e public.events; total bigint; fee bigint; err text; i int;
begin
  if uid is null then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if p_qty is null or p_qty not between 1 and 5 then return jsonb_build_object('error','You can buy 1 to 5 tickets at a time.'); end if;
  select * into e from public.events where id=p_event for update;
  if not found or e.status<>'open' or e.starts_at < now()-interval '6 hours' then return jsonb_build_object('error','This event is not on sale.'); end if;
  if e.organizer=uid then return jsonb_build_object('error','You cannot buy tickets to your own event.'); end if;
  if e.capacity-e.sold <= 0 then return jsonb_build_object('error','Sold out.'); end if;
  if e.capacity-e.sold < p_qty then return jsonb_build_object('error','Only '||(e.capacity-e.sold)||' ticket(s) left.'); end if;
  total := e.price*p_qty; fee := round(total*0.01);
  perform 1 from public.profiles where id in (uid,e.organizer) order by id for update;
  select * into me from public.profiles where id=uid;
  select * into org from public.profiles where id=e.organizer;
  if not found or me.id is null then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if org.frozen then return jsonb_build_object('error','This event cannot take payments right now.'); end if;
  if total > private.tx_limit(uid) then return jsonb_build_object('error', case when private.kyc_ok(uid) then 'That is above the NLe 50,000 limit.' else 'Tier 1 limit is NLe 5,000. Verify your identity in Settings.' end); end if;
  if total+fee > me.balance then return jsonb_build_object('error','Not enough balance. You need '||private.le(total+fee)||'.'); end if;
  err := private.check_pin(uid,p_pin);
  if err is not null then return jsonb_build_object('error',err); end if;
  update public.profiles set balance=balance-(total+fee) where id=uid;
  update public.profiles set balance=balance+total where id=e.organizer;
  update public.events set sold=sold+p_qty where id=e.id;
  for i in 1..p_qty loop
    insert into public.tickets(event_id,user_id,code,price,fee) values (e.id,uid,private.code(12),e.price,round(e.price*0.01));
  end loop;
  perform private.rec(uid,'bill','Ticket: '||e.name||case when p_qty>1 then ' x'||p_qty else '' end,total,fee);
  perform private.rec(e.organizer,'in','Tickets sold: '||e.name||case when p_qty>1 then ' x'||p_qty else '' end,total);
  perform private.note(uid,'Your ticket for '||e.name||' is ready. Open Tickets, then My tickets.');
  perform private.note(e.organizer,me.name||' bought '||p_qty||' ticket(s) for '||e.name||': '||private.le(total)||'.');
  return jsonb_build_object('ok',true,'qty',p_qty,'total',total,'fee',fee);
end $function$
;

CREATE OR REPLACE FUNCTION public.slp_ticket_mine()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := auth.uid();
begin
  if not exists(select 1 from public.profiles where id=uid) then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  return jsonb_build_object('tickets', coalesce((
    select jsonb_agg(jsonb_build_object('id',t.id,'code',t.code,'status',t.status,'event',e.name,'place',e.place,'at',e.starts_at,'price',t.price,'cancelled',e.status='cancelled') order by t.created_at desc)
    from (select * from public.tickets where user_id=uid order by created_at desc limit 50) t join public.events e on e.id=t.event_id), '[]'::jsonb));
end $function$
;

CREATE OR REPLACE FUNCTION public.slp_ticket_scan(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := auth.uid(); t public.tickets; e public.events; buyer text;
begin
  if not exists(select 1 from public.profiles where id=uid) then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  select * into t from public.tickets where code=upper(trim(coalesce(p_code,''))) for update;
  if not found then return jsonb_build_object('result','fake'); end if;
  select * into e from public.events where id=t.event_id;
  if e.organizer<>uid then return jsonb_build_object('result','other'); end if;
  if e.status='cancelled' or t.status='refunded' then return jsonb_build_object('result','cancelled','event',e.name); end if;
  if t.status='used' then return jsonb_build_object('result','used','event',e.name,'at',t.used_at); end if;
  update public.tickets set status='used', used_at=now() where id=t.id;
  select split_part(name,' ',1) into buyer from public.profiles where id=t.user_id;
  return jsonb_build_object('result','ok','event',e.name,'buyer',buyer);
end $function$
;