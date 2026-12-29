-- AgriTrace Intelligence — Synthetic Demonstration Seed Data
-- All records below are strictly synthetic demonstration data representing fictional
-- agricultural cooperatives in Kenya and Rwanda (is_synthetic = true).
-- Safe to run on any freshly migrated PostgreSQL / Supabase database.

insert into public.countries (id, code, name, currency_code, region_label)
values
  ('30000000-0000-4000-8000-000000000001', 'KE', 'Kenya', 'KES', 'East Africa'),
  ('30000000-0000-4000-8000-000000000002', 'RW', 'Rwanda', 'RWF', 'East Africa'),
  ('30000000-0000-4000-8000-000000000003', 'UG', 'Uganda', 'UGX', 'East Africa'),
  ('30000000-0000-4000-8000-000000000004', 'TZ', 'Tanzania', 'TZS', 'East Africa'),
  ('30000000-0000-4000-8000-000000000005', 'ET', 'Ethiopia', 'ETB', 'East Africa')
on conflict (code) do nothing;

insert into public.regions (id, country_id, name, code, latitude, longitude)
values
  ('31000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'Central Highlands (Nyeri / Kirinyaga)', 'KE-CEN', -0.420100, 37.047600),
  ('31000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', 'Rift Valley (Kericho / Nakuru)', 'KE-RV', -0.367700, 35.283100),
  ('31000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000001', 'Western Nyanza (Kisii)', 'KE-NYZ', -0.677300, 34.779600),
  ('31000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000002', 'Southern Province (Huye / Nyamagabe)', 'RW-SOU', -2.596700, 29.739400),
  ('31000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000002', 'Northern Province (Rulindo / Musanze)', 'RW-NOR', -1.637800, 29.997200),
  ('31000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000002', 'Western Province (Karongi)', 'RW-WES', -2.067200, 29.349700)
on conflict (country_id, name) do nothing;

insert into public.organizations (id, name, slug, org_type, country_code, description, is_synthetic)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'East Africa Smallholder Traceability Network (Synthetic Demo)',
    'ea-trace-demo',
    'cooperative_union',
    'KE',
    'Synthetic demonstration organization modeling multi-cooperative operations across Kenya and Rwanda.',
    true
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'Great Lakes Agro-Export Consortium (Synthetic Tenant B)',
    'gl-consortium-demo',
    'agribusiness',
    'RW',
    'Secondary tenant organization used to verify multi-tenant isolation.',
    true
  )
on conflict (slug) do nothing;

insert into public.cooperatives (
  id, organization_id, name, registration_number, country_id, region_id, district,
  primary_commodity, verification_status, member_count_target, established_year,
  contact_name, contact_email, contact_phone, latitude, longitude, is_synthetic
)
values
  (
    '40000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'Karatina Ridge Coffee Growers Cooperative (Synthetic)',
    'SYN-KE-COOP-2018-041',
    '30000000-0000-4000-8000-000000000001',
    '31000000-0000-4000-8000-000000000001',
    'Nyeri',
    'Coffee',
    'verified',
    420,
    2018,
    'Beatrice Muthoni',
    'info@karatinaridge-demo.invalid',
    '+254700210001',
    -0.483200,
    37.127400,
    true
  ),
  (
    '40000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'Kipkelion Highland Tea & Maize Society (Synthetic)',
    'SYN-KE-COOP-2020-118',
    '30000000-0000-4000-8000-000000000001',
    '31000000-0000-4000-8000-000000000002',
    'Kericho',
    'Tea',
    'verified',
    310,
    2020,
    'Peter Kipchoge',
    'ops@kipkeliontea-demo.invalid',
    '+254700210002',
    -0.203500,
    35.469400,
    true
  ),
  (
    '40000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    'Maraba Terrace Specialty Coffee Union (Synthetic)',
    'SYN-RW-COOP-2019-077',
    '30000000-0000-4000-8000-000000000002',
    '31000000-0000-4000-8000-000000000004',
    'Huye',
    'Coffee',
    'verified',
    510,
    2019,
    'Chantal Mukamana',
    'contact@marabaterrace-demo.invalid',
    '+250788210003',
    -2.519400,
    29.685300,
    true
  ),
  (
    '40000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    'Rulindo Agri-Chili & Cassava Cooperative (Synthetic)',
    'SYN-RW-COOP-2022-203',
    '30000000-0000-4000-8000-000000000002',
    '31000000-0000-4000-8000-000000000005',
    'Rulindo',
    'Chilies',
    'pending_review',
    185,
    2022,
    'Emmanuel Bizimana',
    'admin@rulindochili-demo.invalid',
    '+250788210004',
    -1.734500,
    29.991200,
    true
  )
on conflict (organization_id, registration_number) do nothing;

insert into public.farmers (
  id, organization_id, cooperative_id, farmer_code, full_name, phone, gender,
  country_id, region_id, district, village, farm_size_ha, primary_crop,
  registration_date, verification_status, is_synthetic
)
values
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', 'SYN-KE-001', 'Wanjiru Mwangi (Synthetic)', '+254711000101', 'female', '30000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000001', 'Nyeri', 'Karatina West', 1.45, 'Coffee', '2026-01-18', 'verified', true),
  ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', 'SYN-KE-002', 'Josephat Gacheru (Synthetic)', '+254711000102', 'male', '30000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000001', 'Nyeri', 'Mathira North', 2.10, 'Coffee', '2026-02-02', 'verified', true),
  ('50000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', 'SYN-KE-003', 'Esther Nyambura (Synthetic)', '+254711000103', 'female', '30000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000001', 'Kirinyaga', 'Kerugoya Slope', 1.20, 'Coffee', '2026-03-11', 'pending_review', true),
  ('50000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000002', 'SYN-KE-004', 'Daniel Cheruiyot (Synthetic)', '+254711000104', 'male', '30000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000002', 'Kericho', 'Kipkelion East', 2.65, 'Tea', '2026-04-06', 'verified', true),
  ('50000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000002', 'SYN-KE-005', 'Mercy Chebet (Synthetic)', '+254711000105', 'female', '30000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000002', 'Kericho', 'Litein Ridge', 1.85, 'Maize', '2026-05-14', 'verified', true),
  ('50000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000003', 'SYN-RW-001', 'Claudine Uwimana (Synthetic)', '+250788000201', 'female', '30000000-0000-4000-8000-000000000002', '31000000-0000-4000-8000-000000000004', 'Huye', 'Maraba Sector', 1.15, 'Coffee', '2026-03-20', 'verified', true),
  ('50000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000003', 'SYN-RW-002', 'Bosco Ndayisaba (Synthetic)', '+250788000202', 'male', '30000000-0000-4000-8000-000000000002', '31000000-0000-4000-8000-000000000004', 'Nyamagabe', 'Gasaka Cell', 1.72, 'Coffee', '2026-06-09', 'verified', true),
  ('50000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000003', 'SYN-RW-003', 'Solange Mukandayisenga (Synthetic)', '+250788000203', 'female', '30000000-0000-4000-8000-000000000002', '31000000-0000-4000-8000-000000000004', 'Huye', 'Simbi Hill', 0.95, 'Cocoa', '2026-07-17', 'verified', true),
  ('50000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000004', 'SYN-RW-004', 'Fidele Habiyaremye (Synthetic)', '+250788000204', 'male', '30000000-0000-4000-8000-000000000002', '31000000-0000-4000-8000-000000000005', 'Rulindo', 'Base Valley', 1.38, 'Chilies', '2026-08-22', 'pending_review', true),
  ('50000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000004', 'SYN-RW-005', 'Vestine Nyirahabimana (Synthetic)', '+250788000205', 'female', '30000000-0000-4000-8000-000000000002', '31000000-0000-4000-8000-000000000005', 'Rulindo', 'Bushoki', 1.60, 'Cassava', '2026-09-30', 'unverified', true)
on conflict (organization_id, farmer_code) do nothing;

insert into public.farms (
  id, organization_id, farmer_id, cooperative_id, farm_code, name, country_id, region_id,
  district, village, latitude, longitude, area_ha, elevation_m, land_tenure_type, verification_status, is_synthetic
)
values
  ('60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', 'FRM-SYN-KE-001', 'Karatina West Plot 1', '30000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000001', 'Nyeri', 'Karatina West', -0.478500, 37.122100, 2.2800, 1720, 'freehold', 'verified', true),
  ('60000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000001', 'FRM-SYN-KE-002', 'Mathira North Plot 2', '30000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000001', 'Nyeri', 'Mathira North', 3.2400, 1755, 'customary', 'verified', true),
  ('60000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000003', '40000000-0000-4000-8000-000000000001', 'FRM-SYN-KE-003', 'Kerugoya Slope Plot 3', '30000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000001', 'Kirinyaga', 'Kerugoya Slope', 1.8500, 1790, 'customary', 'pending_review', true),
  ('60000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000004', '40000000-0000-4000-8000-000000000002', 'FRM-SYN-KE-004', 'Kipkelion East Plot 4', '30000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000002', 'Kericho', 'Kipkelion East', 4.1000, 1825, 'freehold', 'verified', true),
  ('60000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000005', '40000000-0000-4000-8000-000000000002', 'FRM-SYN-KE-005', 'Litein Ridge Plot 5', '30000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000002', 'Kericho', 'Litein Ridge', 2.8600, 1860, 'customary', 'verified', true),
  ('60000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000006', '40000000-0000-4000-8000-000000000003', 'FRM-SYN-RW-001', 'Maraba Sector Plot 6', '30000000-0000-4000-8000-000000000002', '31000000-0000-4000-8000-000000000004', 'Huye', 'Maraba Sector', 1.7600, 1805, 'customary', 'verified', true),
  ('60000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000007', '40000000-0000-4000-8000-000000000003', 'FRM-SYN-RW-002', 'Gasaka Cell Plot 7', '30000000-0000-4000-8000-000000000002', '31000000-0000-4000-8000-000000000004', 'Nyamagabe', 'Gasaka Cell', 2.6500, 1830, 'freehold', 'verified', true),
  ('60000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000008', '40000000-0000-4000-8000-000000000003', 'FRM-SYN-RW-003', 'Simbi Hill Plot 8', '30000000-0000-4000-8000-000000000002', '31000000-0000-4000-8000-000000000004', 'Huye', 'Simbi Hill', 1.4400, 1855, 'customary', 'verified', true),
  ('60000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000009', '40000000-0000-4000-8000-000000000004', 'FRM-SYN-RW-004', 'Base Valley Plot 9', '30000000-0000-4000-8000-000000000002', '31000000-0000-4000-8000-000000000005', 'Rulindo', 'Base Valley', 1.3800, 1880, 'customary', 'pending_review', true),
  ('60000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-00000000000a', '40000000-0000-4000-8000-000000000004', 'FRM-SYN-RW-005', 'Bushoki Plot 10', '30000000-0000-4000-8000-000000000002', '31000000-0000-4000-8000-000000000005', 'Rulindo', 'Bushoki', 1.6000, 1905, 'freehold', 'unverified', true)
on conflict (organization_id, farm_code) do nothing;

insert into public.harvest_batches (
  id, organization_id, batch_code, crop_type, cooperative_id, farmer_id, farm_id,
  harvest_date, quantity_kg, unit, collection_point, processing_facility,
  current_status, verification_status, qr_token, public_summary_enabled, is_synthetic
)
values
  ('90000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'SYN-BCH-KE-2026-001', 'Coffee', '40000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001', '2026-10-20', 6040, 'kg', 'Karatina Central Buying Center', 'Nyeri Highland Wet & Dry Mill', 'delivered', 'verified', 'SYN-QR-NYERI-COFFEE-001', true, true),
  ('90000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'SYN-BCH-RW-2026-002', 'Coffee', '40000000-0000-4000-8000-000000000003', '50000000-0000-4000-8000-000000000006', '60000000-0000-4000-8000-000000000006', '2026-07-22', 5020, 'kg', 'Maraba Washing Station #2', 'Huye Export Dry Mill', 'in_transit', 'verified', 'SYN-QR-HUYE-COFFEE-002', true, true)
on conflict (organization_id, batch_code) do nothing;

insert into public.traceability_events (
  id, organization_id, batch_id, event_type, event_timestamp, location_name,
  latitude, longitude, actor_name, quantity_kg, notes, verification_state
)
values
  ('91000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000001', 'harvest_registration', '2026-10-20T09:15:00Z', 'Karatina West Plot 1', -0.478500, 37.122100, 'Field Agronomist', 6040, 'Cherry picking logged with farm GPS tag.', 'field_confirmed'),
  ('91000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000001', 'collection', '2026-10-21T14:30:00Z', 'Karatina Central Buying Center', -0.483200, 37.127400, 'Cooperative Manager', 6040, 'Digital scale ticket #KW-908.', 'document_verified'),
  ('91000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000001', 'delivery', '2026-11-18T16:45:00Z', 'Nairobi Export Consolidation Warehouse', -1.318900, 36.854100, 'Operations Manager', 5980, 'Waybill WB-KE-2026-441 signed.', 'document_verified')
on conflict (id) do nothing;
