import { ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { LayoutDashboard, CheckSquare, FolderGit2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const nav = [
    { href: '/', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/tasks', label: 'All Tasks', icon: CheckSquare },
    { href: '/projects', label: 'Projects', icon: FolderGit2 },
  ];

  return (
    <div className="flex h-[100dvh] w-full bg-background overflow-hidden text-foreground selection:bg-primary selection:text-primary-foreground">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-border bg-card/50 backdrop-blur-xl">
        <div className="p-4 border-b border-border flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-primary-foreground font-bold font-mono">
            T
          </div>
          <span className="font-bold tracking-tight text-lg">TaskTracker</span>
        </div>
        
        <div className="flex-1 py-4 flex flex-col gap-1 px-3">
          <div className="text-xs font-mono text-muted-foreground mb-2 px-3 uppercase tracking-wider">Navigation</div>
          {nav.map((item) => {
            const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors hover-elevate",
                  isActive 
                    ? "bg-secondary text-foreground" 
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <item.icon size={16} className={isActive ? "text-primary" : ""} />
                {item.label}
              </Link>
            )
          })}
        </div>
      </aside>

      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden relative">
        <main className="flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth pb-24 md:pb-8">
          <div className="max-w-5xl mx-auto w-full">
            {children}
          </div>
        </main>
        
        {/* Mobile Navigation */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border bg-card/90 backdrop-blur-xl pb-safe z-40">
          <div className="flex justify-around items-center h-16">
            {nav.map((item) => {
              const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
              return (
                <Link 
                  key={item.href} 
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center justify-center w-full h-full gap-1 transition-colors",
                    isActive ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  <item.icon size={20} />
                  <span className="text-[10px] font-medium">{item.label}</span>
                </Link>
              )
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}