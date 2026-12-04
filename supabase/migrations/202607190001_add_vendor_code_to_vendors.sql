-- Add vendor_code to vendors table
-- For existing data, generate code from first 3 uppercase letters of name
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS vendor_code VARCHAR(3);

-- Generate codes for existing rows that have NULL vendor_code
UPDATE vendors
SET vendor_code = UPPER(LEFT(REGEXP_REPLACE(name, '[^A-Za-z]', '', 'g'), 3))
WHERE vendor_code IS NULL AND deleted_at IS NULL;

-- Handle duplicate codes by appending suffix
UPDATE vendors v
SET vendor_code = v.vendor_code || SUBSTRING(md5(random()::text) FROM 1 FOR 1)
WHERE v.id IN (
  SELECT v2.id FROM vendors v2
  WHERE v2.deleted_at IS NULL
  GROUP BY v2.id
  HAVING (
    SELECT COUNT(*) FROM vendors v3
    WHERE v3.vendor_code = v2.vendor_code AND v3.deleted_at IS NULL
  ) > 1
);

-- Now enforce NOT NULL and UNIQUE
ALTER TABLE vendors ALTER COLUMN vendor_code SET NOT NULL;
ALTER TABLE vendors ADD CONSTRAINT vendors_vendor_code_key UNIQUE (vendor_code);

COMMENT ON COLUMN vendors.vendor_code IS 'Unique 3-letter vendor code for internal references';
