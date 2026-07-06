-- Mock registration records so check_registration_status is demoable without a
-- real backing system. Safe to re-run (idempotent on reference_code).
insert into registrations (email, reference_code, status, program)
values
  ('alex.morgan@example.com', 'REG-1001', 'confirmed', 'AI Professional Course'),
  ('jamie.lee@example.com', 'REG-1002', 'pending_payment', 'AI Professional Course'),
  ('priya.singh@example.com', 'REG-1003', 'waitlisted', 'AI Professional Course'),
  ('sam.taylor@example.com', 'REG-1004', 'cancelled', 'AI Professional Course')
on conflict (reference_code) do nothing;
