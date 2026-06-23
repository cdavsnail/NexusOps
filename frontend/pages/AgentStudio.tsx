
import { useEffect, useState } from 'react'
import { Bot, Plus, Settings, MessageSquare, RefreshCw, Send } from 'lucide-react'
import { Card, CardContent } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Input } from '../lib/shadcn/input'
import { Label } from '../lib/shadcn/label'
import { Textarea } from '../lib/shadcn/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../lib/shadcn/dialog'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '../lib/shadcn/sheet'
import { ScrollArea } from '../lib/shadcn/scroll-area'
import { Slider } from '../lib/shadcn/slider'
import { Separator } from '../lib/shadcn/separator'
import { Switch } from '../lib/shadcn/switch'
import { useGetAgents } from '../hooks/backend/agents'
import { useSaveAgent } from '../hooks/backend/agents'
import { useChatWithAgent } from '../hooks/backend/agents'
import { cn } from '../lib/shadcn/utils'

type Agent = {
  id: number; name: string; role: string; department: string; personality: string
  system_prompt: string; capabilities: string[]; model: string; temperature: number
  status: string; is_prebuilt: boolean; knowledge_access: string[]
  operating_rules: Array<{ rule: string; priority: string }>
  total_inquiries: number; avg_response_ms: number; inquiries_24h: number
}

type ChatMessage = { role: 'user' | 'assistant'; content: string; name?: string }

const AGENT_COLORS: Record<string, string> = {
  Operations: 'from-purple-500/20 to-purple-600/10 border-purple-500/30',
  Sales: 'from-blue-500/20 to-blue-600/10 border-blue-500/30',
  Support: 'from-green-500/20 to-green-600/10 border-green-500/30',
  Finance: 'from-yellow-500/20 to-yellow-600/10 border-yellow-500/30',
  Marketing: 'from-pink-500/20 to-pink-600/10 border-pink-500/30',
}

const DEPT_TEXT: Record<string, string> = {
  Operations: 'text-purple-600 dark:text-purple-400',
  Sales: 'text-blue-600 dark:text-blue-400',
  Support: 'text-green-600 dark:text-green-400',
  Finance: 'text-yellow-600 dark:text-yellow-400',
  Marketing: 'text-pink-600 dark:text-pink-400',
}

const BLANK_AGENT = {
  name: '', role: '', department: 'Operations', personality: '', system_prompt: '',
  capabilities: [] as string[], model: 'claude-sonnet-4-6', temperature: 0.7,
  status: 'active', knowledge_access: [] as string[],
  operating_rules: [] as Array<{ rule: string; priority: string }>,
  workflow_patterns: [] as Array<{ pattern: string; trigger: string; action: string }>,
}

export default function AgentStudio() {
  const { data, loading, trigger } = useGetAgents()
  const { trigger: saveAgent, loading: saving } = useSaveAgent()
  const { trigger: chatWithAgent, loading: chatLoading } = useChatWithAgent()

  const [editOpen, setEditOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [editAgent, setEditAgent] = useState<Partial<Agent> & typeof BLANK_AGENT>(BLANK_AGENT)
  const [chatAgent, setChatAgent] = useState<Agent | null>(null)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [sessionId] = useState(() => `session-${Date.now()}`)
  const [capInput, setCapInput] = useState('')

  useEffect(() => { trigger({}) }, [])

  const agents = (data as Agent[] | undefined) ?? []

  const handleOpenEdit = (agent?: Agent) => {
    setEditAgent(agent ? { ...BLANK_AGENT, ...agent } : { ...BLANK_AGENT })
    setEditOpen(true)
  }

  const handleSave = async () => {
    await saveAgent(editAgent)
    setEditOpen(false)
    trigger({})
  }

  const handleOpenChat = (agent: Agent) => {
    setChatAgent(agent)
    setChatMessages([])
    setChatOpen(true)
  }

  const handleChat = async () => {
    if (!chatInput.trim() || !chatAgent) return
    const userMsg: ChatMessage = { role: 'user', content: chatInput }
    setChatMessages(prev => [...prev, userMsg])
    setChatInput('')

    const result = await chatWithAgent({
      agentId: chatAgent.id,
      message: chatInput,
      sessionId,
    })

    const res = result as { agentName: string; response: string }
    if (res?.response) {
      setChatMessages(prev => [...prev, { role: 'assistant', content: res.response, name: res.agentName }])
    }
  }

  const addCapability = () => {
    if (capInput.trim()) {
      setEditAgent(p => ({ ...p, capabilities: [...(p.capabilities ?? []), capInput.trim()] }))
      setCapInput('')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Bot className="w-6 h-6 text-primary" /> Agent Studio
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Create, configure, and manage your AI workforce
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => trigger({})}>
            <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Refresh
          </Button>
          <Button size="sm" onClick={() => handleOpenEdit()}>
            <Plus className="w-4 h-4 mr-2" /> New Agent
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Agents', value: agents.length },
          { label: 'Active', value: agents.filter(a => a.status === 'active').length },
          { label: 'Pre-built', value: agents.filter(a => a.is_prebuilt).length },
          { label: 'Custom', value: agents.filter(a => !a.is_prebuilt).length },
        ].map(({ label, value }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-3">
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-48" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents.map((agent) => (
            <Card
              key={agent.id}
              className={cn('bg-gradient-to-br overflow-hidden hover:shadow-md transition-shadow', AGENT_COLORS[agent.department] ?? 'from-muted to-muted/50 border-border')}
            >
              <CardContent className="pt-5 pb-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-background/80 flex items-center justify-center text-base font-bold shadow-sm">
                      <span className={DEPT_TEXT[agent.department] ?? 'text-foreground'}>
                        {agent.name.slice(0, 2)}
                      </span>
                    </div>
                    <div>
                      <p className="font-bold text-sm">{agent.name}</p>
                      <p className="text-xs text-muted-foreground">{agent.role}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-1">
                      <span className={cn('w-1.5 h-1.5 rounded-full', agent.status === 'active' ? 'bg-primary' : 'bg-muted-foreground')} />
                      <span className="text-[10px] font-medium capitalize">{agent.status}</span>
                    </div>
                    {agent.is_prebuilt && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Pre-built</Badge>
                    )}
                  </div>
                </div>

                <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{agent.personality}</p>

                <div className="flex flex-wrap gap-1 mb-3">
                  {(agent.capabilities ?? []).slice(0, 3).map((cap: string) => (
                    <Badge key={cap} variant="outline" className="text-[10px] px-1.5 py-0 bg-background/50">
                      {cap.replace('_', ' ')}
                    </Badge>
                  ))}
                  {(agent.capabilities ?? []).length > 3 && (
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-background/50">
                      +{agent.capabilities.length - 3}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[10px] text-muted-foreground mb-3">
                  <span>{String(agent.inquiries_24h ?? 0)} inquiries (24h)</span>
                  <span>·</span>
                  <span>{agent.avg_response_ms ? `${Math.round(Number(agent.avg_response_ms))}ms avg` : '—'}</span>
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm" variant="outline" className="flex-1 h-7 text-xs bg-background/50"
                    onClick={() => handleOpenChat(agent)}
                  >
                    <MessageSquare className="w-3 h-3 mr-1" /> Chat
                  </Button>
                  <Button
                    size="sm" variant="outline" className="flex-1 h-7 text-xs bg-background/50"
                    onClick={() => handleOpenEdit(agent)}
                  >
                    <Settings className="w-3 h-3 mr-1" /> Configure
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Agent Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{editAgent.id ? `Configure ${editAgent.name}` : 'Create New Agent'}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh]">
            <div className="space-y-4 pr-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Agent Name</Label>
                  <Input className="h-8 text-sm mt-1" placeholder="e.g. ARIA, MAX" value={editAgent.name}
                    onChange={e => setEditAgent(p => ({ ...p, name: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Role / Title</Label>
                  <Input className="h-8 text-sm mt-1" placeholder="e.g. Executive Assistant" value={editAgent.role}
                    onChange={e => setEditAgent(p => ({ ...p, role: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Department</Label>
                  <Select value={editAgent.department} onValueChange={v => setEditAgent(p => ({ ...p, department: v }))}>
                    <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['Operations', 'Sales', 'Support', 'Finance', 'Marketing', 'Engineering', 'HR'].map(d => (
                        <SelectItem key={d} value={d}>{d}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">AI Model</Label>
                  <Select value={editAgent.model} onValueChange={v => setEditAgent(p => ({ ...p, model: v }))}>
                    <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="claude-sonnet-4-6">Claude Sonnet (Balanced)</SelectItem>
                      <SelectItem value="claude-haiku-4-5-20251001">Claude Haiku (Fast)</SelectItem>
                      <SelectItem value="claude-opus-4-6">Claude Opus (Advanced)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-xs">Personality / Tone</Label>
                <Input className="h-8 text-sm mt-1" placeholder="e.g. Professional, concise, proactive"
                  value={editAgent.personality}
                  onChange={e => setEditAgent(p => ({ ...p, personality: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">System Prompt</Label>
                <Textarea className="text-sm mt-1 min-h-24"
                  placeholder="Define the agent's core instructions, scope, and behavior..."
                  value={editAgent.system_prompt}
                  onChange={e => setEditAgent(p => ({ ...p, system_prompt: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Temperature: {editAgent.temperature}</Label>
                <div className="mt-2 px-1">
                  <Slider
                    min={0} max={1} step={0.05}
                    value={[Number(editAgent.temperature)]}
                    onValueChange={([v]) => setEditAgent(p => ({ ...p, temperature: v ?? 0.7 }))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                    <span>Precise (0)</span><span>Balanced (0.5)</span><span>Creative (1)</span>
                  </div>
                </div>
              </div>
              <div>
                <Label className="text-xs">Capabilities</Label>
                <div className="flex gap-2 mt-1">
                  <Input className="h-8 text-xs flex-1" placeholder="e.g. scheduling, email_drafting"
                    value={capInput} onChange={e => setCapInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addCapability()} />
                  <Button variant="outline" size="sm" className="h-8 text-xs" onClick={addCapability}>Add</Button>
                </div>
                {(editAgent.capabilities ?? []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {(editAgent.capabilities ?? []).map(cap => (
                      <Badge key={cap} variant="secondary" className="text-[10px] cursor-pointer"
                        onClick={() => setEditAgent(p => ({ ...p, capabilities: (p.capabilities ?? []).filter(c => c !== cap) }))}>
                        {cap} ×
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-xs">Agent Status</Label>
                  <p className="text-xs text-muted-foreground">Enable or disable this agent</p>
                </div>
                <Switch
                  checked={editAgent.status === 'active'}
                  onCheckedChange={v => setEditAgent(p => ({ ...p, status: v ? 'active' : 'inactive' }))}
                />
              </div>
            </div>
          </ScrollArea>
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!editAgent.name || saving}>
              {saving ? 'Saving...' : 'Save Agent'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Chat Sheet */}
      <Sheet open={chatOpen} onOpenChange={setChatOpen}>
        <SheetContent className="w-full sm:max-w-lg flex flex-col">
          <SheetHeader className="pb-3">
            <SheetTitle className="flex items-center gap-2">
              <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold',
                chatAgent ? (AGENT_COLORS[chatAgent.department]?.split(' ')[0] ?? 'bg-muted') : 'bg-muted')}>
                {chatAgent?.name.slice(0, 2)}
              </div>
              {chatAgent?.name} — {chatAgent?.role}
            </SheetTitle>
          </SheetHeader>
          <Separator />

          <ScrollArea className="flex-1 my-3">
            <div className="space-y-3 pr-2">
              {chatMessages.length === 0 && (
                <div className="text-center py-12">
                  <Bot className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Start a conversation with {chatAgent?.name}</p>
                </div>
              )}
              {chatMessages.map((msg, i) => (
                <div key={i} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                  <div className={cn('max-w-[85%] rounded-xl p-3 text-sm',
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground')}>
                    {msg.role === 'assistant' && (
                      <p className="text-[10px] font-semibold mb-1 opacity-70">{msg.name ?? chatAgent?.name}</p>
                    )}
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-muted rounded-xl p-3">
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          <Separator />
          <div className="flex gap-2 pt-3">
            <Input
              placeholder={`Message ${chatAgent?.name}...`}
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !chatLoading && handleChat()}
              className="flex-1 h-9 text-sm"
            />
            <Button size="sm" className="h-9" onClick={handleChat} disabled={!chatInput.trim() || chatLoading}>
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
