-- Whether the split is done in order (Settings → Your split): top to bottom is the order of
-- the week. On, Today recommends the next one in that order when nothing is planned today;
-- off, it recommends only what's planned for today.
alter table public.profiles
  add column if not exists split_in_order boolean not null default true;
