-- Payment links, fundraising and rewards (cashback paid from SL Pay's own fees)
create table if not exists public.pay_links(
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles(id) on delete cascade,
  code text not null unique,
  title text not null check (char_length(title) between 3 and 60),
  amount bigint not null check (amount between 100 and 5000000),
  single boolean not null default false,
  status text not null default 'open' check (status in ('open','closed')),
  paid int not null default 0,
  total bigint not null default 0,
  created_at timestamptz not null default now());
create index if not exists pay_links_owner_idx on public.pay_links(owner, created_at desc);
create table if not exists public.funds(
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles(id) on delete cascade,
  code text not null unique,
  title text not null check (char_length(title) between 3 and 60),
  story text not null default '' check (char_length(story) <= 500),
  goal bigint not null check (goal between 10000 and 50000000),
  raised bigint not null default 0,
  gifts int not null default 0,
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now());
create index if not exists funds_owner_idx on public.funds(owner, created_at desc);
create table if not exists public.fund_gifts(
  id uuid primary key default gen_random_uuid(),
  fund_id uuid not null references public.funds(id) on delete cascade,
  giver uuid not null references public.profiles(id) on delete cascade,
  amount bigint not null check (amount > 0),
  fee bigint not null default 0,
  anon boolean not null default false,
  note text not null default '' check (char_length(note) <= 80),
  created_at timestamptz not null default now());
create index if not exists fund_gifts_fund_idx on public.fund_gifts(fund_id, created_at desc);
create table if not exists public.rewards(
  user_id uuid primary key references public.profiles(id) on delete cascade,
  earned bigint not null default 0 check (earned >= 0),
  redeemed bigint not null default 0 check (redeemed >= 0),
  check (redeemed <= earned));
alter table public.pay_links enable row level security;
alter table public.funds enable row level security;
alter table public.fund_gifts enable row level security;
alter table public.rewards enable row level security;
revoke all on public.pay_links, public.funds, public.fund_gifts, public.rewards from anon, authenticated;

-- every transaction that carries a fee gives back half of that fee as rewards
create or replace function private.rec(u uuid, k text, t text, a bigint, f bigint default 0) returns void language plpgsql set search_path to '' as $$
begin
  insert into public.transactions(user_id,kind,title,amount,fee) values (u,k,t,a,f);
  if f > 1 then
    insert into public.rewards(user_id,earned) values (u, f/2)
    on conflict (user_id) do update set earned = public.rewards.earned + excluded.earned;
  end if;
end $$;

create or replace function public.slp_link_create(p_title text, p_amount bigint, p_single boolean default false) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); me public.profiles; c text; l public.pay_links;
begin
  select * into me from public.profiles where id=uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if not private.kyc_ok(uid) then return jsonb_build_object('error','Verify your ID in Settings before you make payment links.'); end if;
  if char_length(trim(coalesce(p_title,''))) not between 3 and 60 then return jsonb_build_object('error','Say what it is for (3 letters or more).'); end if;
  if p_amount is null or p_amount not between 100 and 5000000 then return jsonb_build_object('error','The amount must be NLe 1 to NLe 50,000.'); end if;
  if (select count(*) from public.pay_links where owner=uid and status='open') >= 20 then return jsonb_build_object('error','You have 20 open links. Close one first.'); end if;
  loop
    c := private.code(8);
    begin
      insert into public.pay_links(owner,code,title,amount,single) values (uid,c,trim(p_title),p_amount,coalesce(p_single,false)) returning * into l;
      exit;
    exception when unique_violation then null; end;
  end loop;
  return jsonb_build_object('ok',true,'code',l.code);
end $$;

create or replace function public.slp_link_info(p_code text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare l public.pay_links; o public.profiles;
begin
  if not exists(select 1 from public.profiles where id=auth.uid()) then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  select * into l from public.pay_links where code=upper(regexp_replace(coalesce(p_code,''),'[^A-Za-z0-9]','','g'));
  if not found then return jsonb_build_object('error','No payment link has this code.'); end if;
  select * into o from public.profiles where id=l.owner;
  return jsonb_build_object('ok',true,'title',l.title,'amount',l.amount,'seller',o.name,'mine',l.owner=auth.uid(),
    'open', l.status='open' and not (l.single and l.paid>0));
end $$;

create or replace function public.slp_link_pay(p_code text, p_pin text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); l public.pay_links; me public.profiles; org public.profiles; fee bigint; err text;
begin
  if uid is null then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  select * into l from public.pay_links where code=upper(regexp_replace(coalesce(p_code,''),'[^A-Za-z0-9]','','g')) for update;
  if not found then return jsonb_build_object('error','No payment link has this code.'); end if;
  if l.status<>'open' or (l.single and l.paid>0) then return jsonb_build_object('error','This payment link is closed.'); end if;
  if l.owner=uid then return jsonb_build_object('error','You cannot pay your own link.'); end if;
  fee := round(l.amount*0.01)::bigint;
  perform 1 from public.profiles where id in (uid,l.owner) order by id for update;
  select * into me from public.profiles where id=uid;
  select * into org from public.profiles where id=l.owner;
  if me.id is null or org.id is null then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if org.frozen then return jsonb_build_object('error','This seller cannot take payments right now.'); end if;
  if l.amount > private.tx_limit(uid) then return jsonb_build_object('error', case when private.kyc_ok(uid) then 'That is above the NLe 50,000 limit.' else 'Tier 1 limit is NLe 5,000. Verify your identity in Settings.' end); end if;
  if l.amount+fee > me.balance then return jsonb_build_object('error','Not enough balance. You need '||private.le(l.amount+fee)||'.'); end if;
  err := private.check_pin(uid,p_pin);
  if err is not null then return jsonb_build_object('error',err); end if;
  update public.profiles set balance=balance-(l.amount+fee) where id=uid;
  update public.profiles set balance=balance+l.amount where id=l.owner;
  update public.pay_links set paid=paid+1, total=total+l.amount, status=case when single then 'closed' else status end where id=l.id;
  perform private.rec(uid,'shop','Paid: '||l.title,l.amount,fee);
  perform private.rec(l.owner,'in','Payment link: '||l.title,l.amount);
  perform private.note(l.owner, me.name||' paid '||private.le(l.amount)||' for '||l.title||'.');
  return jsonb_build_object('ok',true,'amount',l.amount,'fee',fee);
end $$;

create or replace function public.slp_link_mine() returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not exists(select 1 from public.profiles where id=auth.uid()) then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  return jsonb_build_object('links', coalesce((select jsonb_agg(jsonb_build_object('id',id,'code',code,'title',title,'amount',amount,'single',single,'status',status,'paid',paid,'total',total) order by created_at desc)
    from (select * from public.pay_links where owner=auth.uid() order by created_at desc limit 50) x),'[]'::jsonb));
end $$;

create or replace function public.slp_link_close(p_id uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  update public.pay_links set status='closed' where id=p_id and owner=auth.uid();
  if not found then return jsonb_build_object('error','Link not found.'); end if;
  return jsonb_build_object('ok',true);
end $$;

create or replace function public.slp_fund_create(p_title text, p_story text, p_goal bigint) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); me public.profiles; c text; f public.funds;
begin
  select * into me from public.profiles where id=uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if not private.kyc_ok(uid) then return jsonb_build_object('error','Verify your ID in Settings before you start a fundraiser.'); end if;
  if char_length(trim(coalesce(p_title,''))) not between 3 and 60 then return jsonb_build_object('error','Give it a name (3 letters or more).'); end if;
  if char_length(coalesce(p_story,'')) > 500 then return jsonb_build_object('error','Keep the story under 500 letters.'); end if;
  if p_goal is null or p_goal not between 10000 and 50000000 then return jsonb_build_object('error','The goal must be NLe 100 to NLe 500,000.'); end if;
  if (select count(*) from public.funds where owner=uid and status='open') >= 5 then return jsonb_build_object('error','You have 5 open fundraisers. Close one first.'); end if;
  loop
    c := private.code(8);
    begin
      insert into public.funds(owner,code,title,story,goal) values (uid,c,trim(p_title),trim(coalesce(p_story,'')),p_goal) returning * into f;
      exit;
    exception when unique_violation then null; end;
  end loop;
  return jsonb_build_object('ok',true,'code',f.code);
end $$;

create or replace function public.slp_fund_info(p_code text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare f public.funds; o public.profiles;
begin
  if not exists(select 1 from public.profiles where id=auth.uid()) then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  select * into f from public.funds where code=upper(regexp_replace(coalesce(p_code,''),'[^A-Za-z0-9]','','g'));
  if not found then return jsonb_build_object('error','No fundraiser has this code.'); end if;
  select * into o from public.profiles where id=f.owner;
  return jsonb_build_object('ok',true,'id',f.id,'title',f.title,'story',f.story,'goal',f.goal,'raised',f.raised,'count',f.gifts,'by',o.name,
    'mine',f.owner=auth.uid(),'open',f.status='open',
    'recent',(select coalesce(jsonb_agg(jsonb_build_object('who',case when g.anon then 'Someone' else split_part(p.name,' ',1) end,'amount',g.amount,'note',g.note,'at',g.created_at) order by g.created_at desc),'[]'::jsonb)
      from (select * from public.fund_gifts where fund_id=f.id order by created_at desc limit 20) g join public.profiles p on p.id=g.giver));
end $$;

create or replace function public.slp_fund_give(p_code text, p_amount bigint, p_pin text, p_anon boolean default false, p_note text default '') returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); f public.funds; me public.profiles; org public.profiles; fee bigint; err text; n text := left(trim(coalesce(p_note,'')),80);
begin
  if uid is null then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if p_amount is null or p_amount < 100 then return jsonb_build_object('error','The smallest gift is NLe 1.'); end if;
  select * into f from public.funds where code=upper(regexp_replace(coalesce(p_code,''),'[^A-Za-z0-9]','','g')) for update;
  if not found then return jsonb_build_object('error','No fundraiser has this code.'); end if;
  if f.status<>'open' then return jsonb_build_object('error','This fundraiser is closed.'); end if;
  if f.owner=uid then return jsonb_build_object('error','You cannot give to your own fundraiser.'); end if;
  fee := round(p_amount*0.01)::bigint;
  perform 1 from public.profiles where id in (uid,f.owner) order by id for update;
  select * into me from public.profiles where id=uid;
  select * into org from public.profiles where id=f.owner;
  if me.id is null or org.id is null then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  if org.frozen then return jsonb_build_object('error','This fundraiser cannot take gifts right now.'); end if;
  if p_amount > private.tx_limit(uid) then return jsonb_build_object('error', case when private.kyc_ok(uid) then 'That is above the NLe 50,000 limit.' else 'Tier 1 limit is NLe 5,000. Verify your identity in Settings.' end); end if;
  if p_amount+fee > me.balance then return jsonb_build_object('error','Not enough balance. You need '||private.le(p_amount+fee)||'.'); end if;
  err := private.check_pin(uid,p_pin);
  if err is not null then return jsonb_build_object('error',err); end if;
  update public.profiles set balance=balance-(p_amount+fee) where id=uid;
  update public.profiles set balance=balance+p_amount where id=f.owner;
  update public.funds set raised=raised+p_amount, gifts=gifts+1 where id=f.id;
  insert into public.fund_gifts(fund_id,giver,amount,fee,anon,note) values (f.id,uid,p_amount,fee,coalesce(p_anon,false),n);
  perform private.rec(uid,'shop','Gift: '||f.title,p_amount,fee);
  perform private.rec(f.owner,'in','Fundraiser: '||f.title,p_amount);
  perform private.note(f.owner, case when coalesce(p_anon,false) then 'Someone' else me.name end||' gave '||private.le(p_amount)||' to '||f.title||'.');
  return jsonb_build_object('ok',true,'amount',p_amount,'fee',fee);
end $$;

create or replace function public.slp_fund_mine() returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not exists(select 1 from public.profiles where id=auth.uid()) then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  return jsonb_build_object('funds', coalesce((select jsonb_agg(jsonb_build_object('id',id,'code',code,'title',title,'goal',goal,'raised',raised,'count',gifts,'status',status) order by created_at desc)
    from (select * from public.funds where owner=auth.uid() order by created_at desc limit 50) x),'[]'::jsonb));
end $$;

create or replace function public.slp_fund_close(p_id uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  update public.funds set status='closed' where id=p_id and owner=auth.uid();
  if not found then return jsonb_build_object('error','Fundraiser not found.'); end if;
  return jsonb_build_object('ok',true);
end $$;

create or replace function public.slp_rewards() returns jsonb language plpgsql security definer set search_path to '' as $$
declare r public.rewards;
begin
  if not exists(select 1 from public.profiles where id=auth.uid()) then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  select * into r from public.rewards where user_id=auth.uid();
  return jsonb_build_object('ok',true,'balance',coalesce(r.earned-r.redeemed,0),'earned',coalesce(r.earned,0),'redeemed',coalesce(r.redeemed,0),'min',100);
end $$;

create or replace function public.slp_rewards_redeem() returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); r public.rewards; amt bigint; me public.profiles;
begin
  select * into me from public.profiles where id=uid for update;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
  select * into r from public.rewards where user_id=uid for update;
  amt := coalesce(r.earned-r.redeemed,0);
  if amt < 100 then return jsonb_build_object('error','You need at least NLe 1.00 of rewards to cash in.'); end if;
  update public.rewards set redeemed=earned where user_id=uid;
  update public.profiles set balance=balance+amt where id=uid;
  perform private.rec(uid,'in','Rewards cashback',amt);
  perform private.note(uid,'You cashed in '||private.le(amt)||' of rewards.');
  return jsonb_build_object('ok',true,'amount',amt);
end $$;

revoke all on function public.slp_link_create(text,bigint,boolean), public.slp_link_info(text), public.slp_link_pay(text,text), public.slp_link_mine(), public.slp_link_close(uuid),
  public.slp_fund_create(text,text,bigint), public.slp_fund_info(text), public.slp_fund_give(text,bigint,text,boolean,text), public.slp_fund_mine(), public.slp_fund_close(uuid),
  public.slp_rewards(), public.slp_rewards_redeem() from public, anon;
grant execute on function public.slp_link_create(text,bigint,boolean), public.slp_link_info(text), public.slp_link_pay(text,text), public.slp_link_mine(), public.slp_link_close(uuid),
  public.slp_fund_create(text,text,bigint), public.slp_fund_info(text), public.slp_fund_give(text,bigint,text,boolean,text), public.slp_fund_mine(), public.slp_fund_close(uuid),
  public.slp_rewards(), public.slp_rewards_redeem() to authenticated;
