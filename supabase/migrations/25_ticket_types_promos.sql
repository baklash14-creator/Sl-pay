-- Ticket types (Regular, VIP...), promo codes and the organiser sales screen.
create table if not exists public.ticket_types(
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 20),
  price bigint not null check (price between 100 and 500000),
  capacity int not null check (capacity between 1 and 5000),
  sold int not null default 0 check (sold >= 0),
  created_at timestamptz not null default now(),
  check (sold <= capacity));
create index if not exists ticket_types_event_idx on public.ticket_types(event_id);
create table if not exists public.promo_codes(
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  code text not null check (code ~ '^[A-Z0-9]{3,12}$'),
  percent int not null check (percent between 1 and 90),
  max_uses int not null check (max_uses between 1 and 5000),
  used int not null default 0 check (used >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (event_id, code), check (used <= max_uses));
alter table public.ticket_types enable row level security;
alter table public.promo_codes enable row level security;
revoke all on public.ticket_types, public.promo_codes from anon, authenticated;
alter table public.tickets add column if not exists type_id uuid references public.ticket_types(id);
alter table public.tickets add column if not exists discount bigint not null default 0 check (discount >= 0);
-- events that existed before get one "Regular" type
insert into public.ticket_types(event_id,name,price,capacity,sold)
  select e.id,'Regular',e.price,e.capacity,e.sold from public.events e where not exists (select 1 from public.ticket_types t where t.event_id=e.id);
update public.tickets t set type_id=(select id from public.ticket_types x where x.event_id=t.event_id limit 1) where type_id is null;

create or replace function public.slp_event_create(p_name text, p_place text, p_starts timestamptz, p_types jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); me public.profiles; e public.events; t jsonb; tn text; tp bigint; tc int; seen text[] := '{}'; cap int := 0; mn bigint;
begin
  select * into me from public.profiles where id=uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if not private.kyc_ok(uid) then return jsonb_build_object('error','Verify your ID in Settings before you create an event.'); end if;
  if char_length(trim(coalesce(p_name,''))) not between 3 and 60 then return jsonb_build_object('error','Give the event a name (3 letters or more).'); end if;
  if char_length(trim(coalesce(p_place,''))) not between 2 and 60 then return jsonb_build_object('error','Say where it is.'); end if;
  if p_starts is null or p_starts < now()+interval '5 minutes' or p_starts > now()+interval '1 year' then return jsonb_build_object('error','Choose a date and time in the future, within one year.'); end if;
  if p_types is null or jsonb_typeof(p_types)<>'array' or jsonb_array_length(p_types) not between 1 and 5 then return jsonb_build_object('error','Add 1 to 5 ticket types.'); end if;
  if (select count(*) from public.events where organizer=uid and status='open' and starts_at > now()-interval '6 hours') >= 10 then return jsonb_build_object('error','You have 10 open events already.'); end if;
  begin
    for t in select * from jsonb_array_elements(p_types) loop
      tn := trim(coalesce(t->>'name','')); tp := (t->>'price')::bigint; tc := (t->>'cap')::int;
      if char_length(tn) not between 2 and 20 then return jsonb_build_object('error','Each ticket type needs a name (2 to 20 letters).'); end if;
      if lower(tn) = any(seen) then return jsonb_build_object('error','Two ticket types have the same name.'); end if;
      if tp is null or tp not between 100 and 500000 then return jsonb_build_object('error','Ticket prices must be NLe 1 to NLe 5,000.'); end if;
      if tc is null or tc not between 1 and 5000 then return jsonb_build_object('error','Each type can have 1 to 5,000 tickets.'); end if;
      seen := seen || lower(tn); cap := cap + tc; mn := least(coalesce(mn,tp),tp);
    end loop;
  exception when invalid_text_representation or numeric_value_out_of_range then
    return jsonb_build_object('error','Check the ticket prices and numbers.');
  end;
  if cap > 5000 then return jsonb_build_object('error','An event can have 5,000 tickets in total.'); end if;
  insert into public.events(organizer,name,place,starts_at,price,capacity) values (uid,trim(p_name),trim(p_place),p_starts,mn,cap) returning * into e;
  insert into public.ticket_types(event_id,name,price,capacity)
    select e.id, trim(x->>'name'), (x->>'price')::bigint, (x->>'cap')::int from jsonb_array_elements(p_types) x;
  return jsonb_build_object('ok',true,'id',e.id);
end $$;

-- the old call (one price, one number) still works and makes a single "Regular" type
create or replace function public.slp_event_create(p_name text, p_place text, p_starts timestamptz, p_price bigint, p_cap int) returns jsonb language sql security definer set search_path to '' as $$
  select public.slp_event_create(p_name,p_place,p_starts,jsonb_build_array(jsonb_build_object('name','Regular','price',p_price,'cap',p_cap)))
$$;

create or replace function public.slp_event_list() returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid();
begin
  if not exists(select 1 from public.profiles where id=uid) then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  return jsonb_build_object('kyc', private.kyc_ok(uid), 'events', coalesce((
    select jsonb_agg(jsonb_build_object('id',e.id,'name',e.name,'place',e.place,'at',e.starts_at,'price',e.price,'left',e.capacity-e.sold,'mine',e.organizer=uid,'by',split_part(p.name,' ',1),
      'types',(select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'price',t.price,'left',t.capacity-t.sold) order by t.price),'[]'::jsonb) from public.ticket_types t where t.event_id=e.id)) order by e.starts_at)
    from public.events e join public.profiles p on p.id=e.organizer
    where e.status='open' and e.starts_at > now()-interval '6 hours'), '[]'::jsonb));
end $$;

drop function if exists public.slp_ticket_buy(uuid,integer,text);
create function public.slp_ticket_buy(p_event uuid, p_qty int, p_pin text, p_type uuid default null, p_promo text default null) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); me public.profiles; org public.profiles; e public.events; tt public.ticket_types; pr public.promo_codes;
  unit bigint; fee_each bigint; total bigint; fee bigint; err text; i int; nt int; pc text := nullif(upper(trim(coalesce(p_promo,''))),''); label text;
begin
  if uid is null then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if p_qty is null or p_qty not between 1 and 5 then return jsonb_build_object('error','You can buy 1 to 5 tickets at a time.'); end if;
  select * into e from public.events where id=p_event for update;
  if not found or e.status<>'open' or e.starts_at < now()-interval '6 hours' then return jsonb_build_object('error','This event is not on sale.'); end if;
  if e.organizer=uid then return jsonb_build_object('error','You cannot buy tickets to your own event.'); end if;
  select count(*) into nt from public.ticket_types where event_id=e.id;
  if p_type is null then
    if nt<>1 then return jsonb_build_object('error','Choose a ticket type.'); end if;
    select * into tt from public.ticket_types where event_id=e.id for update;
  else
    select * into tt from public.ticket_types where id=p_type and event_id=e.id for update;
    if not found then return jsonb_build_object('error','Choose a ticket type.'); end if;
  end if;
  if tt.capacity-tt.sold <= 0 then return jsonb_build_object('error','Sold out.'); end if;
  if tt.capacity-tt.sold < p_qty then return jsonb_build_object('error','Only '||(tt.capacity-tt.sold)||' ticket(s) left.'); end if;
  if pc is not null then
    select * into pr from public.promo_codes where event_id=e.id and code=pc for update;
    if not found or not pr.active then return jsonb_build_object('error','That promo code is not valid.'); end if;
    if pr.used+p_qty > pr.max_uses then return jsonb_build_object('error', case when pr.max_uses-pr.used <= 0 then 'That promo code has been used up.' else 'Only '||(pr.max_uses-pr.used)||' use(s) left on that code.' end); end if;
  end if;
  unit := tt.price - case when pc is not null then round(tt.price*pr.percent/100.0)::bigint else 0 end;
  fee_each := round(unit*0.01)::bigint; total := unit*p_qty; fee := fee_each*p_qty;
  perform 1 from public.profiles where id in (uid,e.organizer) order by id for update;
  select * into me from public.profiles where id=uid;
  select * into org from public.profiles where id=e.organizer;
  if me.id is null or org.id is null then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if org.frozen then return jsonb_build_object('error','This event cannot take payments right now.'); end if;
  if total > private.tx_limit(uid) then return jsonb_build_object('error', case when private.kyc_ok(uid) then 'That is above the NLe 50,000 limit.' else 'Tier 1 limit is NLe 5,000. Verify your identity in Settings.' end); end if;
  if total+fee > me.balance then return jsonb_build_object('error','Not enough balance. You need '||private.le(total+fee)||'.'); end if;
  err := private.check_pin(uid,p_pin);
  if err is not null then return jsonb_build_object('error',err); end if;
  update public.profiles set balance=balance-(total+fee) where id=uid;
  update public.profiles set balance=balance+total where id=e.organizer;
  update public.events set sold=sold+p_qty where id=e.id;
  update public.ticket_types set sold=sold+p_qty where id=tt.id;
  if pc is not null then update public.promo_codes set used=used+p_qty where id=pr.id; end if;
  for i in 1..p_qty loop
    insert into public.tickets(event_id,user_id,code,price,fee,type_id,discount) values (e.id,uid,private.code(12),unit,fee_each,tt.id,tt.price-unit);
  end loop;
  label := e.name||case when nt>1 then ' ('||tt.name||')' else '' end||case when p_qty>1 then ' x'||p_qty else '' end;
  perform private.rec(uid,'bill','Ticket: '||label,total,fee);
  perform private.rec(e.organizer,'in','Tickets sold: '||label,total);
  perform private.note(uid,'Your ticket for '||e.name||' is ready. Open Tickets, then My tickets.');
  perform private.note(e.organizer,me.name||' bought '||p_qty||' ticket(s) for '||e.name||': '||private.le(total)||'.');
  return jsonb_build_object('ok',true,'qty',p_qty,'total',total,'fee',fee,'saved',(tt.price-unit)*p_qty);
end $$;

create function public.slp_promo_check(p_event uuid, p_code text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare pr public.promo_codes;
begin
  if not exists(select 1 from public.profiles where id=auth.uid()) then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  select * into pr from public.promo_codes where event_id=p_event and code=upper(trim(coalesce(p_code,'')));
  if not found or not pr.active or pr.used>=pr.max_uses then return jsonb_build_object('error','That promo code is not valid.'); end if;
  return jsonb_build_object('ok',true,'percent',pr.percent,'left',pr.max_uses-pr.used);
end $$;

create function public.slp_promo_create(p_event uuid, p_code text, p_percent int, p_max int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); c text := upper(trim(coalesce(p_code,'')));
begin
  if not exists(select 1 from public.events where id=p_event and organizer=uid and status='open') then return jsonb_build_object('error','Event not found.'); end if;
  if c !~ '^[A-Z0-9]{3,12}$' then return jsonb_build_object('error','The code is 3 to 12 letters or numbers.'); end if;
  if p_percent is null or p_percent not between 1 and 90 then return jsonb_build_object('error','The discount is 1% to 90%.'); end if;
  if p_max is null or p_max not between 1 and 5000 then return jsonb_build_object('error','Uses: 1 to 5,000.'); end if;
  if (select count(*) from public.promo_codes where event_id=p_event) >= 10 then return jsonb_build_object('error','An event can have 10 promo codes.'); end if;
  begin
    insert into public.promo_codes(event_id,code,percent,max_uses) values (p_event,c,p_percent,p_max);
  exception when unique_violation then return jsonb_build_object('error','You already have that code.'); end;
  return jsonb_build_object('ok',true);
end $$;

create function public.slp_promo_toggle(p_id uuid, p_active boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  update public.promo_codes set active=coalesce(p_active,false) where id=p_id and event_id in (select id from public.events where organizer=auth.uid());
  if not found then return jsonb_build_object('error','Promo code not found.'); end if;
  return jsonb_build_object('ok',true);
end $$;

create function public.slp_event_stats(p_event uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); e public.events;
begin
  select * into e from public.events where id=p_event and organizer=uid;
  if not found then return jsonb_build_object('error','Event not found.'); end if;
  return jsonb_build_object(
    'event', jsonb_build_object('id',e.id,'name',e.name,'place',e.place,'at',e.starts_at,'status',e.status),
    'sold', (select count(*) from public.tickets where event_id=e.id and status in ('valid','used')),
    'came', (select count(*) from public.tickets where event_id=e.id and status='used'),
    'waiting', (select count(*) from public.tickets where event_id=e.id and status='valid'),
    'refunded', (select count(*) from public.tickets where event_id=e.id and status='refunded'),
    'revenue', (select coalesce(sum(price),0) from public.tickets where event_id=e.id and status in ('valid','used')),
    'discount', (select coalesce(sum(discount),0) from public.tickets where event_id=e.id and status in ('valid','used')),
    'types', (select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'price',t.price,'cap',t.capacity,
        'sold',(select count(*) from public.tickets k where k.type_id=t.id and k.status in ('valid','used')),
        'came',(select count(*) from public.tickets k where k.type_id=t.id and k.status='used'),
        'revenue',(select coalesce(sum(k.price),0) from public.tickets k where k.type_id=t.id and k.status in ('valid','used'))) order by t.price),'[]'::jsonb) from public.ticket_types t where t.event_id=e.id),
    'promos', (select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'code',c.code,'percent',c.percent,'max',c.max_uses,'used',c.used,'active',c.active) order by c.created_at),'[]'::jsonb) from public.promo_codes c where c.event_id=e.id),
    'buyers', (select coalesce(jsonb_agg(b order by b.last desc),'[]'::jsonb) from (
        select p.name, count(*) n, count(*) filter (where k.status='used') came, sum(k.price) spent, max(k.created_at) last
        from public.tickets k join public.profiles p on p.id=k.user_id
        where k.event_id=e.id and k.status in ('valid','used') group by p.id,p.name order by max(k.created_at) desc limit 100) b));
end $$;

create or replace function public.slp_ticket_mine() returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid();
begin
  if not exists(select 1 from public.profiles where id=uid) then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  return jsonb_build_object('tickets', coalesce((
    select jsonb_agg(jsonb_build_object('id',t.id,'code',t.code,'status',t.status,'event',e.name,'place',e.place,'at',e.starts_at,'price',t.price,'type',ty.name,'cancelled',e.status='cancelled') order by t.created_at desc)
    from (select * from public.tickets where user_id=uid order by created_at desc limit 50) t join public.events e on e.id=t.event_id left join public.ticket_types ty on ty.id=t.type_id), '[]'::jsonb));
end $$;

revoke all on function public.slp_event_create(text,text,timestamptz,jsonb), public.slp_event_create(text,text,timestamptz,bigint,int), public.slp_event_list(), public.slp_ticket_buy(uuid,int,text,uuid,text), public.slp_promo_check(uuid,text), public.slp_promo_create(uuid,text,int,int), public.slp_promo_toggle(uuid,boolean), public.slp_event_stats(uuid), public.slp_ticket_mine() from public, anon;
grant execute on function public.slp_event_create(text,text,timestamptz,jsonb), public.slp_event_create(text,text,timestamptz,bigint,int), public.slp_event_list(), public.slp_ticket_buy(uuid,int,text,uuid,text), public.slp_promo_check(uuid,text), public.slp_promo_create(uuid,text,int,int), public.slp_promo_toggle(uuid,boolean), public.slp_event_stats(uuid), public.slp_ticket_mine() to authenticated;
