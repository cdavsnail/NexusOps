
import { useEffect, useState } from 'react'
import { UserCheck, Star, Shield, RefreshCw, Plus, Wand2, CheckCircle, Circle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Input } from '../lib/shadcn/input'
import { Label } from '../lib/shadcn/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../lib/shadcn/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../lib/shadcn/dialog'
import { Slider } from '../lib/shadcn/slider'
import { Switch } from '../lib/shadcn/switch'
import { Separator } from '../lib/shadcn/separator'
import { Progress } from '../lib/shadcn/progress'
import { ScrollArea } from '../lib/shadcn/scroll-area'
import { useGetPeopleData } from '../hooks/backend/people'
import { useGeneratePerformanceReview } from '../hooks/backend/people'
import { useSaveUser } from '../hooks/backend/people'
import { cn } from '../lib/shadcn/utils'

type Employee = { id: number; name: string; role: string; department: string; hourly_rate: number; status: string; start_date: string; clocked_in: string }
type SystemUser = { id: number; name: string; email: string; role: string; department: string; permissions: Record<string, boolean>; status: string; last_login: string }
type OnboardingWorkflow = { id: number; name: string; type: string; target_name: string; steps: Array<{ id: number; title: string; done: boolean; owner: string }>; progress: number; status: string; due_date: string }
type PerformanceReview = { id: number; employee_name: string; department: string; period: string; rating: number; ai_summary: string; status: string }

const ROLE_COLORS: Record<string, string> = {
  owner: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
  manager: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  staff: 'bg-muted text-muted-foreground',
  viewer: 'bg-muted text-muted-foreground',
}

const MODULE_PERMISSIONS = ['crm', 'invoicing', 'proposals', 'tasks', 'time', 'hr', 'reports', 'agents', 'knowledge', 'finance', 'settings', 'communications', 'ads']

const BLANK_USER = { name: '', email: '', role: 'staff', department: 'Operations', permissions: {} as Record<string, boolean>, status: 'active' }

export default function People() {
  const { data, loading, trigger } = useGetPeopleData()
  const { trigger: generateReview, loading: generatingReview } = useGeneratePerformanceReview()
  const { trigger: saveUser, loading: savingUser } = useSaveUser()

  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
  const [userDialogOpen, setUserDialogOpen] = useState(false)
  const [reviewForm, setReviewForm] = useState({ employeeId: '', period: 'Q2 2025', rating: 3, notes: '' })
  const [generatedReview, setGeneratedReview] = useState<Record<string, unknown> | null>(null)
  const [editUser, setEditUser] = useState<Partial<SystemUser> & typeof BLANK_USER>(BLANK_USER)

  useEffect(() => { trigger({}) }, [])

  const d = data as { employees: Employee[]; users: SystemUser[]; reviews: PerformanceReview[]; onboarding: OnboardingWorkflow[]; payrollSummary: Record<string, unknown> } | undefined

  const handleGenerateReview = async () => {
    const result = await generateReview({
      employeeId: Number(reviewForm.employeeId),
      period: reviewForm.period,
      rating: reviewForm.rating,
      notes: reviewForm.notes,
    })
    setGeneratedReview(result as Record<string, unknown>)
    trigger({})
  }

  const handleSaveUser = async () => {
    await saveUser(editUser)
    setUserDialogOpen(false)
    trigger({})
  }

  const handleOpenUser = (user?: SystemUser) => {
    setEditUser(user ? { ...user } : { ...BLANK_USER })
    setUserDialogOpen(true)
  }

  return (
    <div className="p-6 space-y-5 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-primary" /> HR & People
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Employees, performance, onboarding, and role-based access</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => trigger({})}>
            <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => { setReviewDialogOpen(true); setGeneratedReview(null) }}>
            <Wand2 className="w-4 h-4 mr-2" /> Generate Review
          </Button>
          <Button size="sm" onClick={() => handleOpenUser()}>
            <Plus className="w-4 h-4 mr-2" /> Add User
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Employees', value: d?.employees?.length ?? 0 },
          { label: 'System Users', value: d?.users?.length ?? 0 },
          { label: 'Active Onboardings', value: d?.onboarding?.filter(o => o.status === 'in_progress').length ?? 0 },
          { label: 'Reviews This Quarter', value: d?.reviews?.length ?? 0 },
        ].map(({ label, value }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-3">
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="employees">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="employees">Employees</TabsTrigger>
          <TabsTrigger value="onboarding">Onboarding</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="access">Roles & Access</TabsTrigger>
        </TabsList>

        {/* Employees */}
        <TabsContent value="employees" className="mt-4 space-y-3">
          {loading ? [...Array(3)].map((_, i) => <Skeleton key={i} className="h-20" />) : (d?.employees ?? []).map((emp) => (
            <Card key={emp.id}>
              <CardContent className="py-3 px-4">
                <div className="flex items-center gap-4">
                  <div className={cn('w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold',
                    Number(emp.clocked_in) > 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
                    {emp.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm">{emp.name}</p>
                      {Number(emp.clocked_in) > 0 && (
                        <Badge variant="default" className="text-[10px] px-1.5 py-0">● Clocked In</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{emp.role} · {emp.department}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">${emp.hourly_rate}/hr</p>
                    <p className="text-[10px] text-muted-foreground">Since {emp.start_date?.slice(0, 7)}</p>
                  </div>
                  <Badge variant={emp.status === 'active' ? 'default' : 'secondary'} className="capitalize text-xs">{emp.status}</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Onboarding */}
        <TabsContent value="onboarding" className="mt-4 space-y-4">
          <Button size="sm" className="mb-2"><Plus className="w-4 h-4 mr-2" /> New Onboarding</Button>
          {(d?.onboarding ?? []).map((wf) => (
            <Card key={wf.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm">{wf.name}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {wf.type === 'employee' ? '👤' : '🏢'} {wf.target_name} · Due {wf.due_date?.slice(0, 10)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{wf.progress}%</p>
                    <Badge variant={wf.status === 'completed' ? 'default' : 'secondary'} className="text-[10px] capitalize">{wf.status}</Badge>
                  </div>
                </div>
                <Progress value={wf.progress} className="h-1.5 mt-2" />
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-1.5">
                  {wf.steps.map((step) => (
                    <div key={step.id} className="flex items-center gap-2.5">
                      {step.done
                        ? <CheckCircle className="w-3.5 h-3.5 text-primary shrink-0" />
                        : <Circle className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
                      <span className={cn('text-xs', step.done ? 'line-through text-muted-foreground' : 'text-foreground')}>
                        {step.title}
                      </span>
                      <span className="text-[10px] text-muted-foreground ml-auto">{step.owner}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Performance Reviews */}
        <TabsContent value="performance" className="mt-4 space-y-3">
          {(d?.reviews ?? []).map((review) => (
            <Card key={review.id}>
              <CardContent className="py-3 px-4">
                <div className="flex items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-sm">{review.employee_name}</p>
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">{review.department}</Badge>
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 capitalize">{review.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">Period: {review.period}</p>
                    {review.ai_summary && (
                      <p className="text-xs text-muted-foreground line-clamp-2">{review.ai_summary}</p>
                    )}
                  </div>
                  <div className="text-center shrink-0">
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map(s => (
                        <Star key={s} className={cn('w-4 h-4', s <= review.rating ? 'text-yellow-500 fill-yellow-500' : 'text-muted-foreground')} />
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{review.rating}/5</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {(d?.reviews ?? []).length === 0 && (
            <div className="text-center py-12">
              <Star className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No performance reviews yet</p>
              <Button size="sm" className="mt-4" onClick={() => { setReviewDialogOpen(true); setGeneratedReview(null) }}>
                <Wand2 className="w-4 h-4 mr-2" /> Generate First Review
              </Button>
            </div>
          )}
        </TabsContent>

        {/* Roles & Access */}
        <TabsContent value="access" className="mt-4 space-y-3">
          <div className="flex items-center gap-3 mb-4 p-3 rounded-lg bg-primary/5 border border-primary/20">
            <Shield className="w-4 h-4 text-primary shrink-0" />
            <p className="text-xs text-muted-foreground">Role-based access controls restrict module visibility and actions. Owner &gt; Manager &gt; Staff &gt; Viewer.</p>
          </div>
          {(d?.users ?? []).map((user) => (
            <Card key={user.id} className="hover:border-primary/40 transition-colors cursor-pointer" onClick={() => handleOpenUser(user)}>
              <CardContent className="py-3 px-4">
                <div className="flex items-center gap-4">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                    {user.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm">{user.name}</p>
                    <p className="text-xs text-muted-foreground">{user.email} · {user.department}</p>
                  </div>
                  <Badge variant="outline" className={cn('text-xs capitalize', ROLE_COLORS[user.role])}>{user.role}</Badge>
                  <div className="text-right">
                    <p className="text-[10px] text-muted-foreground">Last login</p>
                    <p className="text-[10px] font-medium">{user.last_login ? new Date(user.last_login).toLocaleDateString() : '—'}</p>
                  </div>
                  <Badge variant={user.status === 'active' ? 'default' : 'secondary'} className="text-xs">{user.status}</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      {/* Performance Review Generator */}
      <Dialog open={reviewDialogOpen} onOpenChange={v => { setReviewDialogOpen(v); if (!v) setGeneratedReview(null) }}>
        <DialogContent className="max-w-xl max-h-[90vh]">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Wand2 className="w-4 h-4 text-primary" />AI Performance Review</DialogTitle></DialogHeader>
          {!generatedReview ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Employee</Label>
                  <Select value={reviewForm.employeeId} onValueChange={v => setReviewForm(p => ({ ...p, employeeId: v }))}>
                    <SelectTrigger className="h-8 text-xs mt-1"><SelectValue placeholder="Select..." /></SelectTrigger>
                    <SelectContent>
                      {(d?.employees ?? []).map(e => <SelectItem key={e.id} value={String(e.id)}>{e.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Review Period</Label>
                  <Input className="h-8 text-xs mt-1" value={reviewForm.period} onChange={e => setReviewForm(p => ({ ...p, period: e.target.value }))} />
                </div>
              </div>
              <div>
                <Label className="text-xs">Overall Rating: {reviewForm.rating}/5</Label>
                <div className="mt-2 px-1">
                  <Slider min={1} max={5} step={1} value={[reviewForm.rating]}
                    onValueChange={([v]) => setReviewForm(p => ({ ...p, rating: v ?? 3 }))} />
                  <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                    <span>Needs Improvement</span><span>Exceeds Expectations</span>
                  </div>
                </div>
              </div>
              <div>
                <Label className="text-xs">Additional Notes</Label>
                <Input className="h-8 text-xs mt-1" placeholder="Key observations or highlights..." value={reviewForm.notes}
                  onChange={e => setReviewForm(p => ({ ...p, notes: e.target.value }))} />
              </div>
              <Button className="w-full" onClick={handleGenerateReview} disabled={!reviewForm.employeeId || generatingReview}>
                {generatingReview ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Generating...</> : <><Wand2 className="w-4 h-4 mr-2" /> Generate Review</>}
              </Button>
            </div>
          ) : (
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-3 pr-3">
                <Badge variant="outline" className="text-xs text-primary border-primary/30"><Wand2 className="w-3 h-3 mr-1" /> Saved as Draft</Badge>
                {(() => {
                  const content = (generatedReview['content'] ?? {}) as Record<string, unknown>
                  return (
                    <>
                      <div className="p-3 rounded-lg border"><p className="text-xs font-semibold mb-1">Summary</p><p className="text-xs text-muted-foreground">{String(content['summary'] ?? '')}</p></div>
                      <div className="p-3 rounded-lg border"><p className="text-xs font-semibold mb-1">Strengths</p><p className="text-xs text-muted-foreground">{String(content['strengths'] ?? '')}</p></div>
                      <div className="p-3 rounded-lg border"><p className="text-xs font-semibold mb-1">Areas for Improvement</p><p className="text-xs text-muted-foreground">{String(content['improvements'] ?? '')}</p></div>
                    </>
                  )
                })()}
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>

      {/* User Management Dialog */}
      <Dialog open={userDialogOpen} onOpenChange={setUserDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editUser.id ? 'Edit User' : 'Add User'}</DialogTitle></DialogHeader>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Name</Label><Input className="h-8 text-sm mt-1" value={editUser.name} onChange={e => setEditUser(p => ({ ...p, name: e.target.value }))} /></div>
              <div><Label className="text-xs">Email</Label><Input type="email" className="h-8 text-xs mt-1" value={editUser.email} onChange={e => setEditUser(p => ({ ...p, email: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Role</Label>
                <Select value={editUser.role} onValueChange={v => setEditUser(p => ({ ...p, role: v }))}>
                  <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="owner">Owner (Full Access)</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="staff">Staff</SelectItem>
                    <SelectItem value="viewer">Viewer (Read-only)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Department</Label><Input className="h-8 text-xs mt-1" value={editUser.department} onChange={e => setEditUser(p => ({ ...p, department: e.target.value }))} /></div>
            </div>
            <Separator />
            <div>
              <Label className="text-xs font-semibold">Module Permissions</Label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {MODULE_PERMISSIONS.map(mod => (
                  <div key={mod} className="flex items-center justify-between">
                    <span className="text-xs capitalize">{mod}</span>
                    <Switch
                      checked={Boolean(editUser.permissions?.[mod])}
                      onCheckedChange={v => setEditUser(p => ({ ...p, permissions: { ...(p.permissions ?? {}), [mod]: v } }))}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUserDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveUser} disabled={!editUser.name || !editUser.email || savingUser}>
              {savingUser ? 'Saving...' : 'Save User'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
