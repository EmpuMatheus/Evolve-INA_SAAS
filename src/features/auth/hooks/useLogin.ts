import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import type { LoginRequest } from '@/features/auth/types/Auth'

export const useLogin = () => {
  const navigate = useNavigate()
  const { login } = useAuth()

  return useMutation({
    mutationFn: (data: LoginRequest) => login(data.email, data.password),
    onSuccess: () => {
      toast.success('Login berhasil')
      navigate('/dashboard')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Login gagal')
    },
  })
}
