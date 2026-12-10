-- API request log for schools. Every call made with a school API key is recorded (time, method, path, result),
-- so the school can see what its system sent. Keys themselves are never stored, only which key (by id) was used.
-- Reached only through server functions (service_role).

create table public.school_api_log(
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete cascade,
  key_id uuid references public.school_keys(id) on delete set null,
  method text not null check (char_length(method) <= 10),
  path text not null check (char_length(path) <= 120),
  status int not null,
  detail text check (detail is null or char_length(detail) <= 160),
  created_at timestamptz not null default now());
create index on public.school_api_log(school_id, created_at desc);

alter table public.school_api_log enable row level security;
revoke all on public.school_api_log from anon, authenticated;

-- Called by the school-api function after each authenticated request. Also keeps the table small: 30 days only.
create function public.slp_school_log(p_school uuid, p_key text, p_method text, p_path text, p_status int, p_detail text)
returns void language plpgsql security definer set search_path='' as $$
begin
  insert into public.school_api_log(school_id,key_id,method,path,status,detail)
  values (p_school,
    (select k.id from public.school_keys k where k.key_hash=encode(extensions.digest(coalesce(p_key,''),'sha256'),'hex') and k.school_id=p_school),
    left(coalesce(p_method,''),10), left(coalesce(p_path,''),120), p_status, left(p_detail,160));
  if random() < 0.02 then
    delete from public.school_api_log where school_id=p_school and created_at < now() - interval '30 days';
  end if;
end $$;

-- Newest first. p_errors = only calls that failed (status 400 and above).
create function public.slp_school_requests(p_school uuid, p_limit int, p_errors boolean) returns jsonb
language sql security definer set search_path='' as $$
  select coalesce(jsonb_agg(x),'[]'::jsonb) from (
    select jsonb_build_object('id',l.id,'time',l.created_at,'method',l.method,'path',l.path,'status',l.status,'detail',l.detail,
             'key',case when k.id is null then null else k.label||' (…'||k.hint||')' end) x
    from public.school_api_log l left join public.school_keys k on k.id=l.key_id
    where l.school_id=p_school and (not coalesce(p_errors,false) or l.status>=400)
    order by l.id desc limit least(greatest(coalesce(p_limit,25),1),200)) q $$;

revoke execute on function public.slp_school_log(uuid,text,text,text,int,text), public.slp_school_requests(uuid,int,boolean) from public, anon, authenticated;
grant execute on function public.slp_school_log(uuid,text,text,text,int,text), public.slp_school_requests(uuid,int,boolean) to service_role;
