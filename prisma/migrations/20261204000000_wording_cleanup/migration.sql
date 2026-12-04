-- Product copy must not mention graduation projects (owner's rule). Text-only, idempotent.
UPDATE "Product"
SET "description" = replace("description", 'ومشاريع التخرج', 'والمشاريع')
WHERE "description" LIKE '%مشاريع التخرج%';

UPDATE "Product"
SET "translations" = replace("translations"::text, 'and graduation projects', 'and projects')::jsonb
WHERE "translations"::text LIKE '%graduation projects%';
