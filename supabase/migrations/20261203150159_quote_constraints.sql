alter table public.quotes
  add constraint quotes_name_len    check (char_length(name) between 1 and 120),
  add constraint quotes_email_fmt   check (char_length(email) <= 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  add constraint quotes_phone_len   check (phone is null or char_length(phone) <= 40),
  add constraint quotes_company_len check (company is null or char_length(company) <= 150),
  add constraint quotes_service_len check (service is null or char_length(service) <= 150),
  add constraint quotes_desc_len    check (description is null or char_length(description) <= 4000),
  add constraint quotes_qty_range   check (quantity is null or quantity between 1 and 1000000),
  add constraint quotes_artwork_len check (artwork_url is null or char_length(artwork_url) <= 300);