-- Every account gets a sign-in alias. If the user does not choose one, it is made from the first name plus 4 digits.
create function private.new_alias(full_name text) returns text language plpgsql volatile set search_path='' as $$
declare base text := left(regexp_replace(lower(split_part(trim(full_name),' ',1)),'[^a-z]','','g'),12); a text;
begin
  if char_length(base) < 2 then base := 'user'; end if;
  loop
    a := base || (1000 + floor(random()*9000))::int::text;
    exit when not exists (select 1 from public.profiles where alias=a);
  end loop;
  return a;
end $$;

create function private.fill_alias() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if coalesce(new.alias,'')='' then new.alias := private.new_alias(new.name); end if;
  return new;
end $$;
create trigger profiles_fill_alias before insert on public.profiles for each row execute function private.fill_alias();

create function private.tell_alias() returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform private.note(new.id,'You can sign in with your alias @'||new.alias||' and your password.');
  return new;
end $$;
create trigger profiles_tell_alias after insert on public.profiles for each row execute function private.tell_alias();

-- accounts made before this: one at a time, so each new alias is checked against the ones already given
do $do$
declare r record; a text;
begin
  for r in select id, name from public.profiles where coalesce(alias,'')='' loop
    a := private.new_alias(r.name);
    update public.profiles set alias=a where id=r.id;
    perform private.note(r.id,'You can now sign in with your alias @'||a||' and your password.');
  end loop;
end $do$;
