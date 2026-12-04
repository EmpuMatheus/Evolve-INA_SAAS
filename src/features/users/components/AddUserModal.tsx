import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, CheckCircle, Copy, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { useCreateUser } from '@/features/users/hooks/useCreateUser'

const DEFAULT_PASSWORD = 'Evolve@2026'

const addUserSchema = z.object({
  email: z.string().email('Email tidak valid'),
  full_name: z.string().min(1, 'Nama harus diisi'),
  role: z.enum(['Admin', 'Cashier']),
})

type AddUserFormData = z.infer<typeof addUserSchema>

interface AddUserModalProps {
  open: boolean
  onClose: () => void
}

export const AddUserModal = ({ open, onClose }: AddUserModalProps) => {
  const createUser = useCreateUser()
  const [step, setStep] = useState<'form' | 'success'>('form')
  const [createdEmail, setCreatedEmail] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<AddUserFormData>({
    resolver: zodResolver(addUserSchema),
    defaultValues: { role: 'Cashier' },
  })

  const onSubmit = async (data: AddUserFormData) => {
    const result = await createUser.mutateAsync(data)
    setCreatedEmail(result.email)
    setStep('success')
    toast.success('User berhasil dibuat')
  }

  const handleCopy = async () => {
    const text = `Email:\n${createdEmail}\n\nPassword:\n${DEFAULT_PASSWORD}`
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Credentials berhasil disalin')
    } catch {
      toast.error('Gagal menyalin ke clipboard')
    }
  }

  const handleClose = () => {
    setStep('form')
    setCreatedEmail('')
    reset()
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-2xl dark:bg-zinc-950">
        {step === 'form' ? (
          <>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Tambah User</h2>
              <button onClick={handleClose} aria-label="Tutup">
                <X size={20} className="text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              <Input
                id="full_name"
                label="Nama Lengkap"
                placeholder="Masukkan nama"
                error={errors.full_name?.message}
                {...register('full_name')}
              />
              <Input
                id="email"
                type="email"
                label="Email"
                placeholder="Masukkan email"
                error={errors.email?.message}
                {...register('email')}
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
                        <SelectItem value="Admin">Admin</SelectItem>
                        <SelectItem value="Cashier">Cashier</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="outline" onClick={handleClose}>
                  Batal
                </Button>
                <Button type="submit" disabled={createUser.isPending}>
                  {createUser.isPending ? (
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
          </>
        ) : (
          <>
            <div className="flex flex-col items-center gap-4 py-4 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-success/10">
                <CheckCircle size={28} className="text-success" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">User berhasil dibuat</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Berikut credentials untuk pengguna baru
                </p>
              </div>
            </div>

            <div className="rounded-[12px] border border-border bg-muted p-4">
              <div className="space-y-2 text-sm">
                <div>
                  <span className="font-medium">Email:</span>
                  <span className="ml-2 text-muted-foreground break-all">{createdEmail}</span>
                </div>
                <div>
                  <span className="font-medium">Password sementara:</span>
                  <span className="ml-2 font-mono text-muted-foreground">{DEFAULT_PASSWORD}</span>
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs text-muted-foreground">
              Pengguna diwajibkan mengganti password saat login pertama.
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={handleCopy}>
                <Copy size={16} className="mr-2" />
                Copy Credentials
              </Button>
              <Button onClick={handleClose}>Tutup</Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
