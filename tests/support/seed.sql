-- Test data for the local e2e environment (after all migrations).
insert into staff_invites (email, role) values ('admin@test.local', 'admin'), ('staff@test.local', 'staff');

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000001', 'admin@test.local', '{"full_name":"Ada Admin"}'),
  ('00000000-0000-4000-8000-000000000002', 'staff@test.local', '{"full_name":"Sam Staff"}'),
  ('00000000-0000-4000-8000-000000000003', 'member@test.local', '{"full_name":"Giulia Member"}'),
  ('00000000-0000-4000-8000-000000000004', 'other@test.local', '{"full_name":"Olly Other"}');

insert into listings (type, title, suburb, zone, job_category, pay_amount, pay_unit, employment_type, start_date,
                      req_tickets, req_own_car, hours_text, summary, whv_417, posted_at, status) values
  ('job', 'Labourer', 'Osborne Park', 'north', 'construction', 35, 'hour', 'full-time', current_date + 7,
   '{White Card}', true, 'Mon–Fri 7am–3:30pm', 'Busy builder needs a labourer for site clean-up.', 'not_eligible', now() - interval '1 day', 'published'),
  ('job', 'Barista & Floor Staff', 'Fremantle', 'freo', 'hospitality', 30, 'hour', 'casual', null,
   '{RSA}', null, null, 'Cafe on the strip, weekend shifts.', 'unknown', now() - interval '2 days', 'published'),
  ('job', 'Strawberry Pickers', 'Carnarvon', 'rest-wa', 'farm', 28, 'piece', 'casual', null,
   '{}', null, null, 'Seasonal picking, accommodation provided.', 'likely', now() - interval '3 days', 'published');
insert into listings (type, title, suburb, zone, rent_week, bond, bills, room_type, furnished, posted_at, status) values
  ('room', 'Single room in Scarborough', 'Scarborough', 'freo', 240, 960, 'included', 'single', true, now() - interval '1 day', 'published'),
  ('room', 'Double room near Perth CBD', 'Northbridge', 'cbd', 320, null, 'partial', 'double', null, now() - interval '1 day', 'published'),
  ('room', 'Room in Fremantle share house', 'Fremantle', 'freo', 220, null, 'not_included', 'single', null, now() - interval '2 days', 'published');
insert into listings (type, title, suburb, zone, posted_at, status) values
  ('job', 'Old expired job', 'Perth', 'cbd', now() - interval '20 days', 'published'),
  ('job', 'Secret draft job', 'Perth', 'cbd', now(), 'draft');

insert into listing_private (listing_id, contact_name, contact_email, contact_phone, original_url)
select id, 'Mark', 'jobs@buildco.test', null, 'https://facebook.com/groups/x/posts/1' from listings where title = 'Labourer';
insert into listing_private (listing_id, contact_name, contact_phone)
select id, 'Sara', '0400 111 222' from listings where title = 'Barista & Floor Staff';
insert into listing_private (listing_id, contact_phone)
select id, '0400 999 888' from listings where type = 'room';

insert into job_profiles (user_id, full_name, phone, email, suburb, visa_type, visa_expiry, goal, licence, own_car,
                          tickets, english_level, experience, strengths) values
  ('00000000-0000-4000-8000-000000000003', 'Giulia Member', '0412 345 678', 'member@test.local', 'Scarborough',
   '417', '2027-08-30', 'long_term', 'C', true, '{White Card}', 'good',
   '[{"role":"Trade Assistant","company":"BuildCo","place":"Perth WA","dates":"2026","details":"Site clean-up"}]', 'I learn fast.');
insert into storage.objects (bucket_id, name) values ('cvs', '00000000-0000-4000-8000-000000000003/cv-construction.pdf');
insert into cvs (user_id, label, categories, file_path, file_name, size_bytes) values
  ('00000000-0000-4000-8000-000000000003', 'Construction CV', '{construction}',
   '00000000-0000-4000-8000-000000000003/cv-construction.pdf', 'giulia-cv.pdf', 1200);
