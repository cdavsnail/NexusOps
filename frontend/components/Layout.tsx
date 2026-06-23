
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Brain, Cpu, CheckSquare, Calendar, Clock,
  Users, Phone, MessageSquare, Bot, Settings, ChevronLeft, ChevronRight,
  Zap, Bell, Search, ChevronDown, ChevronRight as Chevron,
  DollarSign, TrendingUp, Shield, Globe, Mail,
  UserCheck, Package, Telescope, PhoneCall
} from 'lucide-react'
import { cn } from '../lib/shadcn/utils'
import { Button } from '../lib/shadcn/button'

const NAV_SECTIONS = [
  {
    label: 'Command',
    items: [
      { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    ],
  },
  {
    label: 'Sales & Revenue',
    items: [
      { to: '/sales', icon: TrendingUp, label: 'Sales Hub' },
      { to: '/crm', icon: Users, label: 'CRM' },
      { to: '/calls', icon: Phone, label: 'Call Logs' },
      { to: '/receptionist', icon: PhoneCall, label: 'AI Receptionist' },
    ],
  },
  {
    label: 'Finance',
    items: [
      { to: '/finance', icon: DollarSign, label: 'Finance & Billing' },
      { to: '/products', icon: Package, label: 'Services & Products' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/tasks', icon: CheckSquare, label: 'Tasks' },
      { to: '/appointments', icon: Calendar, label: 'Appointments' },
      { to: '/time', icon: Clock, label: 'Time & Attendance' },
    ],
  },
  {
    label: 'People',
    items: [
      { to: '/people', icon: UserCheck, label: 'HR & People' },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/knowledge', icon: Brain, label: 'Knowledge Base' },
      { to: '/market', icon: Telescope, label: 'Market Intel' },
    ],
  },
  {
    label: 'AI Workforce',
    items: [
      { to: '/agents', icon: Bot, label: 'Agent Studio' },
      { to: '/kernel', icon: Cpu, label: 'Kernel Runtime' },
    ],
  },
  {
    label: 'Communications',
    items: [
      { to: '/email', icon: Mail, label: 'Email Hub' },
      { to: '/comms', icon: MessageSquare, label: 'Marketing & Comms' },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/system', icon: Shield, label: 'System & Security' },
      { to: '/settings', icon: Settings, label: 'Settings' },
    ],
  },
]

interface LayoutProps {
  children: React.ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set())
  const location = useLocation()

  const toggleSection = (label: string) => {
    setCollapsedSections(prev => {
      const next = new Set(prev)
      if (next.has(label)) next.delete(label)
      else next.add(label)
      return next
    })
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className={cn(
        'flex flex-col bg-card border-r border-border transition-all duration-300 shrink-0',
        collapsed ? 'w-14' : 'w-56'
      )}>
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-3 py-3.5 border-b border-border h-[54px]">
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-primary shrink-0">
            <Zap className="w-3.5 h-3.5 text-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <p className="font-bold text-sm text-foreground leading-tight">NexusOps</p>
              <p className="text-[10px] text-muted-foreground leading-tight">AI Business OS</p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-2 px-1.5 space-y-0.5 scrollbar-thin">
          {NAV_SECTIONS.map((section) => {
            const isSectionCollapsed = collapsedSections.has(section.label)
            return (
              <div key={section.label} className="mb-1">
                {!collapsed && (
                  <button
                    onClick={() => toggleSection(section.label)}
                    className="flex items-center justify-between w-full px-2 py-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
                  >
                    {section.label}
                    <Chevron className={cn('w-3 h-3 transition-transform', isSectionCollapsed ? '' : 'rotate-90')} />
                  </button>
                )}
                {(!isSectionCollapsed || collapsed) && (
                  <ul className="space-y-0.5 mt-0.5">
                    {section.items.map(({ to, icon: Icon, label }) => {
                      const active = location.pathname === to
                      return (
                        <li key={to}>
                          <Link
                            to={to}
                            className={cn(
                              'flex items-center gap-2.5 px-2 py-1.5 rounded-md text-xs transition-colors',
                              active
                                ? 'bg-primary text-primary-foreground font-medium'
                                : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                            )}
                            title={collapsed ? label : undefined}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            {!collapsed && <span className="truncate">{label}</span>}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )
          })}
        </nav>

        {/* Collapse Toggle */}
        <div className="p-1.5 border-t border-border">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="flex items-center justify-center w-full h-7 rounded-md hover:bg-accent text-muted-foreground transition-colors"
          >
            {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Top Header */}
        <header className="h-[54px] border-b border-border bg-card flex items-center gap-4 px-4 shrink-0">
          <div className="flex items-center gap-2 flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <input
              placeholder="Search NexusOps..."
              className="bg-transparent text-xs outline-none w-full placeholder:text-muted-foreground text-foreground"
            />
          </div>
          <div className="flex items-center gap-1.5 ml-auto">
            <Button variant="ghost" size="icon" className="relative w-8 h-8">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-destructive rounded-full" />
            </Button>
            <Button variant="ghost" size="icon" className="w-8 h-8">
              <Globe className="w-4 h-4" />
            </Button>
            <div className="flex items-center gap-2 pl-2 border-l border-border">
              <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center">
                <span className="text-[11px] font-bold text-primary-foreground">AO</span>
              </div>
              <div className="hidden sm:block">
                <p className="text-xs font-semibold text-foreground leading-tight">Admin Owner</p>
                <p className="text-[10px] text-muted-foreground leading-tight">Business Owner</p>
              </div>
              <ChevronDown className="w-3 h-3 text-muted-foreground" />
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-background">
          {children}
        </main>
      </div>
    </div>
  )
}
