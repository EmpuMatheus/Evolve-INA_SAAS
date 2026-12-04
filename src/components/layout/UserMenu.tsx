import { User, LogOut, UserCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'

export const UserMenu = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex items-center gap-2 rounded-[12px] px-2 py-1.5 text-sm transition-colors hover:bg-muted"
          aria-label="User menu"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-muted">
            <User size={16} className="text-muted-foreground" />
          </div>
          <div className="hidden text-left md:block">
            <p className="text-sm font-medium leading-tight">{user?.full_name}</p>
            <p className="text-xs capitalize text-muted-foreground">{user?.role}</p>
          </div>
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" collisionPadding={16}>
        <div className="border-b border-border px-3 py-2 md:hidden">
          <p className="text-sm font-medium">{user?.full_name}</p>
          <p className="text-xs capitalize text-muted-foreground">{user?.role}</p>
        </div>
        <DropdownMenuItem onClick={() => navigate('/settings/users')}>
          <UserCircle size={16} />
          My Profile
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => logout()}>
          <LogOut size={16} />
          Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
