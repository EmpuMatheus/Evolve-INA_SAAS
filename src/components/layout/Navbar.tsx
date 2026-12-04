import { Search, Menu } from 'lucide-react'
import { ThemeToggle } from './ThemeToggle'
import { UserMenu } from './UserMenu'
import { Button } from '@/components/ui/button'

interface NavbarProps {
  onToggleSidebar: () => void
}

export const Navbar = ({ onToggleSidebar }: NavbarProps) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-16 border-b bg-background shadow-sm lg:static lg:z-auto lg:shadow-none flex items-center gap-4 px-4 md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onToggleSidebar}
        aria-label="Open sidebar"
      >
        <Menu size={20} />
      </Button>

      <div className="relative ml-auto hidden flex-1 md:block md:max-w-md">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="text"
          placeholder="Search..."
          className="h-10 w-full rounded-[12px] border border-border bg-transparent pl-10 pr-3 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
        />
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  )
}
