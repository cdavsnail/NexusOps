
import { useEffect, useState } from 'react'
import { Shield, Activity, Link2, Cpu, Mail, RefreshCw, Play, CheckCircle, AlertTriangle, XCircle, Database, Zap } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../lib/shadcn/tabs'
import { ScrollArea } from '../lib/shadcn/scroll-area'
import { useGetSystemStatus } from '../hooks/backend/system'
import { useRunIntegrityCheck } from '../hooks/backend/system'
import { cn } from '../lib/shadcn/utils'

type SecurityEvent = { id: number; event_type: string; severity: string; description: string; user_email: string; resolved: boolean; created_at: string }
type ApiIntegration = { id: number; name: string; provider: string; integration_type: string; status: string; call_count: number; error_count: number; last_called: string }
type McpConfig = { id: number; name: string; server_url: string; transport: string; tools: string[]; status: string }
type EmailAccount = { id: number; name: string; email_address: string; provider: string; status: string; inbox_count: number; last_synced: string }

const SEVERITY_STYLES: Record<string, string> = {
  info: 'text-muted-foreground',
  warning: 'text-yellow-600 dark:text-yellow-400',
  critical: 'text-destructive',
}

const CHECK_ICONS: Record<string, React.ElementType> = {
  pass: CheckCircle,
  warn: AlertTriangle,
  fail: XCircle,
}

const CHECK_COLORS: Record<string, string> = {
  pass: 'text-primary',
  warn: 'text-yellow-500',
  fail: 'text-destructive',
}

export default function SystemAdmin() {
  const { data, loading, trigger } = useGetSystemStatus()
  const { trigger: runCheck, loading: checking } = useRunIntegrityCheck()
  const [checkResults, setCheckResults] = useState<Array<{ name: string; status: string; detail: string }> | null>(null)
  const [checkOverall, setCheckOverall] = useState<string | null>(null)
  const [checkElapsed, setCheckElapsed] = useState<number | null>(null)

  useEffect(() => { trigger({}) }, [])

  const handleRunCheck = async () => {
    const result = await runCheck({})
    const r = result as { checks: Array<{ name: string; status: string; detail: string }>; overall: string; elapsed: number }
    setCheckResults(r.checks)
    setCheckOverall(r.overall)
    setCheckElapsed(r.elapsed)
    trigger({})
  }

  const d = data as {
    security: SecurityEvent[]; integrations: ApiIntegration[]; mcpConfigs: McpConfig[]
    emails: EmailAccount[]; integrityStats: Record<string, unknown>; dbHealth: Record<string, unknown>
    systemUptime: string; lastChecked: string
  } | undefined

  return (
    <div className="p-6 space-y-5 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary" /> System Administration
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Security, integrations, MCP, email, and system integrity</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => trigger({})}>
            <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Refresh
          </Button>
          <Button size="sm" onClick={handleRunCheck} disabled={checking}>
            {checking
              ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Running Checks...</>
              : <><Play className="w-4 h-4 mr-2" /> Run Integrity Check</>
            }
          </Button>
        </div>
      </div>

      {/* System Health Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'System Uptime', value: d?.systemUptime ?? '—', icon: Activity, color: 'text-primary' },
          { label: 'DB Records', value: (Object.values(d?.dbHealth ?? {}) as number[]).reduce((s, v) => s + Number(v), 0).toLocaleString(), icon: Database, color: 'text-blue-500' },
          { label: 'Open Warnings', value: String(d?.integrityStats?.['open_warnings'] ?? 0), icon: AlertTriangle, color: 'text-yellow-500' },
          { label: 'Active Integrations', value: String((d?.integrations ?? []).filter(i => i.status === 'active').length), icon: Zap, color: 'text-purple-500' },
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

      {/* Integrity Check Results */}
      {checkResults && (
        <Card className={cn('border-l-4', checkOverall === 'pass' ? 'border-l-primary' : checkOverall === 'warn' ? 'border-l-yellow-500' : 'border-l-destructive')}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              {checkOverall === 'pass' ? <CheckCircle className="w-4 h-4 text-primary" /> : <AlertTriangle className="w-4 h-4 text-yellow-500" />}
              System Integrity Check — {checkOverall?.toUpperCase()}
              <span className="text-xs text-muted-foreground font-normal ml-auto">Completed in {checkElapsed}ms</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {checkResults.map((check) => {
                const Icon = CHECK_ICONS[check.status] ?? CheckCircle
                return (
                  <div key={check.name} className="flex items-center gap-2 p-2 rounded-lg bg-muted/40">
                    <Icon className={cn('w-4 h-4 shrink-0', CHECK_COLORS[check.status])} />
                    <div>
                      <p className="text-xs font-medium">{check.name}</p>
                      <p className="text-[10px] text-muted-foreground">{check.detail}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="security">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="security">Security Log</TabsTrigger>
          <TabsTrigger value="integrations">API Integrations</TabsTrigger>
          <TabsTrigger value="mcp">MCP Servers</TabsTrigger>
          <TabsTrigger value="email">Email Accounts</TabsTrigger>
          <TabsTrigger value="db">DB Health</TabsTrigger>
        </TabsList>

        {/* Security Log */}
        <TabsContent value="security" className="mt-4">
          {loading ? (
            <div className="space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : (
            <ScrollArea className="h-[400px]">
              <div className="space-y-2 pr-3">
                {(d?.security ?? []).map((event) => (
                  <Card key={event.id} className={cn(event.severity === 'warning' && !event.resolved && 'border-yellow-500/40')}>
                    <CardContent className="py-2.5 px-3">
                      <div className="flex items-start gap-3">
                        <div className={cn('flex items-center justify-center w-6 h-6 rounded-full shrink-0',
                          event.severity === 'critical' ? 'bg-destructive/10' : event.severity === 'warning' ? 'bg-yellow-500/10' : 'bg-muted')}>
                          {event.resolved
                            ? <CheckCircle className="w-3.5 h-3.5 text-primary" />
                            : <AlertTriangle className={cn('w-3.5 h-3.5', SEVERITY_STYLES[event.severity])} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium">{event.description}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {event.event_type} · {event.user_email ?? 'system'} · {new Date(event.created_at).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 capitalize', SEVERITY_STYLES[event.severity])}>
                            {event.severity}
                          </Badge>
                          <Badge variant={event.resolved ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0">
                            {event.resolved ? 'Resolved' : 'Open'}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </TabsContent>

        {/* API Integrations */}
        <TabsContent value="integrations" className="mt-4 space-y-3">
          {(d?.integrations ?? []).map((integration) => (
            <Card key={integration.id}>
              <CardContent className="py-3 px-4">
                <div className="flex items-center gap-4">
                  <div className={cn('w-2 h-2 rounded-full shrink-0',
                    integration.status === 'active' ? 'bg-primary' : 'bg-muted-foreground')} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">{integration.name}</p>
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 capitalize">{integration.integration_type}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {integration.call_count} calls · {integration.error_count} errors
                      {integration.last_called ? ` · Last: ${new Date(integration.last_called).toLocaleDateString()}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={integration.status === 'active' ? 'default' : 'secondary'} className="capitalize text-xs">
                      {integration.status}
                    </Badge>
                    <Button variant="outline" size="sm" className="h-7 text-xs">
                      {integration.status === 'active' ? 'Configure' : 'Connect'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* MCP Servers */}
        <TabsContent value="mcp" className="mt-4 space-y-3">
          <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 mb-4">
            <p className="text-xs font-semibold text-primary mb-1">Model Context Protocol (MCP)</p>
            <p className="text-xs text-muted-foreground">MCP servers extend your AI agents with tools and resources — file system access, web search, GitHub, databases, and custom APIs. Connect MCP servers to give agents new capabilities.</p>
          </div>
          {(d?.mcpConfigs ?? []).map((mcp) => (
            <Card key={mcp.id} className={cn(mcp.status === 'connected' && 'border-primary/40')}>
              <CardContent className="py-3 px-4">
                <div className="flex items-start gap-4">
                  <div className={cn('p-2 rounded-lg shrink-0',
                    mcp.status === 'connected' ? 'bg-primary/10' : 'bg-muted')}>
                    <Cpu className={cn('w-4 h-4', mcp.status === 'connected' ? 'text-primary' : 'text-muted-foreground')} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-sm">{mcp.name}</p>
                      <Badge variant={mcp.status === 'connected' ? 'default' : 'secondary'} className="text-[10px] capitalize">{mcp.status}</Badge>
                      <Badge variant="outline" className="text-[10px] uppercase">{mcp.transport}</Badge>
                    </div>
                    <p className="text-[10px] font-mono text-muted-foreground truncate mb-1">{mcp.server_url}</p>
                    <div className="flex flex-wrap gap-1">
                      {mcp.tools.slice(0, 4).map(tool => (
                        <Badge key={tool} variant="secondary" className="text-[10px] px-1.5 py-0">{tool}</Badge>
                      ))}
                      {mcp.tools.length > 4 && <Badge variant="secondary" className="text-[10px] px-1.5 py-0">+{mcp.tools.length - 4} tools</Badge>}
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="h-8 text-xs shrink-0">
                    {mcp.status === 'connected' ? 'Disconnect' : 'Connect'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Email Accounts */}
        <TabsContent value="email" className="mt-4 space-y-3">
          <Button size="sm" className="mb-2"><Link2 className="w-4 h-4 mr-2" /> Connect Email Account</Button>
          {(d?.emails ?? []).map((account) => (
            <Card key={account.id} className={cn(account.status === 'connected' && 'border-primary/40')}>
              <CardContent className="py-3 px-4">
                <div className="flex items-center gap-4">
                  <div className={cn('p-2 rounded-lg shrink-0',
                    account.status === 'connected' ? 'bg-primary/10' : 'bg-muted')}>
                    <Mail className={cn('w-4 h-4', account.status === 'connected' ? 'text-primary' : 'text-muted-foreground')} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{account.name}</p>
                    <p className="text-xs text-muted-foreground">{account.email_address} · {account.provider.toUpperCase()}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {account.inbox_count} messages · Last synced {account.last_synced ? new Date(account.last_synced).toLocaleTimeString() : 'never'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={account.status === 'connected' ? 'default' : 'secondary'} className="capitalize text-xs">{account.status}</Badge>
                    <Button variant="outline" size="sm" className="h-7 text-xs">Settings</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* DB Health */}
        <TabsContent value="db" className="mt-4">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {Object.entries(d?.dbHealth ?? {}).map(([table, count]) => (
              <Card key={table}>
                <CardContent className="py-3 px-4">
                  <p className="text-xl font-bold">{Number(count).toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground capitalize">{table.replace('_', ' ')}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
