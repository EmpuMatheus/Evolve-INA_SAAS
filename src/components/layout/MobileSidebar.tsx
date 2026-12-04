import { Sheet, SheetContent } from '@/components/ui/sheet'
import { SidebarContent } from '@/components/layout/Sidebar'

interface MobileSidebarProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onLogout: () => void
}

export const MobileSidebar = ({
  open,
  onOpenChange,
  onLogout,
}: MobileSidebarProps) => {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="w-72 p-0 bg-background dark:bg-zinc-950 border-r shadow-xl"
      >
        <SidebarContent onLogout={onLogout} />
      </SheetContent>
    </Sheet>
  )
}
