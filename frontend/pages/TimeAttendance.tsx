
import { useEffect, useState } from 'react'
import { Clock, UserCheck, UserX, Timer, RefreshCw, Calendar } from 'lucide-react'
import { Card, CardContent } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../lib/shadcn/tabs'
import { useGetTimeData } from '../hooks/backend/time'
import { useClockAction } from '../hooks/backend/time'
import { cn } from '../lib/shadcn/utils'

type Employee = {
  id: number; name: string; email: string; role: string; department: string; hourly_rate: number; status: string
}

type TimeEntry = {
  id: number; employee_id: number; employee_name: string; department: string; hourly_rate: number
  clock_in: string; clock_out: string | null; break_minutes: number; notes: string; status: string
}

export default function TimeAttendance() {
  const { data, loading, trigger } = useGetTimeData()
  const { trigger: clockAction, loading: clocking } = useClockAction()
  const [selectedEmployee, setSelectedEmployee] = useState<string>('')

  useEffect(() => { trigger({}) }, [])

  const { employees = [], entries = [], activeNow = [] } = (data as {
    employees: Employee[]; entries: TimeEntry[]; activeNow: Array<Record<string, unknown>>
  } | undefined) ?? {}

  const calcHours = (entry: TimeEntry) => {
    const end = entry.clock_out ? new Date(entry.clock_out) : new Date()
    const mins = (end.getTime() - new Date(entry.clock_in).getTime()) / 60000
    const net = Math.max(0, mins - (entry.break_minutes ?? 0))
    return (net / 60).toFixed(2)
  }

  const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  const isClockedIn = (empId: number) => activeNow.some(a => Number(a['employee_id']) === empId || 
    employees.find(e => e.id === empId)?.name === a['employee_name'])

  const handleClock = async (empId: number) => {
    const action = isClockedIn(empId) ? 'out' : 'in'
    await clockAction({ employeeId: empId, action })
    trigger({})
  }

  const totalHoursToday = entries
    .filter(e => new Date(e.clock_in).toDateString() === new Date().toDateString())
    .reduce((sum, e) => sum + Number(calcHours(e)), 0)

  const totalPayrollToday = entries
    .filter(e => new Date(e.clock_in).toDateString() === new Date().toDateString())
    .reduce((sum, e) => sum + Number(calcHours(e)) * (e.hourly_rate ?? 0), 0)

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Clock className="w-6 h-6 text-primary" /> Time & Attendance
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {activeNow.length} employees currently on the clock
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => trigger({})}>
          <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Refresh
        </Button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Clocked In Now', value: activeNow.length, icon: UserCheck, color: 'text-primary' },
          { label: 'Not Clocked In', value: employees.length - activeNow.length, icon: UserX, color: 'text-muted-foreground' },
          { label: 'Hours Logged Today', value: `${totalHoursToday.toFixed(1)}h`, icon: Timer, color: 'text-blue-500' },
          { label: 'Est. Payroll Today', value: `$${totalPayrollToday.toFixed(0)}`, icon: Calendar, color: 'text-purple-500' },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-3 flex items-center gap-3">
              <Icon className={cn('w-5 h-5', color)} />
              <div>
                <p className="text-xl font-bold">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="live">
        <TabsList>
          <TabsTrigger value="live">Live Status</TabsTrigger>
          <TabsTrigger value="timesheet">Timesheets</TabsTrigger>
          <TabsTrigger value="employees">Employees</TabsTrigger>
        </TabsList>

        {/* Live Status */}
        <TabsContent value="live" className="mt-4">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {employees.map((emp) => {
                const active = activeNow.find(a => a['employee_name'] === emp.name)
                const clockedIn = Boolean(active)
                const elapsed = active?.['clock_in']
                  ? Math.round((Date.now() - new Date(String(active['clock_in'])).getTime()) / 3600000 * 10) / 10
                  : null

                return (
                  <Card key={emp.id} className={cn('transition-colors', clockedIn ? 'border-primary/40' : '')}>
                    <CardContent className="py-4 px-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className={cn('w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm',
                            clockedIn ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
                            {emp.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{emp.name}</p>
                            <p className="text-xs text-muted-foreground">{emp.role} · {emp.department}</p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5">
                          <div className={cn('flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium',
                            clockedIn ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground')}>
                            <span className={cn('w-1.5 h-1.5 rounded-full', clockedIn ? 'bg-primary' : 'bg-muted-foreground')} />
                            {clockedIn ? 'Clocked In' : 'Off'}
                          </div>
                          {elapsed !== null && (
                            <span className="text-[10px] text-muted-foreground">{elapsed}h elapsed</span>
                          )}
                        </div>
                      </div>
                      <div className="mt-3">
                        <Button
                          variant={clockedIn ? 'outline' : 'default'}
                          size="sm"
                          className="w-full h-8 text-xs"
                          onClick={() => handleClock(emp.id)}
                          disabled={clocking}
                        >
                          {clockedIn ? (
                            <><UserX className="w-3.5 h-3.5 mr-1.5" /> Clock Out</>
                          ) : (
                            <><UserCheck className="w-3.5 h-3.5 mr-1.5" /> Clock In</>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* Timesheets */}
        <TabsContent value="timesheet" className="mt-4">
          <div className="flex items-center gap-3 mb-4">
            <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
              <SelectTrigger className="h-8 w-48 text-xs">
                <SelectValue placeholder="All Employees" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Employees</SelectItem>
                {employees.map(e => (
                  <SelectItem key={e.id} value={String(e.id)}>{e.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            {entries
              .filter(e => !selectedEmployee || String(e.employee_id) === selectedEmployee)
              .map((entry) => {
                const hours = calcHours(entry)
                const earnings = (Number(hours) * (entry.hourly_rate ?? 0)).toFixed(2)
                return (
                  <Card key={entry.id}>
                    <CardContent className="py-3 px-4">
                      <div className="flex items-center gap-4">
                        <div className="min-w-[100px]">
                          <p className="text-xs font-medium">{entry.employee_name}</p>
                          <p className="text-[10px] text-muted-foreground">{entry.department}</p>
                        </div>
                        <div className="text-xs text-muted-foreground min-w-[80px]">
                          <p>{formatDate(entry.clock_in)}</p>
                        </div>
                        <div className="text-xs">
                          <span className="text-foreground font-medium">{formatTime(entry.clock_in)}</span>
                          <span className="text-muted-foreground"> → </span>
                          <span className="text-foreground font-medium">
                            {entry.clock_out ? formatTime(entry.clock_out) : '—'}
                          </span>
                        </div>
                        <div className="ml-auto flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-sm font-bold">{hours}h</p>
                            <p className="text-xs text-muted-foreground">${earnings}</p>
                          </div>
                          <Badge variant={entry.clock_out ? 'secondary' : 'default'} className="text-[10px] px-1.5 py-0">
                            {entry.clock_out ? 'Complete' : 'Active'}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
          </div>
        </TabsContent>

        {/* Employees */}
        <TabsContent value="employees" className="mt-4">
          <div className="space-y-3">
            {employees.map((emp) => (
              <Card key={emp.id}>
                <CardContent className="py-3 px-4">
                  <div className="flex items-center gap-4">
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                      {emp.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{emp.name}</p>
                      <p className="text-xs text-muted-foreground">{emp.role} · {emp.department}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">${emp.hourly_rate}/hr</p>
                      <p className="text-xs text-muted-foreground">Hourly Rate</p>
                    </div>
                    <Badge variant={emp.status === 'active' ? 'default' : 'secondary'} className="capitalize">
                      {emp.status}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
