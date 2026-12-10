-- School API dashboard.
--   * test mode: test keys (slp_test_...) make test fee requests that can never move real money
--   * webhook deliveries: every attempt is recorded, and the owner can resend
--   * alerts: email the school owner when calls keep failing, or a key is used from a new address
--   * queries behind the "Requests", "Students" and "Webhooks" tabs in the app
-- Everything is reached only through server functions (service_role).

-- ---------- columns and tables ----------
alter table public.school_keys add column mode text not null default 'live' check (mode in ('live','test'));
alter table public.school_invoices add column mode text not null default 'live' check (mode in ('live','test'));
alter table public.schools add column alerts_on boolean not null default true;
alter table public.school_api_log add column ip text check (ip is null or char_length(ip) <= 45);

-- a test fee request and a real one may use the same reference
alter table public.school_invoices drop constraint school_invoices_school_id_reference_key;
alter table public.school_invoices add constraint school_invoices_school_mode_reference_key unique (school_id, mode, reference);

create table public.school_deliveries(
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete cascade,
  invoice_id uuid references public.school_invoices(id) on delete cascade,
  attempt int not null,
  ok boolean not null,
  http_status int,
  error text check (error is null or char_length(error) <= 160),
  created_at timestamptz not null default now());
create index on public.school_deliveries(school_id, id desc);
create index on public.school_deliveries(invoice_id, created_at desc);

create table public.school_alerts(
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete cascade,
  kind text not null check (kind in ('failures','new_ip')),
  ref text,
  created_at timestamptz not null default now());
create index on public.school_alerts(school_id, kind, created_at desc);

alter table public.school_deliveries enable row level security;
alter table public.school_alerts enable row level security;
revoke all on public.school_deliveries, public.school_alerts from anon, authenticated;

-- ---------- shared shape of a fee request ----------
create or replace function private.school_json(i public.school_invoices) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('id',i.id,'code',i.code,'status',i.status,'livemode',i.mode='live','student_id',i.student_id,'student_name',i.student_name,
    'amount',i.amount,'currency','SLE','description',i.description,'reference',i.reference,
    'created_at',i.created_at,'paid_at',i.paid_at) $$;

-- ---------- keys ----------
-- Test keys are refused by the old key check, so a server that has not been updated yet can never treat one as live.
create or replace function public.slp_school_auth(p_key text) returns uuid language sql security definer set search_path='' as $$
  update public.school_keys set last_used_at=now()
  where key_hash=encode(extensions.digest(coalesce(p_key,''),'sha256'),'hex') and revoked_at is null and mode='live'
    and school_id in (select s.id from public.schools s join public.profiles p on p.id=s.owner where not p.frozen)
  returning school_id $$;

create function public.slp_school_key_check(p_key text) returns jsonb language sql security definer set search_path='' as $$
  with k as (
    update public.school_keys set last_used_at=now()
    where key_hash=encode(extensions.digest(coalesce(p_key,''),'sha256'),'hex') and revoked_at is null
      and school_id in (select s.id from public.schools s join public.profiles p on p.id=s.owner where not p.frozen)
    returning id, school_id, mode)
  select jsonb_build_object('school',school_id,'key_id',id,'mode',mode) from k $$;

drop function public.slp_school_key_new(uuid,text,text);
create function public.slp_school_key_new(uid uuid, p_label text, p_pin text, p_mode text default 'live') returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.schools; k text; err text; m text := coalesce(p_mode,'live');
begin
  select * into s from public.schools where owner=uid;
  if not found then return jsonb_build_object('error','Register your school first.'); end if;
  if m not in ('live','test') then return jsonb_build_object('error','Unknown key type.'); end if;
  if char_length(trim(coalesce(p_label,''))) not between 1 and 30 then return jsonb_build_object('error','Give the key a name, like "Fee system".'); end if;
  if (select count(*) from public.school_keys where school_id=s.id and revoked_at is null and mode=m) >= (case when m='live' then 5 else 3 end) then
    return jsonb_build_object('error',case when m='live' then 'You have 5 active keys. Revoke one first.' else 'You have 3 active test keys. Revoke one first.' end); end if;
  -- a test key cannot touch real money, so it needs no PIN
  if m='live' then
    err := private.check_pin(uid,p_pin);
    if err is not null then return jsonb_build_object('error',err); end if;
  end if;
  k := 'slp_'||m||'_' || encode(extensions.gen_random_bytes(24),'hex');
  insert into public.school_keys(school_id,label,hint,key_hash,mode) values (s.id,trim(p_label),right(k,4),encode(extensions.digest(k,'sha256'),'hex'),m);
  return jsonb_build_object('key',k);
end $$;

-- ---------- fee requests (live and test never mix) ----------
drop function public.slp_school_invoice_new(uuid,text,text,bigint,text,text);
create function public.slp_school_invoice_new(p_school uuid, p_student_id text, p_student_name text, p_amount bigint, p_desc text, p_ref text, p_mode text default 'live') returns jsonb language plpgsql security definer set search_path='' as $$
declare i public.school_invoices; c text; n int := 0; ref text := nullif(trim(coalesce(p_ref,'')),''); m text := coalesce(p_mode,'live');
begin
  if char_length(trim(coalesce(p_student_id,''))) not between 1 and 40 then return jsonb_build_object('error','student_id is required (1 to 40 characters).','status',422); end if;
  if char_length(trim(coalesce(p_student_name,''))) not between 2 and 60 then return jsonb_build_object('error','student_name is required (2 to 60 characters).','status',422); end if;
  if p_amount is null or p_amount not between 100 and 5000000 then return jsonb_build_object('error','amount must be a whole number of cents from 100 (NLe 1) to 5000000 (NLe 50,000).','status',422); end if;
  if char_length(coalesce(p_desc,'')) > 80 then return jsonb_build_object('error','description is at most 80 characters.','status',422); end if;
  if ref is not null and char_length(ref) > 60 then return jsonb_build_object('error','reference is at most 60 characters.','status',422); end if;
  if ref is not null then
    select * into i from public.school_invoices where school_id=p_school and mode=m and reference=ref;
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
  insert into public.school_invoices(school_id,code,student_id,student_name,amount,description,reference,mode)
    values (p_school,c,trim(p_student_id),trim(p_student_name),p_amount,trim(coalesce(p_desc,'')),ref,m) returning * into i;
  return private.school_json(i);
end $$;

drop function public.slp_school_invoice_get(uuid,uuid);
create function public.slp_school_invoice_get(p_school uuid, p_id uuid, p_mode text default 'live') returns jsonb language sql security definer set search_path='' as $$
  select private.school_json(i) from public.school_invoices i where i.school_id=p_school and i.id=p_id and i.mode=coalesce(p_mode,'live') $$;

drop function public.slp_school_invoice_list(uuid,text,text,int);
create function public.slp_school_invoice_list(p_school uuid, p_student text, p_status text, p_limit int, p_mode text default 'live') returns jsonb language sql security definer set search_path='' as $$
  select coalesce(jsonb_agg(x),'[]'::jsonb) from (
    select private.school_json(i) x from public.school_invoices i
    where i.school_id=p_school and i.mode=coalesce(p_mode,'live') and (p_student is null or i.student_id=p_student) and (p_status is null or i.status=p_status)
    order by i.created_at desc limit least(greatest(coalesce(p_limit,20),1),100)) q $$;

drop function public.slp_school_invoice_cancel(uuid,uuid);
create function public.slp_school_invoice_cancel(p_school uuid, p_id uuid, p_mode text default 'live') returns jsonb language plpgsql security definer set search_path='' as $$
declare i public.school_invoices;
begin
  select * into i from public.school_invoices where school_id=p_school and id=p_id and mode=coalesce(p_mode,'live') for update;
  if not found then return jsonb_build_object('error','No fee request with that id.','status',404); end if;
  if i.status='paid' then return jsonb_build_object('error','This fee was already paid.','status',409); end if;
  update public.school_invoices set status='cancelled' where id=i.id returning * into i;
  return private.school_json(i);
end $$;

-- ---------- parents can never pay a test code with real money ----------
create or replace function public.slp_school_lookup(p_code text) returns jsonb language plpgsql security definer set search_path='' as $$
declare i public.school_invoices; s public.schools;
begin
  select * into i from public.school_invoices where code=upper(trim(coalesce(p_code,''))) and mode='live';
  if not found then return jsonb_build_object('error','No fee request has that code.'); end if;
  select * into s from public.schools where id=i.school_id;
  return jsonb_build_object('invoice', private.school_json(i) || jsonb_build_object('school',s.name));
end $$;

create or replace function public.slp_school_pay(uid uuid, p_code text, p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare i public.school_invoices; s public.schools; me public.profiles; boss public.profiles; err text;
begin
  select * into i from public.school_invoices where code=upper(trim(coalesce(p_code,''))) and mode='live' for update;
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

-- Sandbox: the owner marks a test fee request as paid. No money moves, no one is charged.
create function public.slp_school_test_pay(uid uuid, p_invoice uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare i public.school_invoices;
begin
  select i2.* into i from public.school_invoices i2 join public.schools s on s.id=i2.school_id
    where i2.id=p_invoice and s.owner=uid and i2.mode='test' for update of i2;
  if not found then return jsonb_build_object('error','No test fee request with that id.'); end if;
  if i.status<>'pending' then return jsonb_build_object('error','That test fee request is already '||i.status||'.'); end if;
  update public.school_invoices set status='paid', paid_at=now() where id=i.id;
  return jsonb_build_object('id',i.id);
end $$;

-- ---------- webhooks ----------
create or replace function public.slp_school_hook(p_invoice uuid) returns jsonb language sql security definer set search_path='' as $$
  select jsonb_build_object('url',s.webhook_url,'secret',s.webhook_secret,'event',
    jsonb_build_object('event','invoice.paid','livemode',i.mode='live','data',private.school_json(i)))
  from public.school_invoices i join public.schools s on s.id=i.school_id where i.id=p_invoice and i.status='paid' $$;

create function public.slp_school_delivery(p_invoice uuid, p_attempt int, p_ok boolean, p_status int, p_error text) returns void language plpgsql security definer set search_path='' as $$
declare sid uuid;
begin
  select school_id into sid from public.school_invoices where id=p_invoice;
  if sid is null then return; end if;
  insert into public.school_deliveries(school_id,invoice_id,attempt,ok,http_status,error) values (sid,p_invoice,p_attempt,p_ok,p_status,left(p_error,160));
  if random() < 0.02 then delete from public.school_deliveries where school_id=sid and created_at < now() - interval '30 days'; end if;
end $$;

-- Can this owner resend the webhook for this fee request? (at most 6 attempts a minute)
create function public.slp_school_resend_check(uid uuid, p_invoice uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare i public.school_invoices; s public.schools;
begin
  select * into s from public.schools where owner=uid;
  if not found then return jsonb_build_object('error','Register your school first.'); end if;
  select * into i from public.school_invoices where id=p_invoice and school_id=s.id;
  if not found or i.status<>'paid' then return jsonb_build_object('error','Only a paid fee request has an alert to resend.'); end if;
  if s.webhook_url is null then return jsonb_build_object('error','Set a webhook address first.'); end if;
  if (select count(*) from public.school_deliveries where invoice_id=i.id and created_at>now()-interval '1 minute') >= 6 then
    return jsonb_build_object('error','Too many tries. Wait a minute.'); end if;
  return jsonb_build_object('ok',true);
end $$;

create function public.slp_school_deliveries(uid uuid, p_limit int) returns jsonb language sql security definer set search_path='' as $$
  select coalesce(jsonb_agg(x),'[]'::jsonb) from (
    select jsonb_build_object('id',d.id,'time',d.created_at,'ok',d.ok,'http_status',d.http_status,'error',d.error,'attempt',d.attempt,
      'invoice_id',i.id,'code',i.code,'student_name',i.student_name,'amount',i.amount,'test',i.mode='test') x
    from public.school_deliveries d join public.schools s on s.id=d.school_id and s.owner=uid
    left join public.school_invoices i on i.id=d.invoice_id
    order by d.id desc limit least(greatest(coalesce(p_limit,30),1),100)) q $$;

-- ---------- request log, alerts ----------
drop function public.slp_school_log(uuid,text,text,text,int,text);
create function public.slp_school_log(p_school uuid, p_key text, p_method text, p_path text, p_status int, p_detail text, p_ip text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare kid uuid; klabel text; s public.schools; v_ip text := nullif(left(trim(coalesce(p_ip,'')),45),''); seen boolean := false; hist boolean := false; failed int; alert jsonb := null;
begin
  select * into s from public.schools where id=p_school;
  select k.id, k.label into kid, klabel from public.school_keys k
    where k.key_hash=encode(extensions.digest(coalesce(p_key,''),'sha256'),'hex') and k.school_id=p_school;
  -- history has to be read before this call is added to it
  if kid is not null and v_ip is not null then
    select exists(select 1 from public.school_api_log where key_id=kid and ip=v_ip and created_at>now()-interval '30 days') into seen;
    select exists(select 1 from public.school_api_log where key_id=kid and ip is not null and created_at>now()-interval '30 days') into hist;
  end if;
  insert into public.school_api_log(school_id,key_id,method,path,status,detail,ip)
    values (p_school,kid,left(coalesce(p_method,''),10),left(coalesce(p_path,''),120),p_status,left(p_detail,160),v_ip);
  if random() < 0.02 then
    delete from public.school_api_log where school_id=p_school and created_at < now() - interval '30 days';
    delete from public.school_alerts where school_id=p_school and created_at < now() - interval '90 days';
  end if;
  if s.alerts_on then
    if hist and not seen and not exists(select 1 from public.school_alerts where school_id=p_school and kind='new_ip' and ref=v_ip and created_at>now()-interval '30 days') then
      insert into public.school_alerts(school_id,kind,ref) values (p_school,'new_ip',v_ip);
      alert := jsonb_build_object('kind','new_ip','ip',v_ip,'key',klabel);
    elsif p_status >= 400 then
      select count(*) into failed from public.school_api_log where school_id=p_school and status>=400 and created_at>now()-interval '10 minutes';
      if failed >= 10 and not exists(select 1 from public.school_alerts where school_id=p_school and kind='failures' and created_at>now()-interval '60 minutes') then
        insert into public.school_alerts(school_id,kind) values (p_school,'failures');
        alert := jsonb_build_object('kind','failures','count',failed,'last',left(p_detail,160));
      end if;
    end if;
  end if;
  if alert is not null then
    alert := alert || jsonb_build_object('school',s.name,'to',(select email from public.profiles where id=s.owner));
  end if;
  return coalesce(alert,'{}'::jsonb);
end $$;

create function public.slp_school_requests_owner(uid uuid, p_limit int, p_errors boolean, p_before bigint) returns jsonb language sql security definer set search_path='' as $$
  select coalesce(jsonb_agg(x),'[]'::jsonb) from (
    select jsonb_build_object('id',l.id,'time',l.created_at,'method',l.method,'path',l.path,'status',l.status,'detail',l.detail,'ip',l.ip,
      'key_id',k.id,'key',k.label,'hint',k.hint,'test',k.mode='test','revoked',k.revoked_at is not null) x
    from public.school_api_log l join public.schools s on s.id=l.school_id and s.owner=uid
    left join public.school_keys k on k.id=l.key_id
    where (not coalesce(p_errors,false) or l.status>=400) and (p_before is null or l.id<p_before)
    order by l.id desc limit least(greatest(coalesce(p_limit,30),1),100)) q $$;

create function public.slp_school_alerts_set(uid uuid, p_on boolean) returns jsonb language plpgsql security definer set search_path='' as $$
begin
  update public.schools set alerts_on=coalesce(p_on,true) where owner=uid;
  if not found then return jsonb_build_object('error','Register your school first.'); end if;
  return '{}'::jsonb;
end $$;

-- ---------- students and payments (live fee requests only) ----------
create function public.slp_school_students(uid uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.schools;
begin
  select * into s from public.schools where owner=uid;
  if not found then return jsonb_build_object('students','[]'::jsonb,'days','[]'::jsonb); end if;
  return jsonb_build_object(
    'students', coalesce((select jsonb_agg(x order by (x->>'pending_total')::bigint desc, x->>'name') from (
        select jsonb_build_object('student_id',student_id,'name',(array_agg(student_name order by created_at desc))[1],
          'paid_total',coalesce(sum(amount) filter (where status='paid'),0),'paid_count',count(*) filter (where status='paid'),
          'pending_total',coalesce(sum(amount) filter (where status='pending'),0),'pending_count',count(*) filter (where status='pending'),
          'last_paid_at',max(paid_at)) x
        from public.school_invoices where school_id=s.id and mode='live' and status<>'cancelled'
        group by student_id order by max(created_at) desc limit 200) q),'[]'::jsonb),
    'days', coalesce((select jsonb_agg(jsonb_build_object('day',g.d::date,'total',coalesce(p.t,0)) order by g.d)
        from generate_series(current_date-13,current_date,interval '1 day') g(d)
        left join (select paid_at::date pd, sum(amount) t from public.school_invoices
                   where school_id=s.id and mode='live' and status='paid' and paid_at>=current_date-13 group by 1) p on p.pd=g.d::date),'[]'::jsonb));
end $$;

-- ---------- the owner's overview ----------
create or replace function public.slp_school_state(uid uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.schools;
begin
  select * into s from public.schools where owner=uid;
  if not found then return jsonb_build_object('school', null); end if;
  return jsonb_build_object('school', jsonb_build_object('id',s.id,'name',s.name,'webhook_url',s.webhook_url,'webhook_secret',s.webhook_secret,'alerts_on',s.alerts_on),
    'keys', coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'label',k.label,'hint',k.hint,'test',k.mode='test','created_at',k.created_at,'last_used_at',k.last_used_at) order by k.created_at desc)
      from public.school_keys k where k.school_id=s.id and k.revoked_at is null),'[]'::jsonb),
    'invoices', coalesce((select jsonb_agg(x) from (select private.school_json(i) || jsonb_build_object('webhook_ok',i.webhook_ok) x from public.school_invoices i
      where i.school_id=s.id and i.mode='live' order by i.created_at desc limit 50) q),'[]'::jsonb),
    'test_invoices', coalesce((select jsonb_agg(x) from (select private.school_json(i) x from public.school_invoices i
      where i.school_id=s.id and i.mode='test' order by i.created_at desc limit 20) q),'[]'::jsonb),
    'alerts', coalesce((select jsonb_agg(jsonb_build_object('kind',a.kind,'ref',a.ref,'time',a.created_at) order by a.id desc)
      from (select * from public.school_alerts where school_id=s.id order by id desc limit 5) a),'[]'::jsonb),
    'stats', jsonb_build_object(
      'paid_count',(select count(*) from public.school_invoices where school_id=s.id and mode='live' and status='paid'),
      'paid_total',(select coalesce(sum(amount),0) from public.school_invoices where school_id=s.id and mode='live' and status='paid'),
      'pending_count',(select count(*) from public.school_invoices where school_id=s.id and mode='live' and status='pending'),
      'calls_today',(select count(*) from public.school_api_log where school_id=s.id and created_at>=current_date),
      'errors_today',(select count(*) from public.school_api_log where school_id=s.id and created_at>=current_date and status>=400)));
end $$;

-- ---------- permissions ----------
revoke execute on function
  public.slp_school_key_check(text), public.slp_school_key_new(uuid,text,text,text),
  public.slp_school_invoice_new(uuid,text,text,bigint,text,text,text), public.slp_school_invoice_get(uuid,uuid,text),
  public.slp_school_invoice_list(uuid,text,text,int,text), public.slp_school_invoice_cancel(uuid,uuid,text),
  public.slp_school_test_pay(uuid,uuid), public.slp_school_delivery(uuid,int,boolean,int,text),
  public.slp_school_resend_check(uuid,uuid), public.slp_school_deliveries(uuid,int),
  public.slp_school_log(uuid,text,text,text,int,text,text), public.slp_school_requests_owner(uuid,int,boolean,bigint),
  public.slp_school_alerts_set(uuid,boolean), public.slp_school_students(uuid)
  from public, anon, authenticated;
grant execute on function
  public.slp_school_key_check(text), public.slp_school_key_new(uuid,text,text,text),
  public.slp_school_invoice_new(uuid,text,text,bigint,text,text,text), public.slp_school_invoice_get(uuid,uuid,text),
  public.slp_school_invoice_list(uuid,text,text,int,text), public.slp_school_invoice_cancel(uuid,uuid,text),
  public.slp_school_test_pay(uuid,uuid), public.slp_school_delivery(uuid,int,boolean,int,text),
  public.slp_school_resend_check(uuid,uuid), public.slp_school_deliveries(uuid,int),
  public.slp_school_log(uuid,text,text,text,int,text,text), public.slp_school_requests_owner(uuid,int,boolean,bigint),
  public.slp_school_alerts_set(uuid,boolean), public.slp_school_students(uuid)
  to service_role;
