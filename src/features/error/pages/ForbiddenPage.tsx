import { useNavigate } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const ForbiddenPage = () => {
  const navigate = useNavigate()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--bg)] p-4">
      <ShieldAlert size={64} className="text-danger" />
      <h1 className="text-3xl font-semibold">403</h1>
      <p className="text-center text-muted-foreground">
        Anda tidak memiliki akses ke halaman ini.
      </p>
      <div className="flex gap-3">
        <Button variant="outline" onClick={() => navigate(-1)}>
          Kembali
        </Button>
        <Button onClick={() => navigate('/dashboard')}>
          Dashboard
        </Button>
      </div>
    </div>
  )
}
