-- Development-only locations. `supabase db reset` loads this file locally.
insert into public.locations (
  id,
  name,
  description,
  street,
  number,
  neighborhood,
  city,
  state,
  postal_code,
  capacity
)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'Auditório Principal',
    'Auditório com palco e projetor.',
    'Avenida Central',
    '100',
    'Centro',
    'Araguaína',
    'TO',
    '77800-000',
    200
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'Sala Multiuso',
    'Espaço para oficinas e encontros menores.',
    'Avenida Central',
    '100',
    'Centro',
    'Araguaína',
    'TO',
    '77800-000',
    40
  )
on conflict (id) do nothing;
