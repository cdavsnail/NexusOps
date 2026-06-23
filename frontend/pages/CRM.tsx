
import { useEffect, useState } from 'react'
import { Users, Plus, Search, DollarSign, TrendingUp, RefreshCw, Phone, Mail, Building2 } from 'lucide-react'
import { Card, CardContent } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Input } from '../lib/shadcn/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../lib/shadcn/dialog'
import { Label } from '../lib/shadcn/label'
import { Textarea } from '../lib/shadcn/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../lib/shadcn/tabs'
import { Separator } from '../lib/shadcn/separator'
import { useGetCrmData } from '../hooks/backend/crm'
import { useSaveContact } from '../hooks/backend/crm'
import { cn } from '../lib/shadcn/utils'

type Contact = {
  id: number; first_name: string; last_name: string; email: string; phone: string
  company: string; role: string; status: string; source: string; tags: string[]
  notes: string; last_contacted: string
}

type Deal = {
  id: number; title: string; contact_id: number; value: number; stage: string
  probability: number; close_date: string; assigned_to: string
  first_name: string; last_name: string; company: string
}

type PipelineStat = {
  stage: string; count: string; total_value: string; avg_probability: string
}

const STATUS_COLORS: Record<string, string> = {
  lead: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20',
  prospect: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  customer: 'bg-primary/10 text-primary border-primary/20',
  churned: 'bg-destructive/10 text-destructive border-destructive/20',
}

const PIPELINE_STAGES = ['prospect', 'discovery', 'proposal', 'negotiation', 'contract', 'closed_won']

const BLANK_CONTACT = {
  first_name: '', last_name: '', email: '', phone: '', company: '',
  role: '', status: 'lead', source: '', tags: [] as string[], notes: '',
}

export default function CRM() {
  const { data, loading, trigger } = useGetCrmData()
  const { trigger: saveContact, loading: saving } = useSaveContact()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editContact, setEditContact] = useState<Partial<Contact> & typeof BLANK_CONTACT>(BLANK_CONTACT)
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)

  useEffect(() => { trigger({ search, contactStatus: statusFilter }) }, [search, statusFilter])

  const crmData = data as {
    contacts: Contact[]; deals: Deal[]; pipelineStats: PipelineStat[]
  } | undefined

  const contacts = crmData?.contacts ?? []
  const deals = crmData?.deals ?? []
  const pipelineStats = crmData?.pipelineStats ?? []

  const totalPipeline = deals.reduce((s, d) => s + Number(d.value ?? 0), 0)
  const wonValue = deals.filter(d => d.stage === 'closed_won').reduce((s, d) => s + Number(d.value ?? 0), 0)

  const handleOpen = (contact?: Contact) => {
    setEditContact(contact ? { ...contact } : { ...BLANK_CONTACT })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    await saveContact(editContact)
    setDialogOpen(false)
    trigger({ search, contactStatus: statusFilter })
  }

  const stageDeals = (stage: string) => deals.filter(d => d.stage === stage)

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Users className="w-6 h-6 text-primary" /> CRM
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">{contacts.length} contacts · ${totalPipeline.toLocaleString()} pipeline</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => trigger({ search, contactStatus: statusFilter })}>
            <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Refresh
          </Button>
          <Button size="sm" onClick={() => handleOpen()}>
            <Plus className="w-4 h-4 mr-2" /> Add Contact
          </Button>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Contacts', value: contacts.length, icon: Users, color: 'text-blue-500' },
          { label: 'Pipeline Value', value: `$${(totalPipeline / 1000).toFixed(0)}K`, icon: DollarSign, color: 'text-primary' },
          { label: 'Closed Won', value: `$${wonValue.toLocaleString()}`, icon: TrendingUp, color: 'text-green-500' },
          { label: 'Active Deals', value: deals.filter(d => !['closed_won', 'closed_lost'].includes(d.stage)).length, icon: TrendingUp, color: 'text-purple-500' },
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

      <Tabs defaultValue="contacts">
        <TabsList>
          <TabsTrigger value="contacts">Contacts</TabsTrigger>
          <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
        </TabsList>

        {/* Contacts */}
        <TabsContent value="contacts" className="mt-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input className="h-8 text-xs pl-8" placeholder="Search contacts..."
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="lead">Leads</SelectItem>
                <SelectItem value="prospect">Prospects</SelectItem>
                <SelectItem value="customer">Customers</SelectItem>
                <SelectItem value="churned">Churned</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <div className="space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {contacts.map((contact) => (
                <Card
                  key={contact.id}
                  className="hover:border-primary/40 cursor-pointer transition-colors"
                  onClick={() => setSelectedContact(contact)}
                >
                  <CardContent className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary shrink-0">
                        {contact.first_name?.[0]}{contact.last_name?.[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-sm">{contact.first_name} {contact.last_name}</p>
                          <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 capitalize', STATUS_COLORS[contact.status])}>
                            {contact.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {contact.role && `${contact.role} · `}{contact.company}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          {contact.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{contact.email}</span>}
                          {contact.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{contact.phone}</span>}
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" className="shrink-0 h-7 text-xs"
                        onClick={e => { e.stopPropagation(); handleOpen(contact) }}>
                        Edit
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Pipeline */}
        <TabsContent value="pipeline" className="mt-4">
          <div className="overflow-x-auto">
            <div className="flex gap-4 min-w-max pb-4">
              {PIPELINE_STAGES.map(stage => {
                const stat = pipelineStats.find(s => s.stage === stage)
                const stageD = stageDeals(stage)
                return (
                  <div key={stage} className="w-64 space-y-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-semibold capitalize">{stage.replace('_', ' ')}</p>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{stageD.length}</Badge>
                      </div>
                      {stat && (
                        <p className="text-xs text-muted-foreground">
                          ${Number(stat.total_value).toLocaleString()} · {Math.round(Number(stat.avg_probability))}% avg
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      {stageD.map(deal => (
                        <Card key={deal.id} className="hover:border-primary/40 transition-colors">
                          <CardContent className="py-3 px-3">
                            <p className="text-xs font-semibold leading-snug mb-1">{deal.title}</p>
                            <p className="text-xs text-muted-foreground mb-2">
                              {deal.first_name} {deal.last_name} · {deal.company}
                            </p>
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-bold text-primary">${Number(deal.value).toLocaleString()}</span>
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0">{deal.probability}%</Badge>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                      {stageD.length === 0 && (
                        <div className="text-center py-6 text-xs text-muted-foreground border border-dashed rounded-lg">
                          No deals
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Contact Detail Dialog */}
      <Dialog open={!!selectedContact} onOpenChange={() => setSelectedContact(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Contact Details</DialogTitle>
          </DialogHeader>
          {selectedContact && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-lg font-bold text-primary">
                  {selectedContact.first_name?.[0]}{selectedContact.last_name?.[0]}
                </div>
                <div>
                  <p className="font-bold">{selectedContact.first_name} {selectedContact.last_name}</p>
                  <p className="text-sm text-muted-foreground">{selectedContact.role}</p>
                </div>
                <Badge variant="outline" className={cn('ml-auto capitalize', STATUS_COLORS[selectedContact.status])}>
                  {selectedContact.status}
                </Badge>
              </div>
              <Separator />
              <div className="space-y-2 text-sm">
                {selectedContact.company && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Building2 className="w-4 h-4" /> {selectedContact.company}
                  </div>
                )}
                {selectedContact.email && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="w-4 h-4" /> {selectedContact.email}
                  </div>
                )}
                {selectedContact.phone && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="w-4 h-4" /> {selectedContact.phone}
                  </div>
                )}
              </div>
              {selectedContact.notes && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs font-medium mb-1">Notes</p>
                    <p className="text-sm text-muted-foreground">{selectedContact.notes}</p>
                  </div>
                </>
              )}
              {deals.filter(d => d.contact_id === selectedContact.id).length > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs font-medium mb-2">Active Deals</p>
                    {deals.filter(d => d.contact_id === selectedContact.id).map(d => (
                      <div key={d.id} className="flex items-center justify-between text-sm">
                        <span className="truncate">{d.title}</span>
                        <span className="font-semibold text-primary ml-2">${Number(d.value).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedContact(null)}>Close</Button>
            {selectedContact && (
              <Button onClick={() => { handleOpen(selectedContact); setSelectedContact(null) }}>Edit</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Contact Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editContact.id ? 'Edit Contact' : 'Add Contact'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">First Name *</Label>
                <Input className="h-8 text-sm mt-1" value={editContact.first_name}
                  onChange={e => setEditContact(p => ({ ...p, first_name: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Last Name</Label>
                <Input className="h-8 text-sm mt-1" value={editContact.last_name}
                  onChange={e => setEditContact(p => ({ ...p, last_name: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Email</Label>
                <Input type="email" className="h-8 text-xs mt-1" value={editContact.email}
                  onChange={e => setEditContact(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Phone</Label>
                <Input className="h-8 text-xs mt-1" value={editContact.phone}
                  onChange={e => setEditContact(p => ({ ...p, phone: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Company</Label>
                <Input className="h-8 text-xs mt-1" value={editContact.company}
                  onChange={e => setEditContact(p => ({ ...p, company: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Role / Title</Label>
                <Input className="h-8 text-xs mt-1" value={editContact.role}
                  onChange={e => setEditContact(p => ({ ...p, role: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={editContact.status} onValueChange={v => setEditContact(p => ({ ...p, status: v }))}>
                  <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lead">Lead</SelectItem>
                    <SelectItem value="prospect">Prospect</SelectItem>
                    <SelectItem value="customer">Customer</SelectItem>
                    <SelectItem value="churned">Churned</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Source</Label>
                <Input className="h-8 text-xs mt-1" value={editContact.source}
                  onChange={e => setEditContact(p => ({ ...p, source: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Notes</Label>
              <Textarea className="text-sm mt-1 min-h-16" value={editContact.notes}
                onChange={e => setEditContact(p => ({ ...p, notes: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!editContact.first_name || saving}>
              {saving ? 'Saving...' : 'Save Contact'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
