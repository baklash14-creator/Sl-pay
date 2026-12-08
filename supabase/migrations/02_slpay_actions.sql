create function public.slp(action text, args jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  me public.profiles; other public.profiles; g public.goals; r public.money_requests; o public.osusu_groups; m public.osusu_members;
  kind text := args->>'kind'; dest text := args->>'to'; opt text := args->>'opt'; pin text := args->>'pin';
  amt bigint := coalesce((args->>'amt')::bigint,0); fee bigint := 0; lim bigint; title text; err text; n int; taker uuid;
begin
  select * into me from public.profiles where id=uid;
  if not found then return jsonb_build_object('error','Please sign in again.','signout',true); end if;
  lim := (case when me.email is null then 500000 else 5000000 end);

  if action='state' then null;

  elsif action='lookup' then
    select * into other from public.profiles where phone=dest;
    return jsonb_build_object('name', case when other.id is null then null else split_part(other.name,' ',1) || coalesce(' '||nullif(left(split_part(other.name,' ',2),1),'')||'.','') end);

  elsif action in ('pay','request_pay') then
    if action='request_pay' then
      select * into r from public.money_requests where id=(args->>'id')::uuid and to_user=uid for update;
      if not found then return jsonb_build_object('error','That request is gone.'); end if;
      select phone into dest from public.profiles where id=r.from_user;
      kind := 'send'; amt := r.amount;
    end if;
    if kind is null or kind not in ('send','cash','air','data','bill','shop','add') then return jsonb_build_object('error','Unknown payment.'); end if;
    if amt < 100 then return jsonb_build_object('error','Enter an amount of at least NLe 1.'); end if;
    if amt > lim then return jsonb_build_object('error','That is above your tier limit.'); end if;
    if dest is null or (kind in ('send','air','data') and dest !~ '^0[0-9]{8}$') or (kind in ('cash','shop','add') and dest !~ '^[0-9]{6}$') or (kind='bill' and dest !~ '^[0-9]{5,13}$') then
      return jsonb_build_object('error','Check the number or code.'); end if;
    if kind in ('air','data') and (opt is null or opt not in ('Orange','Africell','Qcell')) then return jsonb_build_object('error','Choose a network.'); end if;
    if kind='bill' and (opt is null or opt not in ('EDSA','Water','DSTV','School fees','GovPay','Ticket')) then return jsonb_build_object('error','Choose a bill.'); end if;
    fee := round(amt * (case kind when 'send' then 0.01 when 'cash' then 0.02 else 0 end));
    if kind='send' then
      select * into other from public.profiles where phone=dest;
      if not found then return jsonb_build_object('error','No SL Pay account has that number.'); end if;
      if other.id=uid then return jsonb_build_object('error','You cannot send money to yourself.'); end if;
    end if;
    perform 1 from public.profiles where id in (uid, other.id) order by id for update;
    select * into me from public.profiles where id=uid;
    if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
    if kind<>'add' and amt+fee > me.balance then return jsonb_build_object('error','Not enough balance for this amount and fee.'); end if;
    if kind='add' and (select coalesce(sum(t.amount),0) from public.transactions t where t.user_id=uid and t.kind='add' and t.created_at>now()-interval '1 day') + amt > 5000000 then
      return jsonb_build_object('error','Daily practice top-up limit reached.'); end if;
    err := private.check_pin(uid,pin);
    if err is not null then return jsonb_build_object('error',err); end if;
    title := (case kind when 'send' then 'To '||other.name when 'cash' then 'Cash out, agent '||dest when 'air' then opt||' airtime' when 'data' then opt||' data' when 'bill' then opt when 'shop' then 'Merchant '||dest else 'Cash in, agent '||dest end);
    update public.profiles set balance = balance + (case when kind='add' then amt else -(amt+fee) end) where id=uid;
    perform private.rec(uid,kind,title,amt,fee);
    perform private.note(uid,title||': '||private.le(amt)||' completed.');
    if kind='send' then
      update public.profiles set balance=balance+amt where id=other.id;
      perform private.rec(other.id,'in','From '||me.name,amt);
      perform private.note(other.id,'You received '||private.le(amt)||' from '||me.name||'.');
    end if;
    if action='request_pay' then delete from public.money_requests where id=r.id; end if;

  elsif action='request_create' then
    select * into other from public.profiles where phone=dest;
    if not found or other.id=uid then return jsonb_build_object('error','No other SL Pay account has that number.'); end if;
    if amt not between 100 and 500000 then return jsonb_build_object('error','Ask for NLe 1 to NLe 5,000.'); end if;
    if (select count(*) from public.money_requests where from_user=uid) >= 10 then return jsonb_build_object('error','You have too many open requests.'); end if;
    insert into public.money_requests(from_user,to_user,amount,note) values (uid,other.id,amt,left(coalesce(args->>'note',''),40));
    perform private.note(other.id, me.name||' requests '||private.le(amt)||'.');

  elsif action='request_decline' then
    delete from public.money_requests where id=(args->>'id')::uuid and to_user=uid returning * into r;
    if found then perform private.note(r.from_user, me.name||' declined your request.'); end if;

  elsif action='goal_create' then
    if char_length(coalesce(trim(args->>'name'),'')) not between 1 and 30 or amt<100 then return jsonb_build_object('error','Give your goal a name and a target.'); end if;
    if (select count(*) from public.goals where user_id=uid) >= 20 then return jsonb_build_object('error','You have 20 goals already.'); end if;
    insert into public.goals(user_id,name,target) values (uid,trim(args->>'name'),amt);

  elsif action='goal_move' then
    select * into me from public.profiles where id=uid for update;
    select * into g from public.goals where id=(args->>'id')::uuid and user_id=uid for update;
    if not found or amt<100 or opt is null or opt not in ('put','take') then return jsonb_build_object('error','Enter at least NLe 1.'); end if;
    if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
    if amt > (case when opt='put' then me.balance else g.saved end) then return jsonb_build_object('error','That is more than you have.'); end if;
    err := private.check_pin(uid,pin);
    if err is not null then return jsonb_build_object('error',err); end if;
    n := (case when opt='put' then 1 else -1 end);
    update public.profiles set balance=balance-n*amt where id=uid;
    update public.goals set saved=saved+n*amt where id=g.id;
    perform private.rec(uid, (case when opt='put' then 'save' else 'in' end), (case when opt='put' then 'Saved: ' else 'From savings: ' end)||g.name, amt);
    if opt='put' and g.saved<g.target and g.saved+amt>=g.target then perform private.note(uid,'Goal reached: '||g.name||'. Well done!'); end if;

  elsif action='goal_delete' then
    delete from public.goals where id=(args->>'id')::uuid and user_id=uid and saved=0;
  elsif action='card_toggle' then update public.profiles set card_off=not card_off where id=uid;
  elsif action='notes_read' then update public.notifications set read=true where user_id=uid;

  elsif action='change_pin' then
    if coalesce(args->>'new','') !~ '^[0-9]{4}$' then return jsonb_build_object('error','Choose 4 digits.'); end if;
    err := private.check_pin(uid,pin);
    if err is not null then return jsonb_build_object('error',err); end if;
    update public.secrets set pin_hash=extensions.crypt(args->>'new', extensions.gen_salt('bf')) where user_id=uid;
    perform private.note(uid,'Your PIN was changed.');

  elsif action='check_pin' then
    err := private.check_pin(uid,pin);
    if err is not null then return jsonb_build_object('error',err); end if;
    return '{}'::jsonb;

  elsif action='add_email' then
    title := lower(trim(coalesce(args->>'email','')));
    if title !~ '^[^@ ]+@[^@ ]+\.[^@ ]+$' or char_length(title)>80 then return jsonb_build_object('error','That email does not look right.'); end if;
    if exists(select 1 from public.profiles where email=title and id<>uid) then return jsonb_build_object('error','That email is already used.'); end if;
    update public.profiles set email=title where id=uid;
    perform private.note(uid,'You are now on Tier 2.');

  elsif action='osusu_create' then
    if char_length(coalesce(trim(args->>'name'),'')) not between 3 and 30 or amt not between 100 and 500000 then
      return jsonb_build_object('error','Name the group (3 letters or more) and set NLe 1 to 5,000.'); end if;
    if (select count(*) from public.osusu_members where user_id=uid) >= 10 then return jsonb_build_object('error','You are in 10 groups already.'); end if;
    insert into public.osusu_groups(name,code,owner,amount) values (trim(args->>'name'),private.code(6),uid,amt) returning * into o;
    insert into public.osusu_members(group_id,user_id,position) values (o.id,uid,1);

  elsif action='osusu_join' then
    select * into o from public.osusu_groups where code=upper(trim(args->>'code')) for update;
    if not found or o.status<>'open' then return jsonb_build_object('error','No open group has that code.'); end if;
    if exists(select 1 from public.osusu_members where group_id=o.id and user_id=uid) then return jsonb_build_object('error','You are already in that group.'); end if;
    select count(*) into n from public.osusu_members where group_id=o.id;
    if n>=12 then return jsonb_build_object('error','That group is full.'); end if;
    insert into public.osusu_members(group_id,user_id,position) values (o.id,uid,n+1);
    if o.owner is not null then perform private.note(o.owner, me.name||' joined '||o.name||'.'); end if;

  elsif action in ('osusu_start','osusu_leave','osusu_pay') then
    select * into o from public.osusu_groups where id=(args->>'id')::uuid for update;
    select * into m from public.osusu_members where group_id=o.id and user_id=uid;
    if not found then return jsonb_build_object('error','You are not in that group.'); end if;
    if action='osusu_start' then
      select count(*) into n from public.osusu_members where group_id=o.id;
      if o.owner is distinct from uid or o.status<>'open' or n<2 then return jsonb_build_object('error','The creator can start once 2 or more have joined.'); end if;
      update public.osusu_groups set status='running', round=1 where id=o.id;
      perform private.note(x.user_id, o.name||' has started. Pay your first contribution.') from public.osusu_members x where x.group_id=o.id;
    elsif action='osusu_leave' then
      if o.status='running' then return jsonb_build_object('error','You cannot leave while the group is running.'); end if;
      delete from public.osusu_members where group_id=o.id and user_id=uid;
      if o.status='open' then
        update public.osusu_members x set position=y.p from (select z.user_id, row_number() over (order by z.position) p from public.osusu_members z where z.group_id=o.id) y where x.group_id=o.id and x.user_id=y.user_id;
        if o.owner=uid then update public.osusu_groups set owner=(select z.user_id from public.osusu_members z where z.group_id=o.id order by z.position limit 1) where id=o.id; end if;
        delete from public.osusu_groups q where q.id=o.id and not exists(select 1 from public.osusu_members z where z.group_id=o.id);
      end if;
    else
      if o.status<>'running' or m.paid_round>=o.round then return jsonb_build_object('error','Nothing to pay right now.'); end if;
      select z.user_id into taker from public.osusu_members z where z.group_id=o.id and z.position=o.round;
      perform 1 from public.profiles where id in (uid,taker) order by id for update;
      select * into me from public.profiles where id=uid;
      if me.frozen then return jsonb_build_object('error','Your account is frozen.'); end if;
      if o.amount>me.balance then return jsonb_build_object('error','Not enough balance.'); end if;
      err := private.check_pin(uid,pin);
      if err is not null then return jsonb_build_object('error',err); end if;
      update public.profiles set balance=balance-o.amount where id=uid;
      update public.osusu_members set paid_round=o.round where group_id=o.id and user_id=uid;
      update public.osusu_groups set pot=pot+o.amount where id=o.id returning * into o;
      perform private.rec(uid,'osusu','Osusu: '||o.name,o.amount);
      if not exists(select 1 from public.osusu_members z where z.group_id=o.id and z.paid_round<o.round) then
        update public.profiles set balance=balance+o.pot where id=taker;
        perform private.rec(taker,'in','Osusu payout: '||o.name,o.pot);
        perform private.note(taker,'It is your turn. You received '||private.le(o.pot)||' from '||o.name||'.');
        select count(*) into n from public.osusu_members where group_id=o.id;
        update public.osusu_groups set pot=0, round=round+1, status=(case when round>=n then 'done' else 'running' end) where id=o.id;
      end if;
    end if;

  elsif action='delete_account' then
    err := private.check_pin(uid,pin);
    if err is not null then return jsonb_build_object('error',err); end if;
    if exists(select 1 from public.osusu_members x join public.osusu_groups y on y.id=x.group_id where x.user_id=uid and y.status='running') then
      return jsonb_build_object('error','Finish your running Osusu group first.'); end if;
    for o in select y.* from public.osusu_groups y join public.osusu_members x on x.group_id=y.id where x.user_id=uid and y.status='open' loop
      perform public.slp('osusu_leave', jsonb_build_object('id',o.id));
    end loop;
    delete from auth.users where id=uid;
    return jsonb_build_object('signout',true);

  elsif action in ('admin_state','admin_freeze','admin_gift') then
    if not me.is_admin then return jsonb_build_object('error','Admins only.'); end if;
    if action='admin_freeze' then
      update public.profiles set frozen=not frozen where phone=dest returning * into other;
      if found then perform private.note(other.id, (case when other.frozen then 'Your account was frozen by the admin.' else 'Your account is active again.' end)); end if;
    elsif action='admin_gift' then
      update public.profiles set balance=balance+10000 where phone=dest returning * into other;
      if found then perform private.rec(other.id,'in','Gift from admin',10000); perform private.note(other.id,'Admin sent you NLe 100.00 practice money.'); end if;
    end if;
    return jsonb_build_object('admin', jsonb_build_object(
      'users', (select count(*) from public.profiles),
      'transactions', (select count(*) from public.transactions),
      'wallets', (select coalesce(sum(balance),0) from public.profiles),
      'savings', (select coalesce(sum(saved),0) from public.goals),
      'days', (select jsonb_agg(jsonb_build_object('d',d::date,'n',(select count(*) from public.transactions t where t.created_at>=d and t.created_at<d+interval '1 day')) order by d) from generate_series(date_trunc('day',now())-interval '6 days', date_trunc('day',now()), interval '1 day') d),
      'people', coalesce((select jsonb_agg(x) from (select name,phone,balance,frozen from public.profiles order by created_at desc limit 100) x),'[]'::jsonb),
      'messages', coalesce((select jsonb_agg(x) from (select name,contact,message,created_at from public.contact_messages order by created_at desc limit 20) x),'[]'::jsonb)));
  else
    return jsonb_build_object('error','Unknown action.');
  end if;

  select * into me from public.profiles where id=uid;
  return jsonb_build_object('me', jsonb_build_object(
    'name',me.name,'phone',me.phone,'email',coalesce(me.email,''),'alias',coalesce(me.alias,''),'bal',me.balance,'ref',me.ref_code,'frozen',me.frozen,'cardOff',me.card_off,'admin',me.is_admin,
    'tx', coalesce((select jsonb_agg(jsonb_build_object('id','SLP-'||upper(left(replace(x.id::text,'-',''),12)),'kind',x.kind,'title',x.title,'amt',x.amount,'fee',x.fee,'at',floor(extract(epoch from x.created_at)*1000)) order by x.created_at desc) from (select * from public.transactions where user_id=uid order by created_at desc limit 100) x),'[]'::jsonb),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'msg',x.msg,'read',x.read,'at',floor(extract(epoch from x.created_at)*1000)) order by x.created_at desc) from (select * from public.notifications where user_id=uid order by created_at desc limit 50) x),'[]'::jsonb),
    'goals', coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'name',x.name,'target',x.target,'saved',x.saved) order by x.created_at) from public.goals x where x.user_id=uid),'[]'::jsonb),
    'requests', coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'name',p.name,'amt',x.amount,'note',x.note) order by x.created_at) from public.money_requests x join public.profiles p on p.id=x.from_user where x.to_user=uid),'[]'::jsonb),
    'osusu', coalesce((select jsonb_agg(jsonb_build_object('id',y.id,'name',y.name,'code',y.code,'amt',y.amount,'round',y.round,'pot',y.pot,'status',y.status,'mine',y.owner=uid,
        'members',(select jsonb_agg(jsonb_build_object('name',p.name,'position',z.position,'paid',y.status<>'open' and z.paid_round>=y.round,'you',z.user_id=uid) order by z.position) from public.osusu_members z join public.profiles p on p.id=z.user_id where z.group_id=y.id)) order by y.created_at desc)
      from public.osusu_groups y join public.osusu_members x on x.group_id=y.id where x.user_id=uid),'[]'::jsonb)));
end $$;
revoke execute on function public.slp(text,jsonb) from public, anon;
grant execute on function public.slp(text,jsonb) to authenticated;
