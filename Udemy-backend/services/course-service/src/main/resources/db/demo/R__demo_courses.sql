-- DEMO DATA for local development only. It is loaded only with the Spring profile "demo"
-- (see application-demo.yml). Never use the profile "demo" on a real server.
-- A repeatable migration (R__): it runs after all versioned ones, so it never blocks a later V3, V4...
--
-- 8 published courses with 2 sections each. The instructors are made up: their ids do not belong
-- to any Keycloak account. Lectures are articles (they work without Mux) plus one video row per course
-- (READY, with the fixed sample Mux playback id below, so no real upload is needed for a demo).
-- The sample id comes from the Mux documentation; it is not an asset of your own Mux account.

DO $$
DECLARE
    c        RECORD;
    n        INT := 0;
    cid      UUID;
    sid      UUID;
    s        INT;
    l        INT;
    sec_name TEXT[] := ARRAY['Getting started', 'Core ideas'];
BEGIN
    FOR c IN
        SELECT * FROM (VALUES
            ('spring-boot-microservices-from-zero', 'Spring Boot Microservices from Zero',
             'Build and secure a real system with Spring Cloud.', 'development', 19.99, 'INTERMEDIATE',
             'Dara Sok', '00000000-0000-4000-8000-00000000d001'),
            ('testing-spring-applications', 'Testing Spring Applications',
             'Unit, slice and integration tests that are worth keeping.', 'development', 14.99, 'INTERMEDIATE',
             'Dara Sok', '00000000-0000-4000-8000-00000000d001'),
            ('start-a-small-business', 'Start a Small Business',
             'From first idea to first customer, one small step at a time.', 'business', 12.99, 'BEGINNER',
             'Sreymom Chea', '00000000-0000-4000-8000-00000000d002'),
            ('linux-and-networking-basics', 'Linux and Networking Basics',
             'Understand how computers talk to each other, and run a small network.', 'it-and-software', 0.00, 'BEGINNER',
             'Vuthy Kem', '00000000-0000-4000-8000-00000000d003'),
            ('ui-design-for-beginners', 'UI Design for Beginners',
             'Layout, colour and type: make clean screens without a design degree.', 'design', 16.99, 'BEGINNER',
             'Sreymom Chea', '00000000-0000-4000-8000-00000000d002'),
            ('digital-marketing-essentials', 'Digital Marketing Essentials',
             'Reach the right people with simple, low-cost campaigns.', 'marketing', 11.99, 'ALL_LEVELS',
             'Vuthy Kem', '00000000-0000-4000-8000-00000000d003'),
            ('data-analysis-with-python', 'Data Analysis with Python',
             'Clean, explore and chart real data with pandas.', 'data-science', 18.99, 'INTERMEDIATE',
             'Dara Sok', '00000000-0000-4000-8000-00000000d001'),
            ('study-skills-that-stick', 'Study Skills That Stick',
             'Better notes, better memory, less last-minute stress.', 'personal-development', 0.00, 'ALL_LEVELS',
             'Sreymom Chea', '00000000-0000-4000-8000-00000000d002')
        ) AS t(slug, title, subtitle, category, price, level, instructor, instructor_id)
    LOOP
        n := n + 1;
        -- Already there (for example you changed this file and Flyway ran it again): skip, never duplicate.
        CONTINUE WHEN EXISTS (SELECT 1 FROM courses WHERE slug = c.slug);
        cid := gen_random_uuid();

        INSERT INTO courses (
            id, slug, instructor_id, instructor_name, category_id, title, subtitle, description,
            level, language, price, status, student_count,
            rating_count, rating_average, star1_count, star2_count, star3_count, star4_count, star5_count,
            published_at, created_at, updated_at)
        VALUES (
            cid, c.slug, c.instructor_id::uuid, c.instructor,
            (SELECT id FROM categories WHERE slug = c.category),
            c.title, c.subtitle,
            c.subtitle || E'\n' || 'Short lessons, clear examples and practice at the end of every part. You can start with no experience.',
            c.level, 'English', c.price, 'PUBLISHED', 900 + n * 410,
            120, 4.48, 2, 3, 8, 30, 77,
            now() - (n * interval '9 days'), now() - (n * interval '12 days'), now() - (n * interval '9 days'));

        INSERT INTO course_learning_points (course_id, position, text) VALUES
            (cid, 0, 'Understand the main ideas, not only the steps'),
            (cid, 1, 'Build a small project you can show to others'),
            (cid, 2, 'Know where to go next');
        INSERT INTO course_requirements (course_id, position, text) VALUES
            (cid, 0, 'A computer with an internet connection'),
            (cid, 1, 'Curiosity. No other experience is needed');

        FOR s IN 1..2 LOOP
            sid := gen_random_uuid();
            INSERT INTO sections (id, course_id, title, position, created_at, updated_at)
            VALUES (sid, cid, sec_name[s], s - 1, now(), now());

            FOR l IN 1..3 LOOP
                IF l = 2 THEN
                    INSERT INTO lectures (id, section_id, course_id, title, type, position, free_preview,
                                          status, video_name, duration_seconds,
                                          mux_asset_id, mux_playback_id, created_at, updated_at)
                    VALUES (gen_random_uuid(), sid, cid, 'Video: ' || sec_name[s] || ' in action', 'VIDEO', l - 1, FALSE,
                            'READY', 'lesson-' || s || '.mp4', 600,
                            'demo-mux-asset', 'DS00Spx1CV902MCtPj5WknGlR102V5HFkDe', now(), now());
                ELSE
                    INSERT INTO lectures (id, section_id, course_id, title, type, position, free_preview,
                                          status, article, duration_seconds, created_at, updated_at)
                    VALUES (gen_random_uuid(), sid, cid,
                            CASE WHEN l = 1 THEN 'Read: ' || sec_name[s] ELSE 'Practice: ' || sec_name[s] END,
                            'ARTICLE', l - 1, (s = 1 AND l = 1), 'READY',
                            'This is a sample lesson for ' || c.title || E'.\n\nWrite your own notes here while you learn.',
                            300, now(), now());
                END IF;
            END LOOP;
        END LOOP;
    END LOOP;
END $$;

-- Demo courses made before the playback id was added get it too. Rows that already have one are left alone.
UPDATE lectures
SET mux_asset_id    = 'demo-mux-asset',
    mux_playback_id = 'DS00Spx1CV902MCtPj5WknGlR102V5HFkDe'
WHERE type = 'VIDEO'
  AND status = 'READY'
  AND mux_playback_id IS NULL
  AND mux_upload_id IS NULL
  AND course_id IN (SELECT id FROM courses WHERE instructor_id::text LIKE '00000000-0000-4000-8000-00000000d00%');
