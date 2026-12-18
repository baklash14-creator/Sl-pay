-- Event tickets. An admin (the organiser) creates an event with a price and a number of seats.
-- A user buys 1 to 5 tickets with their wallet and PIN. The money goes to the organiser's wallet at once.
-- Each ticket has a secret 16 character code, shown as a QR code. At the gate the organiser scans it or types it,
-- and the ticket is marked used, so it works once. The screens are in tickets.js.
-- Written to be safe to re-run. Run it once in the Supabase SQL editor before the Tickets screens will work.
-- Not included yet: refunds. If an event is cancelled, close sales and refund buyers by hand.

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 60),
  venue text not null check (char_length(venue) between 2 and 60),
  starts_at timestamptz not null,
  price bigint not null check (price between 100 and 5000000),
  capacity integer not null check (capacity between 1 and 5000),
  sold integer not null default 0 check (sold >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (sold <= capacity)
);
create index if not exists events_open_idx on public.events(starts_at) where active;
create index if not exists events_owner_idx on public.events(owner, created_at desc);

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  code text not null unique,
  status text not null default 'valid' check (status in ('valid','used')),
  created_at timestamptz not null default now(),
  used_at timestamptz
);
create index if not exists tickets_user_idx on public.tickets(user_id, created_at desc);
create index if not exists tickets_event_idx on public.tickets(event_id);

alter table public.events enable row level security;
alter table public.tickets enable row level security;
revoke all on public.events, public.tickets from anon, authenticated;

create or replace function private.event_json(e public.events) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('id',e.id,'title',e.title,'venue',e.venue,'starts',e.starts_at,'price',e.price,
    'capacity',e.capacity,'sold',e.sold,'left',e.capacity-e.sold,'active',e.active) $$;

-- the buyer's own tickets, and the events still on sale
create or replace function public.slp_ticket_list() returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.profiles where id=uid) then
    return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  return jsonb_build_object(
    'events', coalesce((select jsonb_agg(private.event_json(e) order by e.starts_at)
      from public.events e where e.active and e.starts_at > now() and e.sold < e.capacity), '[]'::jsonb),
    'tickets', coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'code',t.code,'status',t.status,'bought',t.created_at,'used',t.used_at,
        'title',e.title,'venue',e.venue,'starts',e.starts_at) order by e.starts_at desc, t.created_at desc)
      from (select * from public.tickets where user_id=uid order by created_at desc limit 50) t
      join public.events e on e.id=t.event_id), '[]'::jsonb));
end $$;

create or replace function public.slp_ticket_buy(p_event uuid, p_qty integer, p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); me public.profiles; ev public.events; total bigint; err text; owned integer; codes text[];
begin
  if uid is null then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if p_qty is null or p_qty < 1 or p_qty > 5 then return jsonb_build_object('error','You can buy 1 to 5 tickets at a time.'); end if;
  select * into ev from public.events where id=p_event;
  if not found or not ev.active then return jsonb_build_object('error','This event is not on sale.'); end if;
  if ev.owner=uid then return jsonb_build_object('error','You are the organiser of this event.'); end if;
  -- lock both wallets in a fixed order so two buyers cannot deadlock
  perform 1 from public.profiles where id in (uid, ev.owner) order by id for update;
  select * into me from public.profiles where id=uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  select * into ev from public.events where id=p_event for update;
  if not ev.active or ev.starts_at <= now() then return jsonb_build_object('error','This event is not on sale.'); end if;
  if ev.capacity - ev.sold < p_qty then
    return jsonb_build_object('error', case when ev.capacity-ev.sold<=0 then 'Sold out.' else 'Only '||(ev.capacity-ev.sold)||' ticket(s) left.' end); end if;
  select count(*) into owned from public.tickets where event_id=ev.id and user_id=uid;
  if owned + p_qty > 10 then return jsonb_build_object('error','You can hold at most 10 tickets for one event.'); end if;
  total := ev.price * p_qty;
  if me.balance < total then return jsonb_build_object('error','Not enough balance. You need '||private.le(total)||'.'); end if;
  err := private.check_pin(uid,p_pin);
  if err is not null then return jsonb_build_object('error',err); end if;
  update public.profiles set balance = balance - total where id=uid;
  update public.profiles set balance = balance + total where id=ev.owner;
  update public.events set sold = sold + p_qty where id=ev.id;
  select array_agg(upper(encode(extensions.gen_random_bytes(8),'hex'))) into codes from generate_series(1,p_qty);
  insert into public.tickets(event_id,user_id,code) select ev.id, uid, c from unnest(codes) c;
  perform private.rec(uid,'bill','Ticket: '||ev.title||case when p_qty>1 then ' x'||p_qty else '' end,total);
  perform private.rec(ev.owner,'in','Tickets sold: '||ev.title||' x'||p_qty,total);
  perform private.note(uid,'You bought '||p_qty||' ticket(s) for '||ev.title||': '||private.le(total)||'. Find them in Tickets.');
  perform private.note(ev.owner,me.name||' bought '||p_qty||' ticket(s) for '||ev.title||'.');
  return jsonb_build_object('ok',true,'count',p_qty);
end $$;

create or replace function public.slp_ticket_admin_list() returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); me public.profiles;
begin
  select * into me from public.profiles where id=uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if not me.is_admin then return jsonb_build_object('error','Admins only.'); end if;
  return jsonb_build_object('events', coalesce((select jsonb_agg(private.event_json(e) ||
      jsonb_build_object('revenue', e.sold::bigint*e.price,
        'used', (select count(*) from public.tickets t where t.event_id=e.id and t.status='used')) order by e.starts_at desc)
    from (select * from public.events where owner=uid order by created_at desc limit 30) e), '[]'::jsonb));
end $$;

create or replace function public.slp_ticket_admin_save(p_title text, p_venue text, p_starts timestamptz, p_price bigint, p_capacity integer) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); me public.profiles; ev public.events;
begin
  select * into me from public.profiles where id=uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if not me.is_admin then return jsonb_build_object('error','Admins only.'); end if;
  if char_length(trim(coalesce(p_title,''))) not between 3 and 60 then return jsonb_build_object('error','Give the event a name (3 to 60 letters).'); end if;
  if char_length(trim(coalesce(p_venue,''))) not between 2 and 60 then return jsonb_build_object('error','Say where it is (2 to 60 letters).'); end if;
  if p_starts is null or p_starts <= now() then return jsonb_build_object('error','Choose a start time in the future.'); end if;
  if p_price is null or p_price not between 100 and 5000000 then return jsonb_build_object('error','The price must be NLe 1 to NLe 50,000.'); end if;
  if p_capacity is null or p_capacity not between 1 and 5000 then return jsonb_build_object('error','Seats must be 1 to 5,000.'); end if;
  if (select count(*) from public.events where owner=uid and active and starts_at > now()) >= 20 then
    return jsonb_build_object('error','You already have 20 events on sale. Close one first.'); end if;
  insert into public.events(owner,title,venue,starts_at,price,capacity) values (uid,trim(p_title),trim(p_venue),p_starts,p_price,p_capacity) returning * into ev;
  return jsonb_build_object('event', private.event_json(ev));
end $$;

create or replace function public.slp_ticket_admin_toggle(p_id uuid, p_active boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); me public.profiles;
begin
  select * into me from public.profiles where id=uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if not me.is_admin then return jsonb_build_object('error','Admins only.'); end if;
  update public.events set active=coalesce(p_active,false) where id=p_id and owner=uid;
  if not found then return jsonb_build_object('error','Event not found.'); end if;
  return jsonb_build_object('ok',true);
end $$;

-- at the gate: scan or type the code. The first check marks the ticket used, the next one is refused.
create or replace function public.slp_ticket_check(p_code text) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); me public.profiles; c text := upper(regexp_replace(coalesce(p_code,''),'[^A-Za-z0-9]','','g')); t public.tickets; ev public.events; holder text; usedat timestamptz;
begin
  select * into me from public.profiles where id=uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if not me.is_admin then return jsonb_build_object('error','Only organisers can check tickets.'); end if;
  if c !~ '^[0-9A-F]{16}$' then return jsonb_build_object('error','That is not a ticket code.'); end if;
  select * into t from public.tickets where code=c;
  if not found then return jsonb_build_object('error','No ticket with that code.'); end if;
  select * into ev from public.events where id=t.event_id;
  if ev.owner<>uid then return jsonb_build_object('error','This ticket is for another organiser''s event.'); end if;
  select split_part(name,' ',1) into holder from public.profiles where id=t.user_id;
  update public.tickets set status='used', used_at=now() where id=t.id and status='valid' returning used_at into usedat;
  if not found then
    select used_at into usedat from public.tickets where id=t.id;
    return jsonb_build_object('error','ALREADY USED','used',usedat,'title',ev.title,'holder',holder); end if;
  return jsonb_build_object('ok',true,'title',ev.title,'venue',ev.venue,'holder',holder);
end $$;

revoke execute on function public.slp_ticket_list(), public.slp_ticket_buy(uuid,integer,text), public.slp_ticket_admin_list(),
  public.slp_ticket_admin_save(text,text,timestamptz,bigint,integer), public.slp_ticket_admin_toggle(uuid,boolean), public.slp_ticket_check(text) from public, anon;
grant execute on function public.slp_ticket_list(), public.slp_ticket_buy(uuid,integer,text), public.slp_ticket_admin_list(),
  public.slp_ticket_admin_save(text,text,timestamptz,bigint,integer), public.slp_ticket_admin_toggle(uuid,boolean), public.slp_ticket_check(text) to authenticated, service_role;
