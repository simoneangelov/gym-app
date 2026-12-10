-- A "Getting Ready" (hair and makeup) theme: blush nude page, lipstick-rose accent, rose gold.
-- Keeps every earlier theme.
alter table public.profiles drop constraint if exists profiles_theme_check;
alter table public.profiles
  add constraint profiles_theme_check check (theme in ('dark', 'light', 'pink', 'christmas', 'white-christmas', 'bmw', 'batman', 'paris', 'date', 'cat', 'cat-night', 'glam'));
