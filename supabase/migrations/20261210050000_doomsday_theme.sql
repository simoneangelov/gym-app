-- Doomsday theme ("doom"): iron, cloak green and green energy. Keeps every earlier theme, plus
-- the Pokémon ("pokemon") and Bouquet ("bouquet") themes built alongside it, so whichever of the
-- three runs last still allows all of them.
alter table public.profiles drop constraint if exists profiles_theme_check;
alter table public.profiles
  add constraint profiles_theme_check check (theme in ('dark', 'light', 'pink', 'christmas', 'white-christmas', 'bmw', 'batman', 'paris', 'date', 'cat', 'cat-night', 'pokemon', 'doom', 'bouquet'));
