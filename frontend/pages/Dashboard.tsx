
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckSquare, DollarSign, Users, Phone, Calendar, Clock,
  Bot, ArrowRight, AlertCircle, CheckCircle, Activity
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Skeleton } from '../lib/shadcn/skeleton'
import { useGetDashboardData } from '../hooks/backend/dashboard'
import { cn } from '../lib/shadcn/utils'

function KpiCard({
  label, value, sub, icon: Icon, trend, color
}: {
  label: string; value: string | number; sub?: string
  icon: React.ElementType; trend?: string; color: string
}) {
  return (
    <Card>
      <CardContent className="pt-5 pb-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
            <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
            {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
            {trend && <p className="text-xs text-primary mt-1 font-medium">{trend}</p>}
          </div>
          <div className={cn('p-2.5 rounded-lg', color)}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

const PRIORITY_COLOR: Record<string, string> = {
  urgent: 'bg-destructive/10 text-destructive border-destructive/20',
  high: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
  medium: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20',
  low: 'bg-muted text-muted-foreground border-border',
}

const STATUS_COLOR: Record<string, string> = {
  todo: 'bg-muted text-muted-foreground',
  in_progress: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  done: 'bg-primary/10 text-primary',
  urgent: 'bg-destructive/10 text-destructive',
}

const AGENT_COLORS: Record<string, string> = {
  Operations: 'bg-purple-500/20 text-purple-600 dark:text-purple-400',
  Sales: 'bg-blue-500/20 text-blue-600 dark:text-blue-400',
  Support: 'bg-green-500/20 text-green-600 dark:text-green-400',
  Finance: 'bg-yellow-500/20 text-yellow-600 dark:text-yellow-400',
  Marketing: 'bg-pink-500/20 text-pink-600 dark:text-pink-400',
}

export default function Dashboard() {
  const { data, loading, trigger } = useGetDashboardData()
  const navigate = useNavigate()

  useEffect(() => { trigger({}) }, [])

  if (loading) return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  )

  const { kpis, upcomingAppointments, activeAgents, clockedIn, recentTasks, recentCalls } = data ?? {
    kpis: { tasks: {}, deals: {}, contacts: {}, calls: {} },
    upcomingAppointments: [], activeAgents: [], clockedIn: [],
    recentTasks: [], recentCalls: [],
  }

  const formatCurrency = (v: unknown) => v ? `$${Number(v).toLocaleString()}` : '$0'

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Control Center</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <Badge variant="outline" className="gap-1.5 text-primary border-primary/30">
          <Activity className="w-3 h-3" />
          {activeAgents?.length ?? 0} Agents Active
        </Badge>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Open Tasks" icon={CheckSquare}
          value={`${Number((kpis?.tasks as Record<string, unknown>)?.['in_progress'] ?? 0) + Number((kpis?.tasks as Record<string, unknown>)?.['todo'] ?? 0)}`}
          sub={`${(kpis?.tasks as Record<string, unknown>)?.['urgent'] ?? 0} urgent`}
          trend="↑ Active work"
          color="bg-blue-500/10 text-blue-600 dark:text-blue-400"
        />
        <KpiCard
          label="Pipeline Value" icon={DollarSign}
          value={formatCurrency((kpis?.deals as Record<string, unknown>)?.['pipeline_value'])}
          sub={`${(kpis?.deals as Record<string, unknown>)?.['near_close'] ?? 0} near close`}
          trend="↑ Active deals"
          color="bg-primary/10 text-primary"
        />
        <KpiCard
          label="Contacts" icon={Users}
          value={`${(kpis?.contacts as Record<string, unknown>)?.['total'] ?? 0}`}
          sub={`${(kpis?.contacts as Record<string, unknown>)?.['customers'] ?? 0} customers · ${(kpis?.contacts as Record<string, unknown>)?.['leads'] ?? 0} leads`}
          color="bg-purple-500/10 text-purple-600 dark:text-purple-400"
        />
        <KpiCard
          label="Calls This Week" icon={Phone}
          value={`${(kpis?.calls as Record<string, unknown>)?.['this_week'] ?? 0}`}
          sub={`${(kpis?.calls as Record<string, unknown>)?.['total'] ?? 0} total logged`}
          color="bg-orange-500/10 text-orange-600 dark:text-orange-400"
        />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Tasks */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold">Recent Tasks</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/tasks')} className="text-xs gap-1 h-7">
                View all <ArrowRight className="w-3 h-3" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-2 pt-0">
              {(recentTasks as Array<Record<string, unknown>>)?.map((task) => (
                <div key={String(task['id'])} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-accent transition-colors">
                  <div className={cn('flex items-center justify-center w-6 h-6 rounded-full shrink-0',
                    task['status'] === 'done' ? 'bg-primary/20' : 'bg-muted')}>
                    {task['status'] === 'done'
                      ? <CheckCircle className="w-3.5 h-3.5 text-primary" />
                      : <AlertCircle className="w-3.5 h-3.5 text-muted-foreground" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={cn('text-sm font-medium truncate', task['status'] === 'done' && 'line-through text-muted-foreground')}>
                      {String(task['title'])}
                    </p>
                    <p className="text-xs text-muted-foreground">{String(task['assignee'] ?? 'Unassigned')}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 capitalize', PRIORITY_COLOR[String(task['priority'])])}>
                      {String(task['priority'])}
                    </Badge>
                    <Badge variant="secondary" className={cn('text-[10px] px-1.5 py-0 capitalize', STATUS_COLOR[String(task['status'])])}>
                      {String(task['status']).replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* AI Agents Status */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Bot className="w-4 h-4 text-primary" /> AI Agents
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/agents')} className="text-xs gap-1 h-7">
                Manage <ArrowRight className="w-3 h-3" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-2 pt-0">
              {(activeAgents as Array<Record<string, unknown>>)?.map((agent) => (
                <div key={String(agent['name'])} className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-accent transition-colors">
                  <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold',
                    AGENT_COLORS[String(agent['department'])] ?? 'bg-muted text-muted-foreground')}>
                    {String(agent['name']).slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold">{String(agent['name'])}</p>
                    <p className="text-xs text-muted-foreground truncate">{String(agent['role'])}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    <span className="text-xs text-primary font-medium">Online</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Clocked In */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" /> On The Clock
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/time')} className="text-xs gap-1 h-7">
                Details <ArrowRight className="w-3 h-3" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-2 pt-0">
              {(clockedIn as Array<Record<string, unknown>>)?.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-2">No one clocked in</p>
              )}
              {(clockedIn as Array<Record<string, unknown>>)?.map((e, i) => {
                const since = e['clock_in'] ? Math.round((Date.now() - new Date(String(e['clock_in'])).getTime()) / 3600000 * 10) / 10 : 0
                return (
                  <div key={i} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-muted/50">
                    <p className="text-sm font-medium">{String(e['name'])}</p>
                    <span className="text-xs text-muted-foreground">{since}h</span>
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Bottom grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Appointments */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" /> Upcoming Appointments
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/appointments')} className="text-xs gap-1 h-7">
              Calendar <ArrowRight className="w-3 h-3" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            {(upcomingAppointments as Array<Record<string, unknown>>)?.slice(0, 3).map((apt) => (
              <div key={String(apt['id'])} className="flex gap-3 p-2.5 rounded-lg hover:bg-accent transition-colors">
                <div className="text-center min-w-[40px]">
                  <p className="text-lg font-bold text-primary leading-tight">
                    {new Date(String(apt['start_time'])).getDate()}
                  </p>
                  <p className="text-[10px] text-muted-foreground uppercase">
                    {new Date(String(apt['start_time'])).toLocaleString('en-US', { month: 'short' })}
                  </p>
                </div>
                <div className="flex-1 min-w-0 border-l border-border pl-3">
                  <p className="text-sm font-medium truncate">{String(apt['title'])}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(String(apt['start_time'])).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                    {apt['location'] ? ` · ${String(apt['location'])}` : ''}
                  </p>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 mt-1 capitalize">
                    {String(apt['meeting_type'])}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent Calls */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Phone className="w-4 h-4 text-primary" /> Recent Calls
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/calls')} className="text-xs gap-1 h-7">
              View all <ArrowRight className="w-3 h-3" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2 pt-0">
            {(recentCalls as Array<Record<string, unknown>>)?.map((call) => {
              const dur = Number(call['duration_seconds'])
              const durStr = dur > 0 ? `${Math.floor(dur / 60)}m ${dur % 60}s` : 'N/A'
              return (
                <div key={String(call['id'])} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-accent transition-colors">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                    <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {call['first_name'] ? `${call['first_name']} ${call['last_name'] ?? ''}` : 'Unknown'}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{String(call['company'] ?? call['phone_number'] ?? '')}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-medium">{durStr}</p>
                    <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0',
                      call['sentiment'] === 'positive' ? 'text-primary border-primary/30' :
                      call['sentiment'] === 'negative' ? 'text-destructive border-destructive/30' : '')}>
                      {String(call['direction'])}
                    </Badge>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
