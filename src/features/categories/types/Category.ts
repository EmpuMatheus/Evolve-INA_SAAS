export interface CategoryRow {
  id: string
  category_code: string
  name: string
  description: string | null
  created_at: string
  updated_at: string
}

export interface CategoryItem {
  id: string
  category_code: string
  name: string
  description: string | null
  created_at: string
}

export interface CreateCategoryInput {
  category_code: string
  name: string
  description: string | null
}

export interface UpdateCategoryInput {
  id: string
  category_code: string
  name: string
  description: string | null
}
