-- Bouquet theme ("bouquet"): an upscale florist's bouquet. Keeps every earlier theme, plus the
-- Pokémon ("pokemon") and Doomsday ("doom") and Getting Ready ("glam") themes built alongside it, so whichever of the
-- four runs last still allows all of them.
alter table public.profiles drop constraint if exists profiles_theme_check;
alter table public.profiles
  add constraint profiles_theme_check check (theme in ('dark', 'light', 'pink', 'christmas', 'white-christmas', 'bmw', 'batman', 'paris', 'date', 'cat', 'cat-night', 'pokemon', 'doom', 'glam', 'bouquet'));
