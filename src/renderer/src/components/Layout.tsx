import { SidebarInset, SidebarProvider } from '@renderer/components/ui/sidebar'
import { AppSidebar } from './AppSidebar'
import { SiteHeader } from './SiteHeader'
import TerminalComponent from './Terminal'
import { cn } from 'cn'
import { useLocation } from 'react-router'

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation()

  return (
    <SidebarProvider
      className="size-full"
      style={
        {
          '--sidebar-width': 'calc(var(--spacing) * 50)'
        } as React.CSSProperties
      }
    >
      <AppSidebar />
      <SidebarInset className="size-full overflow-hidden">
        <SiteHeader />
        <div key={location.pathname} className="page-enter flex-1 overflow-auto p-4">
          {children}
        </div>
        <div className={cn('app-glass h-fit shrink-0 border-t transition-[height] duration-300')}>
          <TerminalComponent />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
