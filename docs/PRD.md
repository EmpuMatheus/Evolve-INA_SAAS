# Product Requirements Document — Master Data

## Categories

| Field | Type | Required | Unique | Notes |
|-------|------|----------|--------|-------|
| Category Code | VARCHAR(2) | ✅ | ✅ | 2 huruf A-Z, uppercase |
| Category Name | VARCHAR(255) | ✅ | ❌ | Maksimal 100 karakter |
| Description | TEXT | ❌ | ❌ | Opsional |

**Display in Product dropdown:** `<CODE> - <Name>` (contoh: `TS - T-Shirt`)

---

## Vendors

| Field | Type | Required | Unique | Notes |
|-------|------|----------|--------|-------|
| Vendor Code | VARCHAR(3) | ✅ | ✅ | 3 huruf A-Z, uppercase |
| Vendor Name | VARCHAR(255) | ✅ | ❌ | Maksimal 100 karakter |
| Contact Person | VARCHAR(255) | ❌ | ❌ | |
| Phone | VARCHAR(50) | ❌ | ❌ | Numeric only, min 8 digit |
| Email | VARCHAR(255) | ❌ | ❌ | Format email valid |
| Address | TEXT | ❌ | ❌ | |

---

## Customers

| Field | Type | Required | Unique | Notes |
|-------|------|----------|--------|-------|
| Name | VARCHAR(255) | ✅ | ❌ | |
| Phone | VARCHAR(50) | ❌ | ❌ | |
| Email | VARCHAR(255) | ❌ | ❌ | |
| Address | TEXT | ❌ | ❌ | |
| Member Code | VARCHAR(50) | ❌ | ✅ | Unique validation |

---

## Products

| Field | Type | Required | Unique | Notes |
|-------|------|----------|--------|-------|
| Category | UUID (FK) | ✅ | ❌ | Relasi ke categories |
| Vendor | UUID (FK) | ❌ | ❌ | Relasi ke vendors |
| Name | VARCHAR(255) | ✅ | ❌ | |
| Description | TEXT | ❌ | ❌ | |
| Status | VARCHAR(50) | ❌ | ❌ | Default: active |

---

## Product Variants

| Field | Type | Required | Unique | Notes |
|-------|------|----------|--------|-------|
| Product | UUID (FK) | ✅ | ❌ | Relasi ke products |
| SKU | VARCHAR(100) | ✅ (auto) | ✅ | Format: `<CatCode>-<VenCode>-<RunningNumber>` |
| Color | VARCHAR(100) | ❌ | ❌ | |
| Cost Price | DECIMAL(15,2) | ✅ | ❌ | Min 0 |
| Selling Price | DECIMAL(15,2) | ✅ | ❌ | Min 0 |
| Image URL | TEXT | ❌ | ❌ | |
| Is Active | BOOLEAN | ❌ | ❌ | Default: true |

---

## Business Rules

1. **Product** must have at least **1 Variant**
2. **SKU** is auto-generated and **readonly**
3. **Barcode** is managed by **Inventory module**, not Master Data
4. **Size** is not used in this business process
5. **Delete Product** cascades soft-delete to all variants
6. **SKU format**: `<CategoryCode>-<VendorCode>-<RunningNumber>` (e.g., `JC-EVO-00001`)
7. **Running number** is global (not per category/vendor)
