-- A daytime Christmas theme: "white-christmas" (snowy white page, pine text, candy-cane red).
alter table public.profiles drop constraint if exists profiles_theme_check;
alter table public.profiles
  add constraint profiles_theme_check check (theme in ('dark', 'light', 'pink', 'christmas', 'white-christmas'));
