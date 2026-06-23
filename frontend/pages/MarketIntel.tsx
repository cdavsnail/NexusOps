
import { useEffect, useState } from 'react'
import { Telescope, AlertTriangle, RefreshCw, Wand2, Globe } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../lib/shadcn/tabs'
import { useGetMarketData } from '../hooks/backend/market'
import { useAnalyzeMarket } from '../hooks/backend/market'
import { cn } from '../lib/shadcn/utils'

type Competitor = {
  id: number; name: string; website: string; category: string
  strengths: string[]; weaknesses: string[]; pricing_notes: string
  market_position: string; threat_level: string; notes: string; last_analyzed: string
}

type MarketEvent = {
  id: number; title: string; category: string; source: string; summary: string
  impact: string; relevance_score: number; action_required: boolean; event_date: string
}

const THREAT_COLORS: Record<string, string> = {
  high: 'bg-destructive/10 text-destructive border-destructive/30',
  medium: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/30',
  low: 'bg-primary/10 text-primary border-primary/20',
}

const IMPACT_COLORS: Record<string, string> = {
  positive: 'bg-primary/10 text-primary',
  negative: 'bg-destructive/10 text-destructive',
  neutral: 'bg-muted text-muted-foreground',
}

export default function MarketIntel() {
  const { data, loading, trigger } = useGetMarketData()
  const { trigger: analyzeMarket, loading: analyzing } = useAnalyzeMarket()
  const [analysis, setAnalysis] = useState<Record<string, unknown> | null>(null)

  useEffect(() => { trigger({}) }, [])

  const d = data as {
    competitors: Competitor[]; events: MarketEvent[]
    competitorSummary: Record<string, unknown>; actionableEvents: Record<string, unknown>
  } | undefined

  const handleAnalyze = async () => {
    const result = await analyzeMarket({})
    setAnalysis(result as Record<string, unknown>)
  }

  return (
    <div className="p-6 space-y-5 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Telescope className="w-6 h-6 text-primary" /> Market Intelligence
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Competitor tracking, market surveillance, and strategic analysis</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => trigger({})}>
            <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Refresh
          </Button>
          <Button size="sm" onClick={handleAnalyze} disabled={analyzing}>
            {analyzing
              ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</>
              : <><Wand2 className="w-4 h-4 mr-2" /> AI Market Analysis</>
            }
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'High Threats', value: String(d?.competitorSummary?.['high_threats'] ?? 0), color: 'text-destructive' },
          { label: 'Medium Threats', value: String(d?.competitorSummary?.['medium_threats'] ?? 0), color: 'text-yellow-600 dark:text-yellow-400' },
          { label: 'Tracked Competitors', value: (d?.competitors?.length ?? 0).toString(), color: 'text-foreground' },
          { label: 'Action Required', value: String(d?.actionableEvents?.['count'] ?? 0), color: 'text-primary' },
        ].map(({ label, value, color }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-3">
              <p className={cn('text-2xl font-bold', color)}>{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* AI Analysis Result */}
      {analysis && (() => {
        const a = (analysis['analysis'] ?? {}) as Record<string, unknown>
        return (
          <Card className="border-primary/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-primary" /> AI Market Analysis
                <Badge variant="outline" className="ml-auto text-xs text-primary border-primary/30">
                  Score: {String(a['market_score'])}/10
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              <p className="text-sm text-muted-foreground">{String(a['executive_summary'] ?? '')}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold mb-2 text-destructive">Immediate Threats</p>
                  {(a['immediate_threats'] as Array<Record<string, unknown>> ?? []).map((t, i) => (
                    <div key={i} className="p-2 rounded border border-destructive/20 bg-destructive/5 mb-2">
                      <p className="text-xs font-medium">{String(t['threat'])}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{String(t['action'])}</p>
                      <Badge variant="outline" className="text-[10px] px-1 py-0 mt-1 capitalize text-destructive border-destructive/30">{String(t['urgency'])}</Badge>
                    </div>
                  ))}
                </div>
                <div>
                  <p className="text-xs font-semibold mb-2 text-primary">Opportunities</p>
                  {(a['opportunities'] as Array<Record<string, unknown>> ?? []).map((o, i) => (
                    <div key={i} className="p-2 rounded border border-primary/20 bg-primary/5 mb-2">
                      <p className="text-xs font-medium">{String(o['opportunity'])}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{String(o['rationale'])}</p>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })()}

      <Tabs defaultValue="competitors">
        <TabsList>
          <TabsTrigger value="competitors">Competitors</TabsTrigger>
          <TabsTrigger value="events">Market Events</TabsTrigger>
        </TabsList>

        {/* Competitors */}
        <TabsContent value="competitors" className="mt-4 space-y-4">
          {loading ? [...Array(3)].map((_, i) => <Skeleton key={i} className="h-32" />) :
            (d?.competitors ?? []).map((comp) => (
              <Card key={comp.id} className="overflow-hidden">
                <CardContent className="py-4 px-4">
                  <div className="flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <p className="font-bold text-sm">{comp.name}</p>
                        <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 capitalize', THREAT_COLORS[comp.threat_level])}>
                          {comp.threat_level} threat
                        </Badge>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{comp.category}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">{comp.market_position}</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-[10px] font-semibold text-primary mb-1">Strengths</p>
                          <ul className="space-y-0.5">
                            {comp.strengths.map((s, i) => (
                              <li key={i} className="text-[10px] text-muted-foreground flex items-start gap-1">
                                <span className="text-yellow-500 mt-0.5">•</span>{s}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold text-destructive mb-1">Weaknesses</p>
                          <ul className="space-y-0.5">
                            {comp.weaknesses.map((w, i) => (
                              <li key={i} className="text-[10px] text-muted-foreground flex items-start gap-1">
                                <span className="text-primary mt-0.5">•</span>{w}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0 min-w-[120px]">
                      <p className="text-xs font-semibold mb-1">Pricing</p>
                      <p className="text-xs text-muted-foreground">{comp.pricing_notes}</p>
                      {comp.website && (
                        <a href={`https://${comp.website}`} target="_blank" rel="noreferrer"
                          className="text-[10px] text-primary mt-2 inline-flex items-center gap-1">
                          <Globe className="w-3 h-3" /> {comp.website}
                        </a>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          }
        </TabsContent>

        {/* Market Events */}
        <TabsContent value="events" className="mt-4 space-y-3">
          {(d?.events ?? []).map((event) => (
            <Card key={event.id} className={cn('hover:border-primary/40 transition-colors', event.action_required && 'border-l-4 border-l-yellow-500')}>
              <CardContent className="py-3 px-4">
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-sm">{event.title}</p>
                      {event.action_required && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-yellow-600 dark:text-yellow-400 border-yellow-500/30">
                          <AlertTriangle className="w-2.5 h-2.5 mr-0.5" /> Action Required
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mb-1.5">{event.summary}</p>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span>{event.source}</span>
                      <span>·</span>
                      <span>{event.event_date?.slice(0, 10)}</span>
                      <span>·</span>
                      <span>Relevance: {event.relevance_score}/10</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 capitalize">{event.category}</Badge>
                    <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 capitalize', IMPACT_COLORS[event.impact])}>
                      {event.impact}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  )
}
