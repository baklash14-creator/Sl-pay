-- School fee payments.
-- A verified SL Pay user registers a school and gets API keys. The school's own system calls the SL Pay API to
-- create a fee request (invoice) for a student. A parent pays it in the SL Pay app with the 8-character code and
-- their PIN. The money goes straight into the school owner's wallet and the school is told by webhook (or can ask).
-- Everything here is reached only through server functions (service_role); the browser can touch none of it.

create table public.schools(
  id uuid primary key default gen_random_uuid(),
  owner uuid not null unique references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 3 and 60),
  webhook_url text check (webhook_url is null or (webhook_url ~ '^https://' and char_length(webhook_url) <= 300)),
  webhook_secret text not null default encode(extensions.gen_random_bytes(24),'hex'),
  created_at timestamptz not null default now());

-- Only a SHA-256 hash of each key is stored. The key itself is shown once, when it is made.
create table public.school_keys(
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 30),
  hint text not null,
  key_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz);
create index on public.school_keys(school_id);

create table public.school_invoices(
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  code text not null unique,
  student_id text not null check (char_length(student_id) between 1 and 40),
  student_name text not null check (char_length(student_name) between 2 and 60),
  amount bigint not null check (amount between 100 and 5000000),
  description text not null default '' check (char_length(description) <= 80),
  reference text check (reference is null or char_length(reference) between 1 and 60),
  status text not null default 'pending' check (status in ('pending','paid','cancelled')),
  paid_by uuid references public.profiles(id) on delete set null,
  paid_at timestamptz,
  webhook_ok boolean,
  created_at timestamptz not null default now(),
  unique (school_id, reference));
create index on public.school_invoices(school_id, created_at desc);
create index on public.school_invoices(school_id, student_id);

alter table public.schools enable row level security;
alter table public.school_keys enable row level security;
alter table public.school_invoices enable row level security;
revoke all on public.schools, public.school_keys, public.school_invoices from anon, authenticated;

create function private.school_json(i public.school_invoices) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('id',i.id,'code',i.code,'status',i.status,'student_id',i.student_id,'student_name',i.student_name,
    'amount',i.amount,'currency','SLE','description',i.description,'reference',i.reference,
    'created_at',i.created_at,'paid_at',i.paid_at) $$;

-- ---------- the school owner (called by the signed-in edge function) ----------
create function public.slp_school_create(uid uuid, p_name text) returns jsonb language plpgsql security definer set search_path='' as $$
declare me public.profiles;
begin
  select * into me from public.profiles where id=uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if not me.email_verified then return jsonb_build_object('error','Confirm your email in Settings first (Tier 2).'); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if char_length(trim(coalesce(p_name,''))) not between 3 and 60 then return jsonb_build_object('error','Enter the school name (3 to 60 letters).'); end if;
  if exists(select 1 from public.schools where owner=uid) then return jsonb_build_object('error','You already have a school.'); end if;
  insert into public.schools(owner,name) values (uid,trim(p_name));
  return '{}'::jsonb;
end $$;

create function public.slp_school_state(uid uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.schools;
begin
  select * into s from public.schools where owner=uid;
  if not found then return jsonb_build_object('school', null); end if;
  return jsonb_build_object('school', jsonb_build_object('id',s.id,'name',s.name,'webhook_url',s.webhook_url,'webhook_secret',s.webhook_secret),
    'keys', coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'label',k.label,'hint',k.hint,'created_at',k.created_at,'last_used_at',k.last_used_at) order by k.created_at desc)
      from public.school_keys k where k.school_id=s.id and k.revoked_at is null),'[]'::jsonb),
    'invoices', coalesce((select jsonb_agg(x) from (select private.school_json(i) || jsonb_build_object('webhook_ok',i.webhook_ok) x from public.school_invoices i
      where i.school_id=s.id order by i.created_at desc limit 50) q),'[]'::jsonb),
    'stats', jsonb_build_object(
      'paid_count',(select count(*) from public.school_invoices where school_id=s.id and status='paid'),
      'paid_total',(select coalesce(sum(amount),0) from public.school_invoices where school_id=s.id and status='paid'),
      'pending_count',(select count(*) from public.school_invoices where school_id=s.id and status='pending')));
end $$;

-- Returns the new key once. PIN required so a stolen unlocked phone cannot mint keys.
create function public.slp_school_key_new(uid uuid, p_label text, p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.schools; k text; err text;
begin
  select * into s from public.schools where owner=uid;
  if not found then return jsonb_build_object('error','Register your school first.'); end if;
  if char_length(trim(coalesce(p_label,''))) not between 1 and 30 then return jsonb_build_object('error','Give the key a name, like "Fee system".'); end if;
  if (select count(*) from public.school_keys where school_id=s.id and revoked_at is null) >= 5 then return jsonb_build_object('error','You have 5 active keys. Revoke one first.'); end if;
  err := private.check_pin(uid,p_pin);
  if err is not null then return jsonb_build_object('error',err); end if;
  k := 'slp_live_' || encode(extensions.gen_random_bytes(24),'hex');
  insert into public.school_keys(school_id,label,hint,key_hash) values (s.id,trim(p_label),right(k,4),encode(extensions.digest(k,'sha256'),'hex'));
  return jsonb_build_object('key',k);
end $$;

create function public.slp_school_key_revoke(uid uuid, p_id uuid, p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare err text;
begin
  err := private.check_pin(uid,p_pin);
  if err is not null then return jsonb_build_object('error',err); end if;
  update public.school_keys set revoked_at=now() where id=p_id and revoked_at is null and school_id in (select id from public.schools where owner=uid);
  return '{}'::jsonb;
end $$;

create function public.slp_school_webhook(uid uuid, p_url text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u text := nullif(trim(coalesce(p_url,'')),'');
begin
  if u is not null and (u !~ '^https://[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?(:[0-9]{2,5})?(/[^\s]*)?$' or char_length(u) > 300
      or u ~* '^https://(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2[0-9]|3[01])\.|0\.|[0-9.]+(:|/|$))' or u ~* '\.(local|internal|localhost)(:|/|$)' or u !~ '\.') then
    return jsonb_build_object('error','Use a public https:// address, like https://school.edu.sl/slpay-webhook.'); end if;
  update public.schools set webhook_url=u where owner=uid;
  if not found then return jsonb_build_object('error','Register your school first.'); end if;
  return '{}'::jsonb;
end $$;

-- ---------- the parent ----------
create function public.slp_school_lookup(p_code text) returns jsonb language plpgsql security definer set search_path='' as $$
declare i public.school_invoices; s public.schools;
begin
  select * into i from public.school_invoices where code=upper(trim(coalesce(p_code,'')));
  if not found then return jsonb_build_object('error','No fee request has that code.'); end if;
  select * into s from public.schools where id=i.school_id;
  return jsonb_build_object('invoice', private.school_json(i) || jsonb_build_object('school',s.name));
end $$;

create function public.slp_school_pay(uid uuid, p_code text, p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare i public.school_invoices; s public.schools; me public.profiles; boss public.profiles; err text;
begin
  select * into i from public.school_invoices where code=upper(trim(coalesce(p_code,''))) for update;
  if not found then return jsonb_build_object('error','No fee request has that code.'); end if;
  if i.status='paid' then return jsonb_build_object('error','This fee was already paid.'); end if;
  if i.status<>'pending' then return jsonb_build_object('error','The school cancelled this fee request.'); end if;
  select * into s from public.schools where id=i.school_id;
  if s.owner=uid then return jsonb_build_object('error','You cannot pay your own school.'); end if;
  perform 1 from public.profiles where id in (uid,s.owner) order by id for update;
  select * into me from public.profiles where id=uid;
  select * into boss from public.profiles where id=s.owner;
  if not found or me.id is null then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if boss.frozen then return jsonb_build_object('error','This school cannot receive payments right now.'); end if;
  if i.amount > (case when me.email_verified then 5000000 else 500000 end) then
    return jsonb_build_object('error', case when me.email_verified then 'That is above the NLe 50,000 limit.' else 'Tier 1 limit is NLe 5,000. Confirm your email in Settings.' end); end if;
  if i.amount > me.balance then return jsonb_build_object('error','Not enough balance. Add money first.'); end if;
  err := private.check_pin(uid,p_pin);
  if err is not null then return jsonb_build_object('error',err); end if;
  update public.profiles set balance=balance-i.amount where id=uid;
  update public.profiles set balance=balance+i.amount where id=s.owner;
  update public.school_invoices set status='paid', paid_by=uid, paid_at=now() where id=i.id returning * into i;
  perform private.rec(uid,'bill','School fees: '||s.name||', '||i.student_name,i.amount);
  perform private.rec(s.owner,'in','School fees: '||i.student_name||' ('||i.student_id||')',i.amount);
  perform private.note(uid,'School fees for '||i.student_name||' paid: '||private.le(i.amount)||'.');
  perform private.note(s.owner,private.le(i.amount)||' school fees received for '||i.student_name||' from '||me.name||'.');
  return jsonb_build_object('id',i.id,'title','School fees: '||s.name||', '||i.student_name,'amount',i.amount);
end $$;

-- Payload for the webhook, with the school's address and secret. Called by the server after a payment.
create function public.slp_school_hook(p_invoice uuid) returns jsonb language sql security definer set search_path='' as $$
  select jsonb_build_object('url',s.webhook_url,'secret',s.webhook_secret,'event',
    jsonb_build_object('event','invoice.paid','data',private.school_json(i)))
  from public.school_invoices i join public.schools s on s.id=i.school_id where i.id=p_invoice and i.status='paid' $$;

create function public.slp_school_hook_result(p_invoice uuid, p_ok boolean) returns void language sql security definer set search_path='' as $$
  update public.school_invoices set webhook_ok=p_ok where id=p_invoice $$;

-- ---------- the school's own system (API key) ----------
create function public.slp_school_auth(p_key text) returns uuid language sql security definer set search_path='' as $$
  update public.school_keys set last_used_at=now()
  where key_hash=encode(extensions.digest(coalesce(p_key,''),'sha256'),'hex') and revoked_at is null
    and school_id in (select s.id from public.schools s join public.profiles p on p.id=s.owner where not p.frozen)
  returning school_id $$;

create function public.slp_school_invoice_new(p_school uuid, p_student_id text, p_student_name text, p_amount bigint, p_desc text, p_ref text) returns jsonb language plpgsql security definer set search_path='' as $$
declare i public.school_invoices; c text; n int := 0; ref text := nullif(trim(coalesce(p_ref,'')),'');
begin
  if char_length(trim(coalesce(p_student_id,''))) not between 1 and 40 then return jsonb_build_object('error','student_id is required (1 to 40 characters).','status',422); end if;
  if char_length(trim(coalesce(p_student_name,''))) not between 2 and 60 then return jsonb_build_object('error','student_name is required (2 to 60 characters).','status',422); end if;
  if p_amount is null or p_amount not between 100 and 5000000 then return jsonb_build_object('error','amount must be a whole number of cents from 100 (NLe 1) to 5000000 (NLe 50,000).','status',422); end if;
  if char_length(coalesce(p_desc,'')) > 80 then return jsonb_build_object('error','description is at most 80 characters.','status',422); end if;
  if ref is not null and char_length(ref) > 60 then return jsonb_build_object('error','reference is at most 60 characters.','status',422); end if;
  if ref is not null then
    select * into i from public.school_invoices where school_id=p_school and reference=ref;
    if found then
      if i.student_id=trim(p_student_id) and i.amount=p_amount then return private.school_json(i) || jsonb_build_object('replay',true); end if;
      return jsonb_build_object('error','That reference was already used for a different fee request.','status',409);
    end if;
  end if;
  if (select count(*) from public.school_invoices where school_id=p_school and created_at>now()-interval '1 minute') >= 120 then
    return jsonb_build_object('error','Too many requests. Slow down.','status',429); end if;
  loop
    c := private.code(8); n := n+1;
    exit when not exists(select 1 from public.school_invoices where code=c) or n>5;
  end loop;
  insert into public.school_invoices(school_id,code,student_id,student_name,amount,description,reference)
    values (p_school,c,trim(p_student_id),trim(p_student_name),p_amount,trim(coalesce(p_desc,'')),ref) returning * into i;
  return private.school_json(i);
end $$;

create function public.slp_school_invoice_get(p_school uuid, p_id uuid) returns jsonb language sql security definer set search_path='' as $$
  select private.school_json(i) from public.school_invoices i where i.school_id=p_school and i.id=p_id $$;

create function public.slp_school_invoice_list(p_school uuid, p_student text, p_status text, p_limit int) returns jsonb language sql security definer set search_path='' as $$
  select coalesce(jsonb_agg(x),'[]'::jsonb) from (
    select private.school_json(i) x from public.school_invoices i
    where i.school_id=p_school and (p_student is null or i.student_id=p_student) and (p_status is null or i.status=p_status)
    order by i.created_at desc limit least(greatest(coalesce(p_limit,20),1),100)) q $$;

create function public.slp_school_invoice_cancel(p_school uuid, p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare i public.school_invoices;
begin
  select * into i from public.school_invoices where school_id=p_school and id=p_id for update;
  if not found then return jsonb_build_object('error','No fee request with that id.','status',404); end if;
  if i.status='paid' then return jsonb_build_object('error','This fee was already paid.','status',409); end if;
  update public.school_invoices set status='cancelled' where id=i.id returning * into i;
  return private.school_json(i);
end $$;

revoke execute on function
  public.slp_school_create(uuid,text), public.slp_school_state(uuid), public.slp_school_key_new(uuid,text,text),
  public.slp_school_key_revoke(uuid,uuid,text), public.slp_school_webhook(uuid,text), public.slp_school_lookup(text),
  public.slp_school_pay(uuid,text,text), public.slp_school_hook(uuid), public.slp_school_hook_result(uuid,boolean),
  public.slp_school_auth(text), public.slp_school_invoice_new(uuid,text,text,bigint,text,text), public.slp_school_invoice_get(uuid,uuid),
  public.slp_school_invoice_list(uuid,text,text,int), public.slp_school_invoice_cancel(uuid,uuid)
  from public, anon, authenticated;
grant execute on function
  public.slp_school_create(uuid,text), public.slp_school_state(uuid), public.slp_school_key_new(uuid,text,text),
  public.slp_school_key_revoke(uuid,uuid,text), public.slp_school_webhook(uuid,text), public.slp_school_lookup(text),
  public.slp_school_pay(uuid,text,text), public.slp_school_hook(uuid), public.slp_school_hook_result(uuid,boolean),
  public.slp_school_auth(text), public.slp_school_invoice_new(uuid,text,text,bigint,text,text), public.slp_school_invoice_get(uuid,uuid),
  public.slp_school_invoice_list(uuid,text,text,int), public.slp_school_invoice_cancel(uuid,uuid)
  to service_role;
