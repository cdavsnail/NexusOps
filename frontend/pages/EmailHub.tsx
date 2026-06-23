
import { useEffect, useState } from 'react'
import { Mail, Send, RefreshCw, Inbox, Wand2, Reply } from 'lucide-react'
import { Card, CardContent } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Input } from '../lib/shadcn/input'
import { Label } from '../lib/shadcn/label'
import { Textarea } from '../lib/shadcn/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../lib/shadcn/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../lib/shadcn/dialog'
import { ScrollArea } from '../lib/shadcn/scroll-area'
import { useGetEmailData } from '../hooks/backend/email'
import { useComposeEmail } from '../hooks/backend/email'
import { cn } from '../lib/shadcn/utils'

type EmailThread = {
  id: number; subject: string; from_address: string; to_address: string; body: string
  direction: string; status: string; category: string; ai_summary: string; ai_action: string
  first_name: string; last_name: string; company: string; created_at: string; account_name: string
}

const STATUS_COLORS: Record<string, string> = {
  unread: 'font-bold',
  read: '',
  replied: 'text-muted-foreground',
  archived: 'text-muted-foreground',
}

export default function EmailHub() {
  const { data, loading, trigger } = useGetEmailData()
  const { trigger: composeEmail, loading: composing } = useComposeEmail()

  const [composeOpen, setComposeOpen] = useState(false)
  const [selectedThread, setSelectedThread] = useState<EmailThread | null>(null)
  const [composeForm, setComposeForm] = useState({ to: '', context: '', tone: 'professional', subject: '' })
  const [generatedEmail, setGeneratedEmail] = useState<Record<string, unknown> | null>(null)

  useEffect(() => { trigger({}) }, [])

  const d = data as { accounts: Array<Record<string, unknown>>; threads: EmailThread[]; stats: Record<string, unknown> } | undefined

  const handleCompose = async () => {
    const result = await composeEmail(composeForm)
    setGeneratedEmail(result as Record<string, unknown>)
  }

  return (
    <div className="p-6 space-y-5 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Mail className="w-6 h-6 text-primary" /> Email Hub
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Unified inbox, AI composition, and automated email management</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => trigger({})}>
            <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Sync
          </Button>
          <Button size="sm" onClick={() => { setComposeOpen(true); setGeneratedEmail(null) }}>
            <Wand2 className="w-4 h-4 mr-2" /> AI Compose
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Unread', value: String(d?.stats?.['unread'] ?? 0), icon: Inbox, color: 'text-primary' },
          { label: 'Total Messages', value: String(d?.stats?.['total'] ?? 0), icon: Mail, color: 'text-blue-500' },
          { label: 'Inbound', value: String(d?.stats?.['inbound'] ?? 0), icon: Inbox, color: 'text-purple-500' },
          { label: 'Outbound', value: String(d?.stats?.['outbound'] ?? 0), icon: Send, color: 'text-orange-500' },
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

      {/* Connected Accounts */}
      {(d?.accounts ?? []).length > 0 && (
        <div className="flex items-center gap-3 flex-wrap">
          <p className="text-xs font-medium text-muted-foreground">Connected:</p>
          {(d?.accounts ?? []).map((acc) => (
            <div key={String(acc['id'])} className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-primary/10 border border-primary/20">
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              <span className="text-xs font-medium text-primary">{String(acc['email_address'])}</span>
            </div>
          ))}
        </div>
      )}

      <Tabs defaultValue="inbox">
        <TabsList>
          <TabsTrigger value="inbox">Inbox</TabsTrigger>
          <TabsTrigger value="sent">Sent</TabsTrigger>
          <TabsTrigger value="all">All Messages</TabsTrigger>
        </TabsList>

        {(['inbox', 'sent', 'all'] as const).map(tab => {
          const filtered = tab === 'inbox'
            ? (d?.threads ?? []).filter(t => t.direction === 'inbound')
            : tab === 'sent'
              ? (d?.threads ?? []).filter(t => t.direction === 'outbound')
              : d?.threads ?? []
          return (
            <TabsContent key={tab} value={tab} className="mt-4">
              {loading ? (
                <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-16">
                  <Mail className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No emails yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Connect your email account in System Administration</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filtered.map((thread) => (
                    <Card
                      key={thread.id}
                      className={cn('hover:border-primary/40 cursor-pointer transition-colors', thread.status === 'unread' && 'border-primary/30 bg-primary/[0.02]')}
                      onClick={() => setSelectedThread(thread)}
                    >
                      <CardContent className="py-3 px-4">
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                            {(thread.first_name?.[0] ?? thread.from_address?.[0] ?? 'U').toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <p className={cn('text-sm truncate', STATUS_COLORS[thread.status])}>
                                {thread.first_name ? `${thread.first_name} ${thread.last_name ?? ''}` : (thread.direction === 'inbound' ? thread.from_address : thread.to_address)}
                              </p>
                              {thread.company && <p className="text-xs text-muted-foreground shrink-0">· {thread.company}</p>}
                            </div>
                            <p className={cn('text-sm truncate', STATUS_COLORS[thread.status])}>{thread.subject ?? '(No subject)'}</p>
                            {thread.ai_summary && (
                              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">AI: {thread.ai_summary}</p>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <p className="text-[10px] text-muted-foreground">
                              {new Date(thread.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </p>
                            <div className="flex gap-1">
                              {thread.status === 'unread' && <Badge variant="default" className="text-[10px] px-1.5 py-0">New</Badge>}
                              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 capitalize">{thread.direction}</Badge>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          )
        })}
      </Tabs>

      {/* Email Detail Dialog */}
      <Dialog open={!!selectedThread} onOpenChange={() => setSelectedThread(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-sm">{selectedThread?.subject ?? '(No subject)'}</DialogTitle>
          </DialogHeader>
          {selectedThread && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <p>From: <span className="text-foreground">{selectedThread.from_address}</span></p>
                <span>·</span>
                <p>To: <span className="text-foreground">{selectedThread.to_address}</span></p>
              </div>
              {selectedThread.ai_summary && (
                <div className="p-2.5 rounded-lg bg-primary/5 border border-primary/20">
                  <p className="text-[10px] font-semibold text-primary mb-0.5">AI SUMMARY</p>
                  <p className="text-xs text-muted-foreground">{selectedThread.ai_summary}</p>
                  {selectedThread.ai_action && (
                    <p className="text-[10px] text-primary mt-1 font-medium">Suggested: {selectedThread.ai_action}</p>
                  )}
                </div>
              )}
              <ScrollArea className="max-h-48">
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedThread.body ?? 'No content'}</p>
              </ScrollArea>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedThread(null)}>Close</Button>
            <Button onClick={() => { setSelectedThread(null); setComposeOpen(true); if (selectedThread) setComposeForm(p => ({ ...p, to: selectedThread.from_address, context: `Reply to: ${selectedThread.subject}` })) }}>
              <Reply className="w-4 h-4 mr-2" /> AI Reply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AI Compose Dialog */}
      <Dialog open={composeOpen} onOpenChange={v => { setComposeOpen(v); if (!v) setGeneratedEmail(null) }}>
        <DialogContent className="max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Wand2 className="w-4 h-4 text-primary" /> AI Email Composer</DialogTitle>
          </DialogHeader>
          {!generatedEmail ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">To</Label>
                  <Input className="h-8 text-xs mt-1" placeholder="recipient@company.com" value={composeForm.to}
                    onChange={e => setComposeForm(p => ({ ...p, to: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Tone</Label>
                  <Select value={composeForm.tone} onValueChange={v => setComposeForm(p => ({ ...p, tone: v }))}>
                    <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="professional">Professional</SelectItem>
                      <SelectItem value="friendly">Friendly</SelectItem>
                      <SelectItem value="follow_up">Follow-Up</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-xs">Subject (hint)</Label>
                <Input className="h-8 text-xs mt-1" placeholder="Optional subject hint..." value={composeForm.subject}
                  onChange={e => setComposeForm(p => ({ ...p, subject: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Purpose / Context *</Label>
                <Textarea className="text-sm mt-1 min-h-20" placeholder="What is this email about? What do you want the recipient to do?" value={composeForm.context}
                  onChange={e => setComposeForm(p => ({ ...p, context: e.target.value }))} />
              </div>
              <Button className="w-full" onClick={handleCompose} disabled={!composeForm.to || !composeForm.context || composing}>
                {composing ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Composing...</> : <><Wand2 className="w-4 h-4 mr-2" /> Generate Email</>}
              </Button>
            </div>
          ) : (
            <ScrollArea className="max-h-[65vh]">
              <div className="space-y-3 pr-3">
                <Badge variant="outline" className="text-xs text-primary border-primary/30"><Wand2 className="w-3 h-3 mr-1" /> AI Generated</Badge>
                <div className="p-3 rounded-lg border">
                  <p className="text-xs font-semibold mb-1">Subject</p>
                  <p className="text-sm">{String(generatedEmail['subject'] ?? '')}</p>
                </div>
                <div className="p-3 rounded-lg border">
                  <p className="text-xs font-semibold mb-2">Email Body</p>
                  <p className="text-sm whitespace-pre-wrap text-muted-foreground">{String(generatedEmail['body'] ?? '')}</p>
                </div>
                {Boolean(generatedEmail['suggested_follow_up']) && (
                  <div className="p-2.5 rounded-lg bg-primary/5 border border-primary/20">
                    <p className="text-[10px] text-primary font-semibold">SUGGESTED FOLLOW-UP</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{String(generatedEmail['suggested_follow_up'])}</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          )}
          {generatedEmail && (
            <DialogFooter>
              <Button variant="outline" onClick={() => setGeneratedEmail(null)}>Edit Prompt</Button>
              <Button onClick={() => { setComposeOpen(false); setGeneratedEmail(null) }}>
                <Send className="w-4 h-4 mr-2" /> Use This Email
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
