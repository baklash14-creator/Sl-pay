-- Giveaway: an admin pays NLe 1 to every user who is not frozen. PIN required. It can only be paid once.
create table public.giveaways(id text primary key, amount bigint not null check (amount > 0), users int not null default 0, paid_by uuid references public.profiles(id) on delete set null, paid_at timestamptz not null default now());
alter table public.giveaways enable row level security;
revoke all on public.giveaways from anon, authenticated;

create function public.slp_giveaway(p_pin text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); me public.profiles; g public.giveaways; e text; n int;
  gid constant text := 'dec-2026'; amt constant bigint := 100;
begin
  select * into me from public.profiles where id=uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if not me.is_admin or me.frozen then return jsonb_build_object('error','Admins only.'); end if;
  select * into g from public.giveaways where id=gid;
  if found then return jsonb_build_object('paid',true,'users',g.users,'amount',g.amount); end if;
  if p_pin is null then
    select count(*) into n from public.profiles where not frozen;
    return jsonb_build_object('paid',false,'users',n,'amount',amt);
  end if;
  e := private.check_pin(uid,p_pin);
  if e is not null then return jsonb_build_object('error',e); end if;
  insert into public.giveaways(id,amount,paid_by) values (gid,amt,uid) on conflict do nothing;
  if not found then return jsonb_build_object('error','This giveaway was already paid.'); end if;
  with paid as (update public.profiles set balance = balance + amt where not frozen returning id),
       tx as (insert into public.transactions(user_id,kind,title,amount) select id,'in','SL Pay giveaway',amt from paid),
       nt as (insert into public.notifications(user_id,msg) select id,'🎁 SL Pay giveaway! Admin added NLe 1.00 to your wallet. Thank you for using SL Pay.' from paid)
  select count(*) into n from paid;
  update public.giveaways set users=n where id=gid;
  return jsonb_build_object('paid',true,'users',n,'amount',amt);
end $$;
revoke execute on function public.slp_giveaway(text) from public, anon;
grant execute on function public.slp_giveaway(text) to authenticated;
