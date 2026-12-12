-- Loans are NLe 1 to NLe 40 for everyone.
alter table public.loans drop constraint loans_amount_check;
-- upper bound stays loose so earlier, larger loans can still be repaid or cancelled; the NLe 40 cap is in private.loan_limit
alter table public.loans add constraint loans_amount_check check (amount >= 100 and amount <= 200000);
create or replace function private.loan_limit(u uuid) returns bigint language sql stable set search_path='' as $$ select 4000::bigint $$;
do $do$
declare r record; f text; n text;
begin
  for r in select p.oid, p.proname from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('slp_loan_mine','slp_loan_request') loop
    f := pg_get_functiondef(r.oid);
    if r.proname='slp_loan_mine' then n := replace(f, '''min'', 5000', '''min'', 100');
    else n := replace(f, 'p_amount < 5000 then return jsonb_build_object(''error'',''Ask for at least NLe 50.'')', 'p_amount < 100 then return jsonb_build_object(''error'',''Ask for at least NLe 1.'')'); end if;
    if n = f then raise exception 'minimum not found in %', r.proname; end if;
    execute n;
  end loop;
end $do$;
