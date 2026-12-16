-- The starting categories. Real reference data, so it is part of the normal migrations.
-- ON CONFLICT: running this on a database that already has a category with the same slug changes nothing.

INSERT INTO categories (id, slug, name, created_at, updated_at) VALUES
    (gen_random_uuid(), 'development',          'Development',          now(), now()),
    (gen_random_uuid(), 'business',             'Business',             now(), now()),
    (gen_random_uuid(), 'it-and-software',      'IT & Software',        now(), now()),
    (gen_random_uuid(), 'design',               'Design',               now(), now()),
    (gen_random_uuid(), 'marketing',            'Marketing',            now(), now()),
    (gen_random_uuid(), 'data-science',         'Data Science',         now(), now()),
    (gen_random_uuid(), 'personal-development', 'Personal Development', now(), now())
ON CONFLICT DO NOTHING;
