
import { useEffect, useState, useRef } from 'react'
import { PhoneCall, Send, RefreshCw, Users, Calendar, BarChart2, MessageSquare } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Input } from '../lib/shadcn/input'
import { Label } from '../lib/shadcn/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../lib/shadcn/tabs'
import { ScrollArea } from '../lib/shadcn/scroll-area'
import { Separator } from '../lib/shadcn/separator'
import { useGetReceptionistData } from '../hooks/backend/receptionist'
import { useHandleVisitor } from '../hooks/backend/receptionist'
import { cn } from '../lib/shadcn/utils'

type ChatMessage = { role: 'user' | 'assistant'; content: string }

export default function AIReceptionist() {
  const { data, loading, trigger } = useGetReceptionistData()
  const { trigger: handleVisitor, loading: responding } = useHandleVisitor()

  const [sessionId] = useState(() => `live-${Date.now()}`)
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: "Hi there! I'm ALEX, your AI receptionist. How can I help you today?" }
  ])
  const [input, setInput] = useState('')
  const [visitorName, setVisitorName] = useState('')
  const [channel, setChannel] = useState('web')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => { trigger({}) }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    if (!input.trim() || responding) return
    const userMsg = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])

    const result = await handleVisitor({
      sessionId,
      message: userMsg,
      visitorName: visitorName || undefined,
      channel,
      history: messages.slice(-8),
    })

    const res = result as { response: string }
    if (res?.response) {
      setMessages(prev => [...prev, { role: 'assistant', content: res.response }])
    }
  }

  const d = data as {
    sessions: Array<Record<string, unknown>>
    stats: Record<string, unknown>
  } | undefined

  return (
    <div className="p-6 space-y-5 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <PhoneCall className="w-6 h-6 text-primary" /> AI Receptionist
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">ALEX — your always-on AI front desk for lead qualification and visitor routing</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => trigger({})}>
          <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Sessions', value: String(d?.stats?.['total_sessions'] ?? 0), icon: MessageSquare, color: 'text-blue-500' },
          { label: 'Appointments Booked', value: String(d?.stats?.['appointments_booked'] ?? 0), icon: Calendar, color: 'text-primary' },
          { label: 'Contacts Created', value: String(d?.stats?.['contacts_created'] ?? 0), icon: Users, color: 'text-purple-500' },
          { label: 'Avg Session', value: d?.stats?.['avg_duration'] ? `${Math.round(Number(d.stats['avg_duration']) / 60)}m` : '—', icon: BarChart2, color: 'text-orange-500' },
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
          <TabsTrigger value="live">Live Demo</TabsTrigger>
          <TabsTrigger value="sessions">Session Logs</TabsTrigger>
          <TabsTrigger value="config">Configuration</TabsTrigger>
        </TabsList>

        {/* Live Chat */}
        <TabsContent value="live" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Visitor Setup */}
            <Card className="lg:col-span-1">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Visitor Simulation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div>
                  <Label className="text-xs">Visitor Name (optional)</Label>
                  <Input className="h-8 text-xs mt-1" placeholder="e.g. John Smith"
                    value={visitorName} onChange={e => setVisitorName(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">Channel</Label>
                  <Select value={channel} onValueChange={setChannel}>
                    <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="web">Website Chat</SelectItem>
                      <SelectItem value="phone">Phone</SelectItem>
                      <SelectItem value="sms">SMS</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Separator />
                <div className="p-2.5 rounded-lg bg-primary/5 border border-primary/20">
                  <p className="text-[10px] font-semibold text-primary mb-1">ALEX Capabilities</p>
                  <ul className="space-y-0.5">
                    {['Lead qualification', 'Pricing inquiries', 'Appointment booking', 'Service explanation', 'Smart routing', 'Contact capture'].map(cap => (
                      <li key={cap} className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-primary" />{cap}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="p-2.5 rounded-lg bg-muted/50">
                  <p className="text-[10px] font-semibold mb-1">Try These:</p>
                  <ul className="space-y-1">
                    {[
                      '"What services do you offer?"',
                      '"How much does it cost?"',
                      '"I need help automating my business"',
                      '"Can I schedule a demo?"',
                    ].map(suggestion => (
                      <li key={suggestion}
                        className="text-[10px] text-primary cursor-pointer hover:underline"
                        onClick={() => setInput(suggestion.replace(/"/g, ''))}
                      >
                        {suggestion}
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Chat Interface */}
            <Card className="lg:col-span-2 flex flex-col">
              <CardHeader className="pb-2 shrink-0">
                <CardTitle className="text-sm flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-primary-foreground">A</div>
                  ALEX — AI Receptionist
                  <div className="flex items-center gap-1.5 ml-auto">
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    <span className="text-xs text-primary font-medium">Online</span>
                  </div>
                </CardTitle>
              </CardHeader>
              <Separator />
              <ScrollArea className="flex-1 h-[360px]">
                <div className="p-4 space-y-3">
                  {messages.map((msg, i) => (
                    <div key={i} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                      {msg.role === 'assistant' && (
                        <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-[10px] font-bold text-primary-foreground shrink-0 mr-2 mt-1">A</div>
                      )}
                      <div className={cn('max-w-[80%] rounded-xl px-3 py-2 text-sm',
                        msg.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground')}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {responding && (
                    <div className="flex justify-start">
                      <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-[10px] font-bold text-primary-foreground shrink-0 mr-2 mt-1">A</div>
                      <div className="bg-muted rounded-xl px-3 py-2">
                        <div className="flex items-center gap-1">
                          {[0, 150, 300].map(delay => (
                            <span key={delay} className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={bottomRef} />
                </div>
              </ScrollArea>
              <Separator />
              <div className="p-3 flex gap-2 shrink-0">
                <Input
                  placeholder="Type a message..."
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSend()}
                  className="flex-1 h-9 text-sm"
                />
                <Button size="sm" className="h-9 px-3" onClick={handleSend} disabled={!input.trim() || responding}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* Session Logs */}
        <TabsContent value="sessions" className="mt-4">
          {loading ? (
            <div className="space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
          ) : (d?.sessions ?? []).length === 0 ? (
            <div className="text-center py-16">
              <PhoneCall className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No sessions recorded yet</p>
              <p className="text-xs text-muted-foreground mt-1">Try the Live Demo to start a conversation</p>
            </div>
          ) : (
            <div className="space-y-2">
              {(d?.sessions ?? []).map((session) => (
                <Card key={String(session['id'])}>
                  <CardContent className="py-3 px-4">
                    <div className="flex items-center gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="text-sm font-medium">{String(session['visitor_name'] ?? 'Anonymous Visitor')}</p>
                          <Badge variant="secondary" className="text-[10px] capitalize">{String(session['channel'])}</Badge>
                          {Boolean(session['appointment_booked']) && <Badge variant="default" className="text-[10px]">Booked</Badge>}
                          {Boolean(session['contact_created']) && <Badge variant="outline" className="text-[10px]">Contact Created</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Purpose: {String(session['purpose'] ?? 'General inquiry')}
                          {session['visitor_email'] ? ` · ${String(session['visitor_email'])}` : ''}
                        </p>
                        <p className="text-[10px] text-muted-foreground">{String(session['routed_to'] ? `Routed to: ${session['routed_to']}` : '')}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[10px] text-muted-foreground">
                          {new Date(String(session['created_at'])).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {Array.isArray(session['messages']) ? `${(session['messages'] as unknown[]).length} messages` : ''}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Configuration */}
        <TabsContent value="config" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { title: 'Greeting Behavior', desc: 'Customize ALEX\'s opening greeting and initial qualifying questions.' },
              { title: 'Lead Qualification Rules', desc: 'Define what budget, timeline, and authority questions ALEX should ask.' },
              { title: 'Routing Logic', desc: 'Configure which team members ALEX should route different inquiry types to.' },
              { title: 'Booking Integration', desc: 'Connect ALEX to your calendar for automatic appointment scheduling.' },
              { title: 'Knowledge Access', desc: 'Control which parts of the knowledge base ALEX can reference in responses.' },
              { title: 'Escalation Thresholds', desc: 'Set conditions that trigger immediate human handoff.' },
            ].map(({ title, desc }) => (
              <Card key={title} className="hover:border-primary/40 transition-colors cursor-pointer">
                <CardContent className="py-3 px-4">
                  <p className="text-sm font-semibold mb-1">{title}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                  <Button variant="outline" size="sm" className="mt-2 h-7 text-xs">Configure</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
