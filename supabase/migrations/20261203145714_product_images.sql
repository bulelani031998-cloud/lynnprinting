update public.products
set image_url = '/products/' || slug || '.jpeg'
where slug in (
  'embroidery',
  'dtf-printing',
  'sublimation-printing',
  'signage-and-advertising',
  'corporate-gifts-and-promotional-items',
  'cmt-customised-designs',
  't-shirt-supply-and-printing'
);