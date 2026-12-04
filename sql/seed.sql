-- Optional development fixtures only; run once, never production.
-- Demo admin omitted: provision a real linked admin explicitly.
BEGIN;
SET LOCAL search_path = public, extensions, pg_catalog;
insert into areas (name, lat, lng) values
    ('Bandra West',   19.0596, 72.8295),
    ('Andheri East',  19.1136, 72.8697),
    ('Powai',         19.1176, 72.9060),
    ('Dadar',         19.0176, 72.8478),
    ('Colaba',        18.9067, 72.8147)
on conflict (name) do nothing;

-- ------------------------------------------------------------
-- 2. campaigns
-- (id auto-generated via campaigns_id_seq; no FK to areas/users/workers
-- documented for this table, so it can be seeded independently)
-- ------------------------------------------------------------
insert into campaigns (
    title,
    service,
    description,
    price,
    number_of_visits,
    validity_days,
    emergency_included,
    priority_booking,
    offer_start_date,
    offer_end_date,
    priority,
    status
) values
    (
        'Monthly AC Care Plan',
        'Appliance Repair',
        'Two scheduled AC service visits within 30 days.',
        999.00,
        2,
        30,
        false,
        false,
        '2026-01-01 00:00:00',
        '2026-12-31 23:59:59',
        1,
        'active'
    ),
    (
        'Home Plumbing Pass',
        'Plumbing',
        'Three plumbing visits over 60 days, includes emergency callouts and priority booking.',
        1499.00,
        3,
        60,
        true,
        true,
        '2026-01-01 00:00:00',
        '2026-12-31 23:59:59',
        2,
        'active'
    ),
    (
        'Quarterly Cleaning Pack',
        'Cleaning',
        'Four home cleaning visits over 90 days.',
        2499.00,
        4,
        90,
        false,
        false,
        '2026-01-01 00:00:00',
        '2026-12-31 23:59:59',
        1,
        'active'
    )
on conflict do nothing;


COMMIT;
