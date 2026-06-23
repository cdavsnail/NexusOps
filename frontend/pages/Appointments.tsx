
import { useEffect, useState } from 'react'
import { Calendar, Plus, MapPin, Users, Video, RefreshCw, Clock } from 'lucide-react'
import { Card, CardContent } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Input } from '../lib/shadcn/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../lib/shadcn/dialog'
import { Label } from '../lib/shadcn/label'
import { Textarea } from '../lib/shadcn/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Skeleton } from '../lib/shadcn/skeleton'
import { useGetAppointments } from '../hooks/backend/appointments'
import { useSaveAppointment } from '../hooks/backend/appointments'
import { cn } from '../lib/shadcn/utils'

type Appointment = {
  id: number; title: string; description: string; start_time: string; end_time: string
  attendees: string[]; location: string; meeting_type: string; status: string; notes: string
}

const MEETING_TYPE_ICON: Record<string, React.ElementType> = {
  internal: Users,
  client: Video,
  external: MapPin,
}

const MEETING_TYPE_COLOR: Record<string, string> = {
  internal: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  client: 'bg-primary/10 text-primary border-primary/20',
  external: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
}

const BLANK = {
  title: '', description: '', start_time: '', end_time: '',
  attendees: [] as string[], location: '', meeting_type: 'internal', status: 'scheduled', notes: '',
}

export default function Appointments() {
  const { data, loading, trigger } = useGetAppointments()
  const { trigger: saveApt, loading: saving } = useSaveAppointment()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editApt, setEditApt] = useState<Partial<Appointment> & typeof BLANK>(BLANK)
  const [attendeeInput, setAttendeeInput] = useState('')

  useEffect(() => { trigger({}) }, [])

  const appointments = (data as Appointment[] | undefined) ?? []

  const grouped = appointments.reduce<Record<string, Appointment[]>>((acc, apt) => {
    const day = new Date(apt.start_time).toDateString()
    if (!acc[day]) acc[day] = []
    acc[day]!.push(apt)
    return acc
  }, {})

  const handleOpen = (apt?: Appointment) => {
    setEditApt(apt ? { ...apt } : { ...BLANK })
    setAttendeeInput('')
    setDialogOpen(true)
  }

  const handleSave = async () => {
    await saveApt(editApt)
    setDialogOpen(false)
    trigger({})
  }

  const addAttendee = () => {
    if (attendeeInput.trim()) {
      setEditApt(p => ({ ...p, attendees: [...(p.attendees ?? []), attendeeInput.trim()] }))
      setAttendeeInput('')
    }
  }

  const removeAttendee = (email: string) => {
    setEditApt(p => ({ ...p, attendees: (p.attendees ?? []).filter(a => a !== email) }))
  }

  const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const formatDuration = (start: string, end: string) => {
    const mins = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000)
    return mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60 > 0 ? `${mins % 60}m` : ''}` : `${mins}m`
  }

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Calendar className="w-6 h-6 text-primary" /> Appointments
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">{appointments.length} upcoming events scheduled</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => trigger({})}>
            <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Refresh
          </Button>
          <Button size="sm" onClick={() => handleOpen()}>
            <Plus className="w-4 h-4 mr-2" /> Schedule Meeting
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Upcoming', value: appointments.length },
          { label: 'Client Meetings', value: appointments.filter(a => a.meeting_type === 'client').length },
          { label: 'Internal', value: appointments.filter(a => a.meeting_type === 'internal').length },
          { label: 'This Week', value: appointments.filter(a => {
              const d = new Date(a.start_time)
              const now = new Date()
              const weekEnd = new Date(now); weekEnd.setDate(now.getDate() + 7)
              return d >= now && d <= weekEnd
            }).length },
        ].map(({ label, value }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-3">
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([day, apts]) => (
            <div key={day}>
              <div className="flex items-center gap-3 mb-3">
                <div className="text-center min-w-[48px]">
                  <p className="text-2xl font-bold text-primary leading-tight">
                    {new Date(day).getDate()}
                  </p>
                  <p className="text-[10px] text-muted-foreground uppercase font-medium">
                    {new Date(day).toLocaleString('en-US', { weekday: 'short', month: 'short' })}
                  </p>
                </div>
                <div className="h-px flex-1 bg-border" />
              </div>

              <div className="space-y-3 ml-4">
                {apts.map((apt) => {
                  const TypeIcon = MEETING_TYPE_ICON[apt.meeting_type] ?? Calendar
                  const typeColor = MEETING_TYPE_COLOR[apt.meeting_type] ?? ''
                  return (
                    <Card
                      key={apt.id}
                      className="hover:border-primary/40 cursor-pointer transition-colors"
                      onClick={() => handleOpen(apt)}
                    >
                      <CardContent className="py-3 px-4">
                        <div className="flex items-start gap-4">
                          <div className={cn('p-2 rounded-lg border shrink-0', typeColor)}>
                            <TypeIcon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-semibold text-sm truncate">{apt.title}</p>
                              <Badge variant={apt.status === 'scheduled' ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0 capitalize shrink-0">
                                {apt.status}
                              </Badge>
                            </div>
                            {apt.description && (
                              <p className="text-xs text-muted-foreground mb-2 line-clamp-1">{apt.description}</p>
                            )}
                            <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatTime(apt.start_time)} – {formatTime(apt.end_time)}
                                <span className="text-[10px]">({formatDuration(apt.start_time, apt.end_time)})</span>
                              </span>
                              {apt.location && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3" /> {apt.location}
                                </span>
                              )}
                              {apt.attendees?.length > 0 && (
                                <span className="flex items-center gap-1">
                                  <Users className="w-3 h-3" /> {apt.attendees.length} attendees
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          ))}

          {appointments.length === 0 && (
            <div className="text-center py-16">
              <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No appointments scheduled</p>
              <Button className="mt-4" size="sm" onClick={() => handleOpen()}>
                <Plus className="w-4 h-4 mr-2" /> Schedule First Meeting
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editApt.id ? 'Edit Appointment' : 'Schedule Meeting'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            <div>
              <Label className="text-xs">Title *</Label>
              <Input className="h-9 text-sm mt-1" value={editApt.title}
                onChange={e => setEditApt(p => ({ ...p, title: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Start Time</Label>
                <Input type="datetime-local" className="h-8 text-xs mt-1"
                  value={editApt.start_time?.slice(0, 16) ?? ''}
                  onChange={e => setEditApt(p => ({ ...p, start_time: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">End Time</Label>
                <Input type="datetime-local" className="h-8 text-xs mt-1"
                  value={editApt.end_time?.slice(0, 16) ?? ''}
                  onChange={e => setEditApt(p => ({ ...p, end_time: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Meeting Type</Label>
                <Select value={editApt.meeting_type} onValueChange={v => setEditApt(p => ({ ...p, meeting_type: v }))}>
                  <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="internal">Internal</SelectItem>
                    <SelectItem value="client">Client</SelectItem>
                    <SelectItem value="external">External</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={editApt.status} onValueChange={v => setEditApt(p => ({ ...p, status: v }))}>
                  <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-xs">Location</Label>
              <Input className="h-8 text-xs mt-1" placeholder="Zoom, Google Meet, Office..."
                value={editApt.location}
                onChange={e => setEditApt(p => ({ ...p, location: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Attendees</Label>
              <div className="flex gap-2 mt-1">
                <Input className="h-8 text-xs flex-1" placeholder="email@company.com"
                  value={attendeeInput}
                  onChange={e => setAttendeeInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addAttendee()} />
                <Button variant="outline" size="sm" className="h-8 text-xs" onClick={addAttendee}>Add</Button>
              </div>
              {(editApt.attendees ?? []).length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {(editApt.attendees ?? []).map(a => (
                    <Badge key={a} variant="secondary" className="text-[10px] cursor-pointer" onClick={() => removeAttendee(a)}>
                      {a} ×
                    </Badge>
                  ))}
                </div>
              )}
            </div>
            <div>
              <Label className="text-xs">Description</Label>
              <Textarea className="text-sm mt-1 min-h-16" value={editApt.description}
                onChange={e => setEditApt(p => ({ ...p, description: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!editApt.title || saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
