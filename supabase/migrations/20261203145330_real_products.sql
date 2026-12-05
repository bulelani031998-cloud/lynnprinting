-- Remove the placeholder products from the earlier seed
delete from public.products where slug in (
  'custom-golf-shirt', 'dtf-printed-tshirt', 'embroidered-cap', 'sublimation-sports-kit',
  'varsity-jacket', 'pull-up-banner', 'pvc-banner', 'branded-tumbler',
  'branded-notebook-pen-set', 'school-uniform-set'
);

-- Lynn's real products (price stays null until the owner confirms prices)
insert into public.products (category_id, slug, name, description, price)
select c.id, v.slug, v.name, v.description, null
from (values
  ('embroidery-dtf', 'embroidery', 'Embroidery',
   'Custom embroidery for corporate wear, school uniforms, caps, towels and jackets.'),

  ('embroidery-dtf', 'dtf-printing', 'DTF Printing',
   'Detailed, vibrant transfers for T-shirts, tote bags, caps and custom apparel.'),

  ('sublimation', 'sublimation-printing', 'Sublimation Printing',
   'Custom-printed sportswear, team kits, varsity jackets and accessories.'),

  ('printing-banners', 'signage-and-advertising', 'Signage and Advertising',
   'Business signage, window graphics, vehicle branding, pull-up banners and PVC banners.'),

  ('corporate-gifts', 'corporate-gifts-and-promotional-items', 'Corporate Gift & Promotional Items',
   'Branded bags, tumblers, notebooks, pens, keyrings and corporate gift sets.'),

  ('school-uniforms', 'cmt-customised-designs', 'CMT: Customised Designs',
   'School uniforms, corporate wear and bespoke garments made to reflect your unique style.'),

  ('embroidery-dtf', 't-shirt-supply-and-printing', 'T-Shirt Supply and Printing',
   'Plain or branded T-shirts in 220, 300 and 330 GSM, with DTF, embroidery, embossed or rubber printing.')
) as v(cat, slug, name, description)
join public.categories c on c.slug = v.cat
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  category_id = excluded.category_id;