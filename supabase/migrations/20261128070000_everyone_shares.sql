-- Everyone shares: every account's workouts can be read through the read-only views, by
-- visitors (View as a visitor) and by other members (Settings → See other members, which
-- reads as a visitor). No opt-in any more; profiles.visible_to_visitors stays but is true
-- for everyone. The "show other members on my calendar" feature is gone from the app.

create or replace function private.is_visible_to_visitors(owner uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select owner is not null;
$$;

alter table public.profiles alter column visible_to_visitors set default true;
update public.profiles set visible_to_visitors = true where not visible_to_visitors;

-- Every account has a profile row (default settings, no name yet), so it shows up in the
-- members list: the existing ones now, new ones when they sign up.
insert into public.profiles (user_id)
select u.id from auth.users u
on conflict (user_id) do nothing;

create function private.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function private.create_profile_for_new_user() from public;

create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function private.create_profile_for_new_user();
