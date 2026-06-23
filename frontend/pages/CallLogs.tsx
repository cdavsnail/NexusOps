
import { useEffect, useState } from 'react'
import { Phone, PhoneIncoming, PhoneOutgoing, RefreshCw, Clock, TrendingUp, MessageSquare } from 'lucide-react'
import { Card, CardContent } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../lib/shadcn/dialog'
import { Separator } from '../lib/shadcn/separator'
import { useGetCallLogs } from '../hooks/backend/callLogs'
import { cn } from '../lib/shadcn/utils'

type CallLog = {
  id: number; direction: string; duration_seconds: number; phone_number: string
  status: string; notes: string; ai_summary: string; sentiment: string
  handled_by: string; created_at: string
  first_name: string; last_name: string; company: string; email: string
}

const SENTIMENT_STYLES: Record<string, string> = {
  positive: 'bg-primary/10 text-primary border-primary/20',
  neutral: 'bg-muted text-muted-foreground border-border',
  negative: 'bg-destructive/10 text-destructive border-destructive/20',
}

export default function CallLogs() {
  const { data, loading, trigger } = useGetCallLogs()
  const [selected, setSelected] = useState<CallLog | null>(null)

  useEffect(() => { trigger({ limit: 50 }) }, [])

  const logsData = data as { logs: CallLog[]; stats: Record<string, unknown> } | undefined
  const logs = logsData?.logs ?? []
  const stats = logsData?.stats

  const formatDuration = (secs: number) => {
    if (!secs) return '—'
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return m > 0 ? `${m}m ${s}s` : `${s}s`
  }

  const formatTime = (iso: string) => new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  })

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Phone className="w-6 h-6 text-primary" /> Call Logs
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">{logs.length} calls logged</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => trigger({ limit: 50 })}>
          <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Calls (30d)', value: String(stats?.['total'] ?? 0), icon: Phone, color: 'text-blue-500' },
          { label: 'Inbound', value: String(stats?.['inbound'] ?? 0), icon: PhoneIncoming, color: 'text-primary' },
          { label: 'Outbound', value: String(stats?.['outbound'] ?? 0), icon: PhoneOutgoing, color: 'text-purple-500' },
          { label: 'Avg Duration', value: stats?.['avg_duration'] ? formatDuration(Math.round(Number(stats['avg_duration']))) : '—', icon: Clock, color: 'text-orange-500' },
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

      {/* Sentiment summary */}
      {stats && (
        <Card>
          <CardContent className="py-3 px-4">
            <div className="flex items-center gap-6 flex-wrap">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Sentiment Analysis</p>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-primary" />
                  <span className="text-xs">{String(stats['positive'] ?? 0)} Positive</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-muted-foreground" />
                  <span className="text-xs">
                    {String(Number(stats['total'] ?? 0) - Number(stats['positive'] ?? 0) - Number(stats['negative'] ?? 0))} Neutral
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-destructive" />
                  <span className="text-xs">{String(stats['negative'] ?? 0)} Negative</span>
                </div>
              </div>
              <div className="ml-auto flex items-center gap-1.5 text-xs text-primary">
                <TrendingUp className="w-3.5 h-3.5" />
                AI-analyzed call sentiment
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Logs List */}
      {loading ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : (
        <div className="space-y-2">
          {logs.map((log) => (
            <Card
              key={log.id}
              className="hover:border-primary/40 cursor-pointer transition-colors"
              onClick={() => setSelected(log)}
            >
              <CardContent className="py-3 px-4">
                <div className="flex items-center gap-4">
                  <div className={cn('w-9 h-9 rounded-full flex items-center justify-center shrink-0',
                    log.direction === 'inbound' ? 'bg-primary/10' : 'bg-purple-500/10')}>
                    {log.direction === 'inbound'
                      ? <PhoneIncoming className="w-4 h-4 text-primary" />
                      : <PhoneOutgoing className="w-4 h-4 text-purple-500" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="font-semibold text-sm">
                        {log.first_name ? `${log.first_name} ${log.last_name ?? ''}` : log.phone_number}
                      </p>
                      {log.company && <p className="text-xs text-muted-foreground truncate">· {log.company}</p>}
                    </div>
                    {log.ai_summary && (
                      <p className="text-xs text-muted-foreground truncate">{log.ai_summary}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="text-xs font-medium">{formatDuration(log.duration_seconds)}</p>
                      <p className="text-[10px] text-muted-foreground">{formatTime(log.created_at)}</p>
                    </div>
                    {log.sentiment && (
                      <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 capitalize', SENTIMENT_STYLES[log.sentiment])}>
                        {log.sentiment}
                      </Badge>
                    )}
                    <Badge variant={log.status === 'completed' ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0 capitalize">
                      {log.status.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Detail Dialog */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Call Details</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={cn('w-10 h-10 rounded-full flex items-center justify-center',
                  selected.direction === 'inbound' ? 'bg-primary/10' : 'bg-purple-500/10')}>
                  {selected.direction === 'inbound'
                    ? <PhoneIncoming className="w-5 h-5 text-primary" />
                    : <PhoneOutgoing className="w-5 h-5 text-purple-500" />
                  }
                </div>
                <div className="flex-1">
                  <p className="font-bold">
                    {selected.first_name ? `${selected.first_name} ${selected.last_name ?? ''}` : selected.phone_number}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {selected.company} · {selected.direction} call
                  </p>
                </div>
                {selected.sentiment && (
                  <Badge variant="outline" className={cn('capitalize', SENTIMENT_STYLES[selected.sentiment])}>
                    {selected.sentiment}
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg bg-muted/50">
                  <p className="text-sm font-bold">{formatDuration(selected.duration_seconds)}</p>
                  <p className="text-[10px] text-muted-foreground">Duration</p>
                </div>
                <div className="p-2 rounded-lg bg-muted/50">
                  <p className="text-sm font-bold capitalize">{selected.status.replace('_', ' ')}</p>
                  <p className="text-[10px] text-muted-foreground">Status</p>
                </div>
                <div className="p-2 rounded-lg bg-muted/50">
                  <p className="text-sm font-bold truncate">{selected.handled_by?.split(' ')[0] ?? '—'}</p>
                  <p className="text-[10px] text-muted-foreground">Handler</p>
                </div>
              </div>

              {selected.ai_summary && (
                <>
                  <Separator />
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <MessageSquare className="w-4 h-4 text-primary" />
                      <p className="text-sm font-semibold">AI Summary</p>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{selected.ai_summary}</p>
                  </div>
                </>
              )}

              {selected.notes && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs font-medium mb-1">Notes</p>
                    <p className="text-sm text-muted-foreground">{selected.notes}</p>
                  </div>
                </>
              )}
              <p className="text-[10px] text-muted-foreground">{formatTime(selected.created_at)}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
