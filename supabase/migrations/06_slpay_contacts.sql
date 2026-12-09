-- Which of these phone numbers have an SL Pay account? Used by "Choose from contacts".
-- Returns only the number and a short name (first name + initial), at most 50 numbers per call.
create function public.slp_contacts(p_phones text[]) returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not exists (select 1 from public.profiles where id=auth.uid()) then
    return jsonb_build_object('error','Please sign in again.','signout',true);
  end if;
  if coalesce(array_length(p_phones,1),0) > 50 then
    return jsonb_build_object('error','Pick up to 50 contacts at a time.');
  end if;
  return jsonb_build_object('found', coalesce((
    select jsonb_agg(jsonb_build_object('phone',p.phone,'name',
      split_part(p.name,' ',1) || coalesce(' '||nullif(left(split_part(p.name,' ',2),1),'')||'.','')))
    from public.profiles p where p.phone = any(p_phones) and p.id <> auth.uid()), '[]'::jsonb));
end $$;
revoke execute on function public.slp_contacts(text[]) from public, anon;
grant execute on function public.slp_contacts(text[]) to authenticated;
