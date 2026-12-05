-- SAMPLE PRODUCTS (placeholders, replace with real catalogue later)
insert into public.products
  (category_id, slug, name, description, price, sizes, colors, gsm, min_quantity, is_featured)
select
  c.id, v.slug, v.name, v.description, v.price::numeric, v.sizes::text[], v.colors::text[],
  v.gsm::int, v.min_qty::int, v.featured::boolean
from (values
  ('embroidery-dtf', 'custom-golf-shirt', 'Custom Golf Shirt',
   'Premium golf shirt with your logo embroidered on the chest. Ideal for corporate teams and events.',
   185.00, '{S,M,L,XL,2XL,3XL}', '{Black,White,Red,Navy}', 220, 10, true),

  ('embroidery-dtf', 'dtf-printed-tshirt', 'DTF Printed T-Shirt',
   'Soft cotton T-shirt with a vibrant, detailed DTF transfer. Great for promotions, events and merchandise.',
   95.00, '{S,M,L,XL,2XL}', '{Black,White,Red,Grey}', 220, 20, true),

  ('embroidery-dtf', 'embroidered-cap', 'Embroidered Cap',
   'Structured six-panel cap with your logo embroidered on the front.',
   null, '{One size}', '{Black,White,Red,Navy}', null, 25, false),

  ('sublimation', 'sublimation-sports-kit', 'Sublimation Sports Kit',
   'Full-colour, all-over printed jersey and shorts for sports teams. Fully custom design.',
   null, '{XS,S,M,L,XL,2XL}', '{Custom}', null, 12, true),

  ('sublimation', 'varsity-jacket', 'Custom Varsity Jacket',
   'Classic varsity jacket with custom colours, embroidered badges and personalised names.',
   null, '{S,M,L,XL,2XL}', '{Custom}', null, 10, false),

  ('printing-banners', 'pull-up-banner', 'Pull-Up Banner',
   'Roll-up banner with carry bag. High-resolution print for shops, events and exhibitions.',
   650.00, '{}', '{}', null, 1, false),

  ('printing-banners', 'pvc-banner', 'PVC Banner',
   'Durable outdoor PVC banner, printed to your size with eyelets for easy hanging.',
   null, '{}', '{}', null, 1, false),

  ('corporate-gifts', 'branded-tumbler', 'Branded Tumbler',
   'Insulated tumbler with your logo. Keeps drinks hot or cold and makes a great corporate gift.',
   120.00, '{}', '{Black,White,Silver,Red}', null, 20, false),

  ('corporate-gifts', 'branded-notebook-pen-set', 'Notebook & Pen Set',
   'A5 notebook and pen with your logo. A practical gift for clients, staff and conferences.',
   85.00, '{}', '{Black,Red,Navy}', null, 25, false),

  ('school-uniforms', 'school-uniform-set', 'School Uniform Set',
   'Made-to-measure school uniforms in your school colours, with embroidered crests.',
   null, '{Custom}', '{Custom}', null, 30, false)
) as v(cat, slug, name, description, price, sizes, colors, gsm, min_qty, featured)
join public.categories c on c.slug = v.cat
on conflict (slug) do nothing;