-- Add category_code to categories table
ALTER TABLE categories ADD COLUMN IF NOT EXISTS category_code VARCHAR(2);

-- Generate codes for existing rows that have NULL category_code
UPDATE categories
SET category_code = UPPER(LEFT(REGEXP_REPLACE(name, '[^A-Za-z]', '', 'g'), 2))
WHERE category_code IS NULL AND deleted_at IS NULL;

-- Handle duplicate codes by appending a letter
WITH duplicates AS (
  SELECT id, category_code,
    ROW_NUMBER() OVER (PARTITION BY category_code ORDER BY created_at) AS rn
  FROM categories
  WHERE deleted_at IS NULL
)
UPDATE categories c
SET category_code = c.category_code || CHR(64 + d.rn::integer)
FROM duplicates d
WHERE c.id = d.id AND d.rn > 1;

-- Now enforce NOT NULL and UNIQUE
ALTER TABLE categories ALTER COLUMN category_code SET NOT NULL;
ALTER TABLE categories ADD CONSTRAINT categories_category_code_key UNIQUE (category_code);

COMMENT ON COLUMN categories.category_code IS 'Unique 2-letter category code for internal references';
