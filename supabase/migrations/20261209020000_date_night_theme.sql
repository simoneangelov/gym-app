-- A Date Night theme: candlelit burgundy, rose accent, hearts, wine glasses and roses.
alter table public.profiles drop constraint if exists profiles_theme_check;
alter table public.profiles
  add constraint profiles_theme_check check (theme in ('dark', 'light', 'pink', 'christmas', 'white-christmas', 'bmw', 'batman', 'paris', 'date'));
