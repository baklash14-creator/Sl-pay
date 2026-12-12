-- KYC: a user sends ID details, a photo of the ID and a selfie; an admin approves. The screens are in kyc.js.
-- Only an approved KYC raises the limit per payment from NLe 5,000 to NLe 50,000 (a confirmed email no longer does).

create table public.kyc (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 3 and 60),
  dob date not null,
  id_type text not null check (id_type in ('nin','passport','voter','licence')),
  id_number text not null check (id_number ~ '^[A-Z0-9/-]{4,30}$'),
  id_photo text not null,
  selfie text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text not null default '' check (char_length(admin_note) <= 200),
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index kyc_one_id on public.kyc(id_type, id_number) where status='approved';
create index kyc_pending on public.kyc(created_at) where status='pending';
alter table public.kyc enable row level security;
revoke all on public.kyc from anon, authenticated;

create function private.kyc_ok(u uuid) returns boolean language sql stable set search_path='' as $$
  select exists(select 1 from public.kyc where user_id=u and status='approved') $$;
create function private.tx_limit(u uuid) returns bigint language sql stable set search_path='' as $$
  select case when private.kyc_ok(u) then 5000000 else 500000 end::bigint $$;
create function private.kyc_status(u uuid) returns text language sql stable set search_path='' as $$
  select coalesce((select status from public.kyc where user_id=u),'none') $$;

-- Used by the storage rules below, so signed-in users must be able to run them. They only answer about the caller.
create function public.slp_kyc_admin() returns boolean language sql stable security definer set search_path='' as $$
  select coalesce((select is_admin from public.profiles where id=auth.uid()),false) $$;
create function public.slp_kyc_locked() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.kyc where user_id=auth.uid() and status in ('pending','approved')) $$;

-- Private bucket. Each user writes only inside a folder named after their own id.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values ('kyc','kyc',false,3145728,array['image/jpeg']) on conflict (id) do nothing;
create policy kyc_add on storage.objects for insert to authenticated
  with check (bucket_id='kyc' and (storage.foldername(name))[1]=auth.uid()::text and not public.slp_kyc_locked());
create policy kyc_read on storage.objects for select to authenticated
  using (bucket_id='kyc' and ((storage.foldername(name))[1]=auth.uid()::text or public.slp_kyc_admin()));
-- Photos under review or approved cannot be removed. After account deletion the record is gone, so they can.
create policy kyc_remove on storage.objects for delete to authenticated
  using (bucket_id='kyc' and (storage.foldername(name))[1]=auth.uid()::text and not public.slp_kyc_locked());

create function public.slp_kyc_mine() returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); k public.kyc;
begin
  if uid is null or not exists (select 1 from public.profiles where id=uid) then
    return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  select * into k from public.kyc where user_id=uid;
  return jsonb_build_object('uid',uid,'status',coalesce(k.status,'none'),'name',k.full_name,'note',k.admin_note,'at',k.created_at);
end $$;

create function public.slp_kyc_submit(p_name text, p_dob date, p_type text, p_number text, p_id_photo text, p_selfie text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); me public.profiles; nm text := trim(coalesce(p_name,'')); num text := upper(regexp_replace(coalesce(p_number,''),'\s','','g'));
begin
  select * into me from public.profiles where id=uid for update;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if private.kyc_status(uid) in ('pending','approved') then return jsonb_build_object('error','You have already sent your details.'); end if;
  if char_length(nm) not between 3 and 60 then return jsonb_build_object('error','Enter your full name as it is on the ID.'); end if;
  if p_dob is null or p_dob < date '1900-01-01' or p_dob > current_date - interval '18 years' then
    return jsonb_build_object('error','You must be 18 or older to verify.'); end if;
  if p_type is null or p_type not in ('nin','passport','voter','licence') then return jsonb_build_object('error','Choose the type of ID.'); end if;
  if num !~ '^[A-Z0-9/-]{4,30}$' then return jsonb_build_object('error','Check the ID number.'); end if;
  if p_id_photo is null or p_selfie is null or p_id_photo = p_selfie
     or (select count(*) from storage.objects where bucket_id='kyc' and name in (p_id_photo,p_selfie) and name like uid::text||'/%') <> 2 then
    return jsonb_build_object('error','Add both photos again.'); end if;
  insert into public.kyc(user_id,full_name,dob,id_type,id_number,id_photo,selfie) values (uid,nm,p_dob,p_type,num,p_id_photo,p_selfie)
  on conflict (user_id) do update set full_name=excluded.full_name, dob=excluded.dob, id_type=excluded.id_type, id_number=excluded.id_number,
    id_photo=excluded.id_photo, selfie=excluded.selfie, status='pending', admin_note='', decided_by=null, decided_at=null, created_at=now();
  insert into public.notifications(user_id,msg) select id, me.name||' sent ID details to verify.' from public.profiles where is_admin and id<>uid;
  return jsonb_build_object('ok',true);
end $$;

create function public.slp_kyc_admin_list() returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not public.slp_kyc_admin() then return jsonb_build_object('error','Admins only.'); end if;
  return jsonb_build_object(
    'pending', coalesce((select jsonb_agg(jsonb_build_object('id',k.user_id,'account',p.name,'phone',p.phone,'name',k.full_name,'dob',k.dob,
      'type',k.id_type,'number',k.id_number,'idPhoto',k.id_photo,'selfie',k.selfie,'at',k.created_at) order by k.created_at)
      from public.kyc k join public.profiles p on p.id=k.user_id where k.status='pending'),'[]'::jsonb),
    'recent', coalesce((select jsonb_agg(jsonb_build_object('name',x.full_name,'phone',x.phone,'status',x.status,'note',x.admin_note) order by x.decided_at desc)
      from (select k.full_name,p.phone,k.status,k.admin_note,k.decided_at from public.kyc k join public.profiles p on p.id=k.user_id
        where k.status<>'pending' order by k.decided_at desc limit 15) x),'[]'::jsonb));
end $$;

-- p_at is the send time the admin saw, so an answer never lands on details sent after the page was opened.
create function public.slp_kyc_decide(p_user uuid, p_at timestamptz, p_approve boolean, p_note text) returns jsonb language plpgsql security definer set search_path='' as $$
declare note text := trim(coalesce(p_note,''));
begin
  if not public.slp_kyc_admin() then return jsonb_build_object('error','Admins only.'); end if;
  if p_approve is null then return jsonb_build_object('error','Choose approve or reject.'); end if;
  if not p_approve and char_length(note) < 3 then return jsonb_build_object('error','Say why, so the user can fix it.'); end if;
  begin
    update public.kyc set status=case when p_approve then 'approved' else 'rejected' end, admin_note=left(note,200), decided_by=auth.uid(), decided_at=now()
      where user_id=p_user and status='pending' and created_at=p_at;
  exception when unique_violation then
    return jsonb_build_object('error','This ID number is already verified on another account.');
  end;
  if not found then return jsonb_build_object('error','That request has already been answered.'); end if;
  perform private.note(p_user, case when p_approve then 'Your identity is verified. Your limit is now NLe 50,000 per payment.'
    else 'Your ID check was not approved: '||left(note,200) end);
  return jsonb_build_object('ok',true);
end $$;

revoke execute on function public.slp_kyc_admin(), public.slp_kyc_locked(), public.slp_kyc_mine(), public.slp_kyc_submit(text,date,text,text,text,text),
  public.slp_kyc_admin_list(), public.slp_kyc_decide(uuid,timestamptz,boolean,text) from public, anon;
grant execute on function public.slp_kyc_admin(), public.slp_kyc_locked(), public.slp_kyc_mine(), public.slp_kyc_submit(text,date,text,text,text,text),
  public.slp_kyc_admin_list(), public.slp_kyc_decide(uuid,timestamptz,boolean,text) to authenticated;

-- Move every limit check from "email confirmed" to "KYC approved". The migration stops if a function is not as expected.
do $do$
declare r record; f text; n text;
begin
  for r in select p.oid, p.proname from pg_proc p where p.pronamespace='public'::regnamespace
      and p.proname in ('slp','slp_agent_request','slp_deposit_new','slp_withdraw_new','slp_school_pay') loop
    f := pg_get_functiondef(r.oid);
    n := replace(f, '(case when me.email_verified then 5000000 else 500000 end)', 'private.tx_limit(me.id)');
    if n = f then raise exception 'limit check not found in %', r.proname; end if;
    n := replace(n, 'case when me.email_verified then ''', 'case when private.kyc_ok(me.id) then ''');
    n := replace(n, 'Tier 1 limit is NLe 5,000. Confirm your email in Settings.', 'Tier 1 limit is NLe 5,000. Verify your identity in Settings.');
    if r.proname='slp' then
      if position('''verified'',me.email_verified,' in n)=0 then raise exception 'state field not found in slp'; end if;
      n := replace(n, '''verified'',me.email_verified,', '''verified'',me.email_verified,''kyc'',private.kyc_status(me.id),');
    end if;
    execute n;
  end loop;
end $do$;
