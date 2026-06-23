
import { useEffect, useState } from 'react'
import { TrendingUp, FileText, BarChart2, Megaphone, RefreshCw, Wand2, DollarSign } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Input } from '../lib/shadcn/input'
import { Label } from '../lib/shadcn/label'
import { Textarea } from '../lib/shadcn/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../lib/shadcn/tabs'
import { ScrollArea } from '../lib/shadcn/scroll-area'
import { Progress } from '../lib/shadcn/progress'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../lib/shadcn/dialog'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { useGetSalesData } from '../hooks/backend/sales'
import { useGenerateProposal } from '../hooks/backend/sales'
import { cn } from '../lib/shadcn/utils'

type Proposal = {
  id: number; title: string; proposal_number: string; status: string; type: string
  total: number; valid_until: string; ai_generated: boolean; cover_letter: string
  scope_of_work: string; first_name: string; last_name: string; company: string
}

type AdCampaign = {
  id: number; name: string; platform: string; status: string; budget: number
  spend: number; impressions: number; clicks: number; conversions: number
  revenue_attributed: number; ctr: number; roas: number
}

type PipelineDeal = {
  id: number; title: string; value: number; stage: string; probability: number
  close_date: string; first_name: string; last_name: string; company: string; email: string
}

const PROPOSAL_STATUS: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  sent: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  accepted: 'bg-primary/10 text-primary',
  declined: 'bg-destructive/10 text-destructive',
}

const PLATFORM_COLORS: Record<string, string> = {
  'LinkedIn': 'bg-blue-600/10 text-blue-600 dark:text-blue-400',
  'Google Ads': 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
  'Facebook': 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
  'YouTube': 'bg-red-500/10 text-red-600 dark:text-red-400',
}

const PIPELINE_STAGES = ['prospect', 'discovery', 'proposal', 'negotiation', 'contract']

export default function SalesHub() {
  const { data, loading, trigger } = useGetSalesData()
  const { trigger: generateProposal, loading: generatingProposal } = useGenerateProposal()

  const [proposalDialogOpen, setProposalDialogOpen] = useState(false)
  const [proposalForm, setProposalForm] = useState({ contactId: '', proposalType: 'proposal' as 'proposal' | 'bid' | 'quote', context: '', requirements: '' })
  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(null)
  const [generatedProposal, setGeneratedProposal] = useState<Record<string, unknown> | null>(null)

  useEffect(() => { trigger({}) }, [])

  const d = data as { proposals: Proposal[]; pipeline: PipelineDeal[]; pipelineSummary: Array<Record<string, unknown>>; adCampaigns: AdCampaign[]; adSummary: Record<string, unknown> } | undefined

  const handleGenerateProposal = async () => {
    const result = await generateProposal({
      contactId: Number(proposalForm.contactId),
      proposalType: proposalForm.proposalType,
      context: proposalForm.context,
      requirements: proposalForm.requirements,
    })
    setGeneratedProposal(result as Record<string, unknown>)
    trigger({})
  }

  const fmt = (n: unknown) => `$${Number(n ?? 0).toLocaleString()}`
  const pct = (n: unknown) => `${Number(n ?? 0).toFixed(1)}%`

  const totalPipeline = (d?.pipelineSummary ?? []).reduce((s, st) => s + Number(st['value'] ?? 0), 0)

  return (
    <div className="p-6 space-y-5 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-primary" /> Sales Hub
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Pipeline, proposals, ad tracking, and sales analytics</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => trigger({})}>
            <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Refresh
          </Button>
          <Button size="sm" onClick={() => { setProposalDialogOpen(true); setGeneratedProposal(null) }}>
            <Wand2 className="w-4 h-4 mr-2" /> Generate Proposal
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Pipeline Value', value: fmt(totalPipeline), icon: DollarSign, color: 'text-primary' },
          { label: 'Open Proposals', value: (d?.proposals ?? []).filter(p => p.status !== 'declined').length, icon: FileText, color: 'text-blue-500' },
          { label: 'Ad Spend Active', value: fmt(d?.adSummary?.['total_spend']), icon: Megaphone, color: 'text-purple-500' },
          { label: 'Ad Revenue (attr.)', value: fmt(d?.adSummary?.['total_revenue']), icon: BarChart2, color: 'text-green-500' },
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

      <Tabs defaultValue="pipeline">
        <TabsList>
          <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
          <TabsTrigger value="proposals">Proposals & Bids</TabsTrigger>
          <TabsTrigger value="ads">Ad Tracking</TabsTrigger>
        </TabsList>

        {/* Pipeline */}
        <TabsContent value="pipeline" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Stage Chart */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Pipeline by Stage</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={(d?.pipelineSummary ?? []).filter(s => PIPELINE_STAGES.includes(String(s['stage'])))}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="stage" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `$${(v / 1000).toFixed(0)}K`} />
                    <Tooltip formatter={(v) => [`$${Number(v).toLocaleString()}`, 'Value']} />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {(d?.pipelineSummary ?? []).map((_, i) => (
                        <Cell key={i} fill={`hsl(var(--chart-${(i % 5) + 1}))`} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Deal List */}
            <div className="space-y-2">
              {PIPELINE_STAGES.map(stage => {
                const stageDeals = (d?.pipeline ?? []).filter(deal => deal.stage === stage)
                if (stageDeals.length === 0) return null
                return (
                  <div key={stage}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wide capitalize">{stage.replace('_', ' ')}</p>
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{stageDeals.length}</Badge>
                    </div>
                    {stageDeals.map(deal => (
                      <Card key={deal.id} className="mb-1.5 hover:border-primary/40 transition-colors">
                        <CardContent className="py-2 px-3">
                          <div className="flex items-center gap-3">
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold truncate">{deal.title}</p>
                              <p className="text-[10px] text-muted-foreground">{deal.company}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-sm font-bold text-primary">{fmt(deal.value)}</p>
                              <p className="text-[10px] text-muted-foreground">{deal.probability}% close</p>
                            </div>
                          </div>
                          <Progress value={deal.probability} className="h-1 mt-1.5" />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )
              })}
            </div>
          </div>
        </TabsContent>

        {/* Proposals */}
        <TabsContent value="proposals" className="mt-4">
          <div className="space-y-3">
            {loading ? (
              [...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)
            ) : (d?.proposals ?? []).map((prop) => (
              <Card key={prop.id} className="hover:border-primary/40 cursor-pointer transition-colors" onClick={() => setSelectedProposal(prop)}>
                <CardContent className="py-3 px-4">
                  <div className="flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-sm truncate">{prop.title}</p>
                        {prop.ai_generated && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-primary border-primary/30 shrink-0">
                            <Wand2 className="w-2.5 h-2.5 mr-0.5" /> AI
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{prop.proposal_number} · {prop.company} · {prop.type}</p>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{prop.cover_letter}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-lg font-bold text-primary">{fmt(prop.total)}</p>
                      <p className="text-[10px] text-muted-foreground">Valid until {prop.valid_until?.slice(0, 10)}</p>
                      <Badge variant="secondary" className={cn('text-[10px] mt-1 capitalize', PROPOSAL_STATUS[prop.status])}>
                        {prop.status}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Ad Tracking */}
        <TabsContent value="ads" className="mt-4">
          {/* Ad Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            {[
              { label: 'Total Impressions', value: Number(d?.adSummary?.['total_impressions'] ?? 0).toLocaleString() },
              { label: 'Total Clicks', value: Number(d?.adSummary?.['total_clicks'] ?? 0).toLocaleString() },
              { label: 'Conversions', value: String(d?.adSummary?.['total_conversions'] ?? 0) },
              { label: 'Avg ROAS', value: `${Number(d?.adSummary?.['avg_roas'] ?? 0).toFixed(1)}x` },
            ].map(({ label, value }) => (
              <Card key={label}>
                <CardContent className="py-2.5 px-3">
                  <p className="text-sm font-bold">{value}</p>
                  <p className="text-[10px] text-muted-foreground">{label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="space-y-3">
            {(d?.adCampaigns ?? []).map((campaign) => (
              <Card key={campaign.id}>
                <CardContent className="py-3 px-4">
                  <div className="flex items-start gap-3 mb-2">
                    <Badge variant="secondary" className={cn('text-[10px] px-1.5 py-0 shrink-0', PLATFORM_COLORS[campaign.platform])}>
                      {campaign.platform}
                    </Badge>
                    <p className="text-sm font-semibold flex-1">{campaign.name}</p>
                    <Badge variant={campaign.status === 'active' ? 'default' : 'secondary'} className="capitalize text-[10px]">
                      {campaign.status}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-3 lg:grid-cols-6 gap-2 text-center">
                    {[
                      { label: 'Spend', value: fmt(campaign.spend) },
                      { label: 'Impressions', value: (campaign.impressions / 1000).toFixed(1) + 'K' },
                      { label: 'Clicks', value: String(campaign.clicks) },
                      { label: 'CTR', value: pct(campaign.ctr) },
                      { label: 'Conversions', value: String(campaign.conversions) },
                      { label: 'ROAS', value: `${Number(campaign.roas).toFixed(1)}x` },
                    ].map(({ label, value }) => (
                      <div key={label} className="p-1.5 rounded bg-muted/50">
                        <p className="text-xs font-bold">{value}</p>
                        <p className="text-[10px] text-muted-foreground">{label}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2">
                    <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                      <span>Budget utilization</span>
                      <span>{fmt(campaign.spend)} / {fmt(campaign.budget)}</span>
                    </div>
                    <Progress value={Math.round((campaign.spend / campaign.budget) * 100)} className="h-1" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Proposal Generator Dialog */}
      <Dialog open={proposalDialogOpen} onOpenChange={v => { setProposalDialogOpen(v); if (!v) setGeneratedProposal(null) }}>
        <DialogContent className="max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-primary" /> AI Proposal Generator
            </DialogTitle>
          </DialogHeader>
          {!generatedProposal ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Contact ID</Label>
                  <Input className="h-8 text-sm mt-1" placeholder="Enter contact ID" value={proposalForm.contactId}
                    onChange={e => setProposalForm(p => ({ ...p, contactId: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Proposal Type</Label>
                  <Select value={proposalForm.proposalType} onValueChange={v => setProposalForm(p => ({ ...p, proposalType: v as 'proposal' | 'bid' | 'quote' }))}>
                    <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="proposal">Proposal</SelectItem>
                      <SelectItem value="bid">Bid</SelectItem>
                      <SelectItem value="quote">Quote</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-xs">Project Context</Label>
                <Textarea className="text-sm mt-1 min-h-20" placeholder="Describe the project scope, client needs, and goals..."
                  value={proposalForm.context} onChange={e => setProposalForm(p => ({ ...p, context: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Client Requirements</Label>
                <Textarea className="text-sm mt-1 min-h-16" placeholder="Any specific requirements, constraints, or deliverables..."
                  value={proposalForm.requirements} onChange={e => setProposalForm(p => ({ ...p, requirements: e.target.value }))} />
              </div>
              <Button className="w-full" onClick={handleGenerateProposal} disabled={!proposalForm.contactId || generatingProposal}>
                {generatingProposal
                  ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Generating Proposal...</>
                  : <><Wand2 className="w-4 h-4 mr-2" /> Generate with AI</>
                }
              </Button>
            </div>
          ) : (
            <ScrollArea className="max-h-[65vh]">
              <div className="space-y-4 pr-3">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs text-primary border-primary/30">
                    <Wand2 className="w-3 h-3 mr-1" /> AI Generated & Saved as Draft
                  </Badge>
                </div>
                {(() => {
                  const content = (generatedProposal['content'] ?? {}) as Record<string, unknown>
                  return (
                    <>
                      <div className="p-3 rounded-lg border bg-card">
                        <p className="text-xs font-semibold mb-1.5">Cover Letter</p>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{String(content['cover_letter'] ?? '')}</p>
                      </div>
                      <div className="p-3 rounded-lg border bg-card">
                        <p className="text-xs font-semibold mb-1.5">Scope of Work</p>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{String(content['scope_of_work'] ?? '')}</p>
                      </div>
                      <div className="p-3 rounded-lg border bg-card">
                        <p className="text-xs font-semibold mb-2">Pricing</p>
                        {(content['items'] as Array<Record<string, unknown>> ?? []).map((item, i) => (
                          <div key={i} className="flex justify-between text-sm py-1 border-b border-border last:border-0">
                            <span>{String(item['name'])}</span>
                            <span className="font-semibold">${Number(item['total']).toLocaleString()}</span>
                          </div>
                        ))}
                        <div className="flex justify-between text-base font-bold mt-2 pt-2 border-t">
                          <span>Total</span>
                          <span className="text-primary">${Number(content['total'] ?? 0).toLocaleString()}</span>
                        </div>
                      </div>
                    </>
                  )
                })()}
              </div>
            </ScrollArea>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setProposalDialogOpen(false); setGeneratedProposal(null) }}>Close</Button>
            {generatedProposal && <Button onClick={() => { setProposalDialogOpen(false); setGeneratedProposal(null) }}>View in Proposals</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Proposal Detail */}
      <Dialog open={!!selectedProposal} onOpenChange={() => setSelectedProposal(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedProposal?.proposal_number}</DialogTitle>
          </DialogHeader>
          {selectedProposal && (
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-3 pr-2">
                <div className="flex items-center gap-2">
                  <p className="font-semibold">{selectedProposal.title}</p>
                  <Badge variant="secondary" className={cn('capitalize text-xs', PROPOSAL_STATUS[selectedProposal.status])}>{selectedProposal.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{selectedProposal.company} · Total: <span className="font-bold text-primary">{fmt(selectedProposal.total)}</span></p>
                {selectedProposal.cover_letter && (
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-xs font-semibold mb-1">Cover Letter</p>
                    <p className="text-xs text-muted-foreground">{selectedProposal.cover_letter}</p>
                  </div>
                )}
                {selectedProposal.scope_of_work && (
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-xs font-semibold mb-1">Scope of Work</p>
                    <p className="text-xs text-muted-foreground whitespace-pre-wrap">{selectedProposal.scope_of_work}</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
