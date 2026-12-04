import { supabase } from '@/lib/supabase'
import type { CategoryRow, CategoryItem, CreateCategoryInput, UpdateCategoryInput } from '@/features/categories/types/Category'

const mapRow = (row: CategoryRow): CategoryItem => ({
  id: row.id,
  category_code: row.category_code,
  name: row.name,
  description: row.description,
  created_at: row.created_at,
})

export const categoryService = {
  getCategories: async (): Promise<CategoryItem[]> => {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .is('deleted_at', null)
      .order('name', { ascending: true })

    if (error) {
      console.error('[categoryService.getCategories]', error)
      throw new Error(error.message)
    }
    return (data as CategoryRow[]).map(mapRow)
  },

  getCategoriesForSelect: async (): Promise<{ id: string; category_code: string; name: string }[]> => {
    const { data, error } = await supabase
      .from('categories')
      .select('id, category_code, name')
      .is('deleted_at', null)
      .order('name', { ascending: true })

    if (error) throw new Error(error.message)
    return data ?? []
  },

  checkCategoryCodeExists: async (categoryCode: string): Promise<boolean> => {
    const { data, error } = await supabase
      .from('categories')
      .select('id')
      .eq('category_code', categoryCode)
      .is('deleted_at', null)
      .maybeSingle()

    if (error) throw new Error(error.message)
    return !!data
  },

  checkCategoryCodeExistsExclude: async (categoryCode: string, excludeId: string): Promise<boolean> => {
    const { data, error } = await supabase
      .from('categories')
      .select('id')
      .eq('category_code', categoryCode)
      .is('deleted_at', null)
      .neq('id', excludeId)
      .maybeSingle()

    if (error) throw new Error(error.message)
    return !!data
  },

  createCategory: async (input: CreateCategoryInput): Promise<CategoryItem> => {
    const exists = await categoryService.checkCategoryCodeExists(input.category_code)
    if (exists) throw new Error(`Kode kategori "${input.category_code}" sudah digunakan`)

    const { data, error } = await supabase
      .from('categories')
      .insert({ category_code: input.category_code, name: input.name, description: input.description })
      .select()
      .single()

    if (error) throw new Error(error.message)
    return mapRow(data as CategoryRow)
  },

  updateCategory: async (input: UpdateCategoryInput): Promise<void> => {
    const exists = await categoryService.checkCategoryCodeExistsExclude(input.category_code, input.id)
    if (exists) throw new Error(`Kode kategori "${input.category_code}" sudah digunakan`)

    const { error } = await supabase
      .from('categories')
      .update({ category_code: input.category_code, name: input.name, description: input.description })
      .eq('id', input.id)

    if (error) throw new Error(error.message)
  },

  deleteCategory: async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('categories')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id)

    if (error) throw new Error(error.message)
  },
}
