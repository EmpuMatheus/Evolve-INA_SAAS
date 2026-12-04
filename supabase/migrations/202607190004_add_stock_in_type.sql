-- Add STOCK_IN and STOCK_OUT to inventory_transaction_type enum
ALTER TYPE inventory_transaction_type ADD VALUE IF NOT EXISTS 'STOCK_IN';
ALTER TYPE inventory_transaction_type ADD VALUE IF NOT EXISTS 'STOCK_OUT';
