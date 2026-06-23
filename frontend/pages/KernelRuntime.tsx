
import { useEffect, useState } from 'react'
import { Cpu, Activity, Zap, Send, RefreshCw, Clock, Database, Bot } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Input } from '../lib/shadcn/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Skeleton } from '../lib/shadcn/skeleton'
import { ScrollArea } from '../lib/shadcn/scroll-area'
import { Separator } from '../lib/shadcn/separator'
import { useGetKernelLogs } from '../hooks/backend/kernel'
import { useProcessInquiry } from '../hooks/backend/kernel'
import { useGetAgents } from '../hooks/backend/agents'
import { cn } from '../lib/shadcn/utils'

export default function KernelRuntime() {
  const { data: logsData, loading: logsLoading, trigger: fetchLogs } = useGetKernelLogs()
  const { data: agents, trigger: fetchAgents } = useGetAgents()
  const { loading: inquiryLoading, trigger: processInquiry } = useProcessInquiry()

  const [selectedAgentId, setSelectedAgentId] = useState<string>('')
  const [inquiry, setInquiry] = useState('')
  const [activeResult, setActiveResult] = useState<Record<string, unknown> | null>(null)

  useEffect(() => {
    fetchLogs({ limit: 30 })
    fetchAgents({})
  }, [])

  const agentList = (agents as Array<Record<string, unknown>> | undefined) ?? []

  const handleSubmit = async () => {
    if (!inquiry || !selectedAgentId) return
    const agent = agentList.find(a => String(a['id']) === selectedAgentId)
    const result = await processInquiry({
      agentId: Number(selectedAgentId),
      agentName: String(agent?.['name'] ?? 'Unknown'),
      inquiry,
      sessionId: `session-${Date.now()}`,
    })
    setActiveResult(result as Record<string, unknown>)
    setInquiry('')
    fetchLogs({ limit: 30 })
  }

  const logs = (logsData as { logs: Array<Record<string, unknown>>; stats: Record<string, unknown> } | undefined)
  const stats = logs?.stats

  const AGENT_COLORS: Record<string, string> = {
    Operations: 'bg-purple-500/20 text-purple-600 dark:text-purple-400',
    Sales: 'bg-blue-500/20 text-blue-600 dark:text-blue-400',
    Support: 'bg-green-500/20 text-green-600 dark:text-green-400',
    Finance: 'bg-yellow-500/20 text-yellow-600 dark:text-yellow-400',
    Marketing: 'bg-pink-500/20 text-pink-600 dark:text-pink-400',
  }

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Cpu className="w-6 h-6 text-primary" /> Kernel Runtime
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            AI orchestration layer — gates knowledge between agents and the central intelligence
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-xs font-medium text-primary">Kernel Online</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => fetchLogs({ limit: 30 })}>
            <RefreshCw className="w-4 h-4 mr-2" /> Refresh
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: '24h Inquiries', value: stats?.['total_inquiries'] ?? 0, icon: Activity, color: 'text-blue-500' },
          { label: 'Avg Response', value: stats?.['avg_response_ms'] ? `${Math.round(Number(stats['avg_response_ms']))}ms` : '—', icon: Zap, color: 'text-yellow-500' },
          { label: 'Sessions', value: stats?.['sessions'] ?? 0, icon: Database, color: 'text-purple-500' },
          { label: 'Active Agents', value: stats?.['active_agents'] ?? agentList.filter(a => a['status'] === 'active').length, icon: Bot, color: 'text-green-500' },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-3 flex items-center gap-3">
              <Icon className={cn('w-5 h-5', color)} />
              <div>
                <p className="text-xl font-bold">{String(value)}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Inquiry Terminal */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Send className="w-4 h-4 text-primary" /> Inquiry Terminal
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Simulate an AI agent inquiry through the kernel routing system
              </p>
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              <Select value={selectedAgentId} onValueChange={setSelectedAgentId}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Select AI Agent..." />
                </SelectTrigger>
                <SelectContent>
                  {agentList.map((agent) => (
                    <SelectItem key={String(agent['id'])} value={String(agent['id'])}>
                      <div className="flex items-center gap-2">
                        <span className={cn('w-5 h-5 rounded text-[9px] font-bold flex items-center justify-center',
                          AGENT_COLORS[String(agent['department'])] ?? 'bg-muted')}>
                          {String(agent['name']).slice(0, 2)}
                        </span>
                        {String(agent['name'])} — {String(agent['role'])}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Input
                placeholder="Enter agent inquiry (e.g. 'What is our pricing for enterprise clients?')"
                value={inquiry}
                onChange={e => setInquiry(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !inquiryLoading && handleSubmit()}
                className="h-9 text-sm"
              />

              <Button
                className="w-full" size="sm"
                onClick={handleSubmit}
                disabled={!inquiry || !selectedAgentId || inquiryLoading}
              >
                {inquiryLoading
                  ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Processing through Kernel...</>
                  : <><Zap className="w-4 h-4 mr-2" /> Route Through Kernel</>
                }
              </Button>
            </CardContent>
          </Card>

          {/* Result */}
          {activeResult && (
            <Card className="border-primary/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-primary" /> Orchestrator Response
                  <Badge variant="outline" className="ml-auto text-[10px] text-primary border-primary/30">
                    {String(activeResult['responseTimeMs'])}ms
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 space-y-3">
                <div className="p-2.5 rounded-lg bg-muted/50">
                  <p className="text-[10px] text-muted-foreground mb-1">INQUIRY</p>
                  <p className="text-sm">{String(activeResult['inquiry'])}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-primary/5 border border-primary/20">
                  <p className="text-[10px] text-primary mb-1">ORCHESTRATOR RESPONSE</p>
                  <p className="text-sm whitespace-pre-wrap">{String(activeResult['response'])}</p>
                </div>
                {(activeResult['knowledgeRetrieved'] as Array<Record<string, unknown>>)?.length > 0 && (
                  <div>
                    <p className="text-[10px] text-muted-foreground mb-1">KNOWLEDGE RETRIEVED ({(activeResult['knowledgeRetrieved'] as Array<unknown>).length} items)</p>
                    <div className="flex flex-wrap gap-1">
                      {(activeResult['knowledgeRetrieved'] as Array<Record<string, unknown>>).map((k, i) => (
                        <Badge key={i} variant="secondary" className="text-[10px]">{String((k as Record<string,unknown>)['title'])}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Log Stream */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" /> Kernel Log Stream
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {logsLoading ? (
              <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
            ) : (
              <ScrollArea className="h-[520px]">
                <div className="space-y-2 pr-3">
                  {(logs?.logs ?? []).length === 0 && (
                    <div className="text-center py-12">
                      <Cpu className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">No kernel logs yet</p>
                      <p className="text-xs text-muted-foreground">Submit an inquiry above to see logs</p>
                    </div>
                  )}
                  {(logs?.logs ?? []).map((log) => (
                    <div key={String(log['id'])} className="p-3 rounded-lg border bg-card hover:border-primary/30 transition-colors">
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className={cn('w-6 h-6 rounded text-[9px] font-bold flex items-center justify-center',
                          AGENT_COLORS[String(log['agent_role'] ?? '')] ?? 'bg-muted text-muted-foreground')}>
                          {String(log['agent_name'] ?? 'UN').slice(0, 2)}
                        </div>
                        <span className="text-xs font-semibold">{String(log['agent_name'] ?? 'Unknown Agent')}</span>
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 capitalize ml-auto">
                          {String(log['status'])}
                        </Badge>
                        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          {log['response_time_ms'] ? `${String(log['response_time_ms'])}ms` : '—'}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground truncate mb-1">{String(log['inquiry_text'])}</p>
                      <Separator className="my-1.5" />
                      <p className="text-xs line-clamp-2 text-foreground/80">{String(log['orchestrator_response'] ?? '')}</p>
                      <p className="text-[10px] text-muted-foreground mt-1.5">
                        {new Date(String(log['created_at'])).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Architecture Diagram */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Kernel Architecture</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center justify-center gap-0 flex-wrap">
            {[
              { label: 'AI Employees', sub: 'Send Inquiries', color: 'bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400' },
              { label: '→', sub: '', color: 'bg-transparent border-transparent text-muted-foreground text-2xl' },
              { label: 'Kernel Gate', sub: 'Classify & Route', color: 'bg-primary/10 border-primary/30 text-primary', highlight: true },
              { label: '→', sub: '', color: 'bg-transparent border-transparent text-muted-foreground text-2xl' },
              { label: 'Knowledge Base', sub: 'Retrieve Context', color: 'bg-purple-500/10 border-purple-500/30 text-purple-600 dark:text-purple-400' },
              { label: '→', sub: '', color: 'bg-transparent border-transparent text-muted-foreground text-2xl' },
              { label: 'Orchestrator', sub: 'Generate Response', color: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-600 dark:text-yellow-400' },
              { label: '→', sub: '', color: 'bg-transparent border-transparent text-muted-foreground text-2xl' },
              { label: 'AI Employees', sub: 'Receive Answer', color: 'bg-green-500/10 border-green-500/30 text-green-600 dark:text-green-400' },
            ].map(({ label, sub, color, highlight }, i) => (
              sub ? (
                <div key={i} className="flex items-center justify-center w-8 h-12 text-xl text-muted-foreground">→</div>
              ) : (
                <div key={i} className={cn('flex flex-col items-center justify-center p-3 rounded-xl border min-w-[110px] text-center', color, highlight && 'ring-2 ring-primary ring-offset-2 ring-offset-background')}>
                  <p className="text-xs font-bold">{label}</p>
                  <p className="text-[10px] mt-0.5 opacity-75">{sub}</p>
                </div>
              )
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
