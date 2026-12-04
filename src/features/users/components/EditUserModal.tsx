import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { useUpdateUser } from '@/features/users/hooks/useUpdateUser'
import type { UserItem } from '@/features/users/types/User'

const editUserSchema = z.object({
  full_name: z.string().min(1, 'Nama harus diisi'),
  phone: z.string().optional(),
  role: z.enum(['Owner', 'Admin', 'Cashier']),
  is_active: z.boolean(),
})

type EditUserFormData = z.infer<typeof editUserSchema>

interface EditUserModalProps {
  open: boolean
  user: UserItem | null
  onClose: () => void
}

export const EditUserModal = ({ open, user, onClose }: EditUserModalProps) => {
  const updateUser = useUpdateUser()

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<EditUserFormData>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      full_name: '',
      phone: '',
      role: 'Cashier',
      is_active: true,
    },
  })

  useEffect(() => {
    if (user) {
      reset({
        full_name: user.full_name,
        phone: user.phone ?? '',
        role: user.role as 'Owner' | 'Admin' | 'Cashier',
        is_active: user.is_active,
      })
    }
  }, [user, reset])

  const onSubmit = async (data: EditUserFormData) => {
    if (!user) return
    await updateUser.mutateAsync({
      id: user.id,
      full_name: data.full_name,
      phone: data.phone ?? '',
      role: data.role,
      is_active: data.is_active,
    })
    onClose()
  }

  if (!open || !user) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-2xl dark:bg-zinc-950">
        <h2 className="text-lg font-semibold">Edit User</h2>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <Input
            id="email"
            label="Email"
            value={user.email}
            disabled
          />

          <Input
            id="full_name"
            label="Nama Lengkap"
            placeholder="Masukkan nama"
            error={errors.full_name?.message}
            {...register('full_name')}
          />

          <Input
            id="phone"
            label="No. Telepon"
            placeholder="Masukkan nomor telepon"
            error={errors.phone?.message}
            {...register('phone')}
          />

          <div className="space-y-1">
            <label className="text-sm font-medium text-card-foreground">
              Role
            </label>
            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <span>{field.value}</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Owner">Owner</SelectItem>
                    <SelectItem value="Admin">Admin</SelectItem>
                    <SelectItem value="Cashier">Cashier</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="is_active" className="text-sm font-medium text-card-foreground">
              Aktif
            </label>
            <Controller
              name="is_active"
              control={control}
              render={({ field }) => (
                <input
                  id="is_active"
                  type="checkbox"
                  className="h-5 w-5 rounded-[6px] border-border accent-primary"
                  checked={field.value}
                  onChange={(e) => field.onChange(e.target.checked)}
                />
              )}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={updateUser.isPending}>
              {updateUser.isPending ? (
                <>
                  <Loader2 size={16} className="mr-2 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                'Simpan'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
