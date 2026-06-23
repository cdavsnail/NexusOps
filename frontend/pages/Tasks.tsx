
import { useEffect, useState } from 'react'
import { CheckSquare, Plus, Filter, Calendar, User, RefreshCw, AlertCircle } from 'lucide-react'
import { Card, CardContent } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Input } from '../lib/shadcn/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../lib/shadcn/dialog'
import { Label } from '../lib/shadcn/label'
import { Textarea } from '../lib/shadcn/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Skeleton } from '../lib/shadcn/skeleton'
import { useGetTasks } from '../hooks/backend/tasks'
import { useSaveTask } from '../hooks/backend/tasks'
import { cn } from '../lib/shadcn/utils'

type Task = {
  id: number; title: string; description: string; status: string; priority: string
  assignee: string; department: string; due_date: string; tags: string[]
}

const PRIORITY_STYLES: Record<string, string> = {
  urgent: 'bg-destructive/10 text-destructive border-destructive/30',
  high: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30',
  medium: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/30',
  low: 'bg-muted text-muted-foreground',
}

const STATUS_COLUMNS = [
  { id: 'todo', label: 'To Do', color: 'border-t-muted-foreground' },
  { id: 'in_progress', label: 'In Progress', color: 'border-t-blue-500' },
  { id: 'done', label: 'Done', color: 'border-t-primary' },
]

const BLANK_TASK = {
  title: '', description: '', status: 'todo', priority: 'medium',
  assignee: '', department: '', due_date: '', tags: [] as string[],
}

export default function Tasks() {
  const { data, loading, trigger } = useGetTasks()
  const { trigger: saveTask, loading: saving } = useSaveTask()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editTask, setEditTask] = useState<Partial<Task> & typeof BLANK_TASK>(BLANK_TASK)
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterPriority, setFilterPriority] = useState('all')
  const [view, setView] = useState<'kanban' | 'list'>('kanban')

  useEffect(() => { trigger({ status: filterStatus, priority: filterPriority }) }, [filterStatus, filterPriority])

  const tasks = (data as Task[] | undefined) ?? []

  const handleOpen = (task?: Task) => {
    setEditTask(task ? { ...task } : { ...BLANK_TASK })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    await saveTask(editTask)
    setDialogOpen(false)
    trigger({ status: filterStatus, priority: filterPriority })
  }

  const handleStatusChange = async (task: Task, newStatus: string) => {
    await saveTask({ ...task, status: newStatus })
    trigger({ status: filterStatus, priority: filterPriority })
  }

  const formatDue = (d: string) => {
    if (!d) return null
    const date = new Date(d)
    const isOverdue = date < new Date()
    return { label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), isOverdue }
  }

  const TaskCard = ({ task }: { task: Task }) => {
    const due = formatDue(task.due_date)
    return (
      <div
        className="p-3 rounded-lg border bg-card hover:border-primary/40 cursor-pointer transition-colors"
        onClick={() => handleOpen(task)}
      >
        <div className="flex items-start gap-2 mb-2">
          <p className="text-sm font-medium flex-1 leading-snug">{task.title}</p>
          <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 shrink-0 capitalize', PRIORITY_STYLES[task.priority])}>
            {task.priority}
          </Badge>
        </div>
        {task.description && (
          <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{task.description}</p>
        )}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {task.assignee && (
            <div className="flex items-center gap-1">
              <User className="w-3 h-3" />
              <span className="truncate max-w-[80px]">{task.assignee.split(' ')[0]}</span>
            </div>
          )}
          {due && (
            <div className={cn('flex items-center gap-1 ml-auto', due.isOverdue ? 'text-destructive' : '')}>
              {due.isOverdue ? <AlertCircle className="w-3 h-3" /> : <Calendar className="w-3 h-3" />}
              <span>{due.label}</span>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-primary" /> Task Management
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">{tasks.length} tasks · {tasks.filter(t => t.status !== 'done').length} open</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => trigger({ status: filterStatus, priority: filterPriority })}>
            <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Refresh
          </Button>
          <Button size="sm" onClick={() => handleOpen()}>
            <Plus className="w-4 h-4 mr-2" /> New Task
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="todo">To Do</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="done">Done</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="urgent">Urgent</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto flex gap-1">
          {(['kanban', 'list'] as const).map(v => (
            <Button key={v} variant={view === v ? 'default' : 'outline'} size="sm" className="text-xs h-8 capitalize"
              onClick={() => setView(v)}>{v}</Button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-64" />)}
        </div>
      ) : view === 'kanban' ? (
        /* Kanban View */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {STATUS_COLUMNS.map(col => {
            const colTasks = tasks.filter(t => t.status === col.id)
            return (
              <div key={col.id} className="space-y-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold">{col.label}</h3>
                  <Badge variant="secondary" className="text-xs px-1.5 py-0">{colTasks.length}</Badge>
                </div>
                <div className="space-y-2 min-h-[100px]">
                  {colTasks.map(task => <TaskCard key={task.id} task={task} />)}
                  {colTasks.length === 0 && (
                    <div className="text-center py-8 text-xs text-muted-foreground border border-dashed rounded-lg">
                      No tasks here
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* List View */
        <div className="space-y-2">
          {tasks.map(task => {
            const due = formatDue(task.due_date)
            return (
              <Card key={task.id} className="hover:border-primary/40 cursor-pointer transition-colors" onClick={() => handleOpen(task)}>
                <CardContent className="py-3 px-4">
                  <div className="flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{task.title}</p>
                        <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 capitalize shrink-0', PRIORITY_STYLES[task.priority])}>
                          {task.priority}
                        </Badge>
                      </div>
                      {task.description && <p className="text-xs text-muted-foreground mt-0.5 truncate">{task.description}</p>}
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs text-muted-foreground">
                      {task.assignee && <span className="flex items-center gap-1"><User className="w-3 h-3" />{task.assignee.split(' ')[0]}</span>}
                      {due && <span className={cn('flex items-center gap-1', due.isOverdue && 'text-destructive')}>
                        <Calendar className="w-3 h-3" />{due.label}
                      </span>}
                      <Select value={task.status} onValueChange={v => handleStatusChange(task, v)}>
                        <SelectTrigger className="h-7 w-28 text-xs" onClick={e => e.stopPropagation()}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="todo">To Do</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="done">Done</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editTask.id ? 'Edit Task' : 'New Task'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Title *</Label>
              <Input className="h-9 text-sm mt-1" value={editTask.title}
                onChange={e => setEditTask(p => ({ ...p, title: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Description</Label>
              <Textarea className="text-sm mt-1 min-h-16" value={editTask.description}
                onChange={e => setEditTask(p => ({ ...p, description: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={editTask.status} onValueChange={v => setEditTask(p => ({ ...p, status: v }))}>
                  <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Priority</Label>
                <Select value={editTask.priority} onValueChange={v => setEditTask(p => ({ ...p, priority: v }))}>
                  <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="urgent">Urgent</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Assignee</Label>
                <Input className="h-8 text-xs mt-1" value={editTask.assignee}
                  onChange={e => setEditTask(p => ({ ...p, assignee: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Department</Label>
                <Input className="h-8 text-xs mt-1" value={editTask.department}
                  onChange={e => setEditTask(p => ({ ...p, department: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Due Date</Label>
              <Input type="datetime-local" className="h-8 text-xs mt-1" value={editTask.due_date?.slice(0, 16) ?? ''}
                onChange={e => setEditTask(p => ({ ...p, due_date: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!editTask.title || saving}>
              {saving ? 'Saving...' : 'Save Task'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
