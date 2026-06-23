
import { useEffect, useState } from 'react'
import { Brain, Plus, RefreshCw, FileText, Globe, Lock, Shield, Wand2, BookOpen, CheckCircle, AlertCircle, Star } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../lib/shadcn/tabs'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Input } from '../lib/shadcn/input'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../lib/shadcn/dialog'
import { Label } from '../lib/shadcn/label'
import { Textarea } from '../lib/shadcn/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Progress } from '../lib/shadcn/progress'
import { useGetKnowledgeBase } from '../hooks/backend/knowledge'
import { useSynthesizeBlueprint } from '../hooks/backend/knowledge'
import { useSaveKnowledgeItem } from '../hooks/backend/knowledge'
import { cn } from '../lib/shadcn/utils'

const CATEGORY_LABELS: Record<string, string> = {
  business_rules: 'Business Rules', process: 'Process', public_info: 'Public Info',
  competitive: 'Competitive', hr: 'HR', technical: 'Technical', sops: 'SOPs',
}

const VISIBILITY_ICON = { public: Globe, private: Lock }

export default function KnowledgeBase() {
  const { data, loading, trigger } = useGetKnowledgeBase()
  const { data: blueprint, loading: blueprintLoading, trigger: synthesize } = useSynthesizeBlueprint()
  const { trigger: saveItem } = useSaveKnowledgeItem()

  const [itemDialogOpen, setItemDialogOpen] = useState(false)
  const [newItem, setNewItem] = useState({
    category: 'business_rules', title: '', content: '',
    visibility: 'private', importance_score: 7, tags: [] as string[],
  })

  useEffect(() => { trigger({}) }, [])

  const handleSynthesize = () => { synthesize({ focusArea: 'comprehensive' }) }

  const handleSaveItem = async () => {
    await saveItem(newItem)
    setItemDialogOpen(false)
    setNewItem({ category: 'business_rules', title: '', content: '', visibility: 'private', importance_score: 7, tags: [] })
    trigger({})
  }

  const kbData = data as {
    profile: Record<string, unknown> | null
    sources: Array<Record<string, unknown>>
    items: Array<Record<string, unknown>>
    sops: Array<Record<string, unknown>>
  } | undefined

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Brain className="w-6 h-6 text-primary" /> Knowledge Base
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Central intelligence repository — the foundation of your AI operations</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => trigger({})} disabled={loading}>
            <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setItemDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" /> Add Knowledge
          </Button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Knowledge Items', value: kbData?.items?.length ?? 0, icon: BookOpen, color: 'text-blue-500' },
          { label: 'Data Sources', value: kbData?.sources?.length ?? 0, icon: Globe, color: 'text-green-500' },
          { label: 'Active SOPs', value: kbData?.sops?.filter(s => s['status'] === 'active').length ?? 0, icon: FileText, color: 'text-purple-500' },
          { label: 'Public Items', value: kbData?.items?.filter(i => i['visibility'] === 'public').length ?? 0, icon: Shield, color: 'text-orange-500' },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-3">
                <Icon className={cn('w-5 h-5', color)} />
                <div>
                  <p className="text-xl font-bold">{value}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="items">
        <TabsList>
          <TabsTrigger value="items">Knowledge Items</TabsTrigger>
          <TabsTrigger value="sources">Data Sources</TabsTrigger>
          <TabsTrigger value="sops">SOPs</TabsTrigger>
          <TabsTrigger value="blueprint">AI Blueprint</TabsTrigger>
        </TabsList>

        {/* Knowledge Items */}
        <TabsContent value="items" className="mt-4">
          {loading ? (
            <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {kbData?.items?.map((item) => {
                const VisIcon = VISIBILITY_ICON[item['visibility'] as 'public' | 'private'] ?? Lock
                return (
                  <Card key={String(item['id'])} className="hover:border-primary/40 transition-colors">
                    <CardContent className="pt-4 pb-3">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm truncate">{String(item['title'])}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{String(item['content'])}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                            {CATEGORY_LABELS[String(item['category'])] ?? String(item['category'])}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-3">
                        <VisIcon className={cn('w-3 h-3', item['visibility'] === 'public' ? 'text-primary' : 'text-muted-foreground')} />
                        <span className="text-xs text-muted-foreground capitalize">{String(item['visibility'])}</span>
                        <div className="flex items-center gap-1 ml-auto">
                          <Star className="w-3 h-3 text-yellow-500" />
                          <span className="text-xs font-medium">{String(item['importance_score'])}/10</span>
                        </div>
                        {Boolean(item['is_verified']) && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-primary border-primary/30">
                            <CheckCircle className="w-2.5 h-2.5 mr-0.5" /> Verified
                          </Badge>
                        )}
                      </div>
                      <div className="mt-2">
                        <Progress value={Number(item['importance_score']) * 10} className="h-1" />
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* Data Sources */}
        <TabsContent value="sources" className="mt-4">
          <div className="space-y-3">
            {kbData?.sources?.map((src) => (
              <Card key={String(src['id'])}>
                <CardContent className="pt-3 pb-3">
                  <div className="flex items-center gap-4">
                    <div className={cn('w-2 h-2 rounded-full shrink-0',
                      src['status'] === 'active' ? 'bg-primary' : 'bg-muted-foreground')} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm">{String(src['name'])}</p>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 capitalize">
                          {String(src['source_type']).replace('_', ' ')}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Priority: {String(src['priority'])}/10
                        {src['last_synced'] ? ` · Last synced: ${new Date(String(src['last_synced'])).toLocaleDateString()}` : ' · Not yet synced'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {(Array.isArray(src['tags']) ? src['tags'] as string[] : []).slice(0, 2).map((t: string) => (
                        <Badge key={t} variant="outline" className="text-[10px] px-1.5 py-0">{t}</Badge>
                      ))}
                    </div>
                    <Badge variant={src['status'] === 'active' ? 'default' : 'secondary'} className="capitalize">
                      {String(src['status'])}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* SOPs */}
        <TabsContent value="sops" className="mt-4">
          <div className="space-y-4">
            {kbData?.sops?.map((sop) => (
              <Card key={String(sop['id'])}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-sm font-semibold">{String(sop['title'])}</CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        {String(sop['department'])} · v{String(sop['version'])} · {String(sop['frequency'])}
                      </CardDescription>
                    </div>
                    <Badge variant={sop['status'] === 'active' ? 'default' : 'secondary'} className="capitalize">
                      {String(sop['status'])}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-muted-foreground mb-3">{String(sop['content'])}</p>
                  <div className="space-y-2">
                    {(sop['steps'] as Array<Record<string, unknown>> ?? []).map((step, i) => (
                      <div key={i} className="flex gap-3 p-2.5 rounded-lg bg-muted/50">
                        <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-[10px] font-bold text-primary-foreground shrink-0">
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium">{String(step['title'])}</p>
                          <p className="text-xs text-muted-foreground">{String(step['description'])}</p>
                          <p className="text-[10px] text-primary mt-0.5">Owner: {String(step['owner'])}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Blueprint */}
        <TabsContent value="blueprint" className="mt-4">
          <Card className="mb-4">
            <CardContent className="pt-5">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Wand2 className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold">AI Business Blueprint</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Synthesizes all knowledge sources into a comprehensive business blueprint including operating rules, workflow patterns, and strategic framework.
                  </p>
                  <Button className="mt-3" size="sm" onClick={handleSynthesize} disabled={blueprintLoading}>
                    {blueprintLoading ? (
                      <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Synthesizing...</>
                    ) : (
                      <><Wand2 className="w-4 h-4 mr-2" /> Generate Blueprint</>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {blueprint && (
            <div className="space-y-4">
              {(() => {
                const bp = (blueprint as { blueprint: Record<string, unknown> }).blueprint
                return (
                  <>
                    {bp['executive_summary'] && (
                      <Card>
                        <CardHeader className="pb-2"><CardTitle className="text-sm">Executive Summary</CardTitle></CardHeader>
                        <CardContent className="pt-0">
                          <p className="text-sm text-muted-foreground">{String(bp['executive_summary'])}</p>
                        </CardContent>
                      </Card>
                    )}
                    {bp['ai_operating_rules'] && (
                      <Card>
                        <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Shield className="w-4 h-4 text-primary" /> AI Operating Rules</CardTitle></CardHeader>
                        <CardContent className="pt-0 space-y-2">
                          {(bp['ai_operating_rules'] as Array<Record<string, unknown>>).map((rule, i) => (
                            <div key={i} className="p-3 rounded-lg border bg-muted/30">
                              <p className="text-sm font-medium">{String(rule['rule'])}</p>
                              <p className="text-xs text-muted-foreground mt-1">{String(rule['rationale'])}</p>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    )}
                    {bp['growth_opportunities'] && (
                      <Card>
                        <CardHeader className="pb-2"><CardTitle className="text-sm">Growth Opportunities</CardTitle></CardHeader>
                        <CardContent className="pt-0">
                          <ul className="space-y-1">
                            {(bp['growth_opportunities'] as string[]).map((op, i) => (
                              <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                                <AlertCircle className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                                {op}
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    )}
                  </>
                )
              })()}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Add Knowledge Item Dialog */}
      <Dialog open={itemDialogOpen} onOpenChange={setItemDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Knowledge Item</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Category</Label>
                <Select value={newItem.category} onValueChange={v => setNewItem(p => ({ ...p, category: v }))}>
                  <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Visibility</Label>
                <Select value={newItem.visibility} onValueChange={v => setNewItem(p => ({ ...p, visibility: v }))}>
                  <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="public">Public</SelectItem>
                    <SelectItem value="private">Private</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-xs">Title</Label>
              <Input className="h-8 text-sm mt-1" value={newItem.title} onChange={e => setNewItem(p => ({ ...p, title: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Content</Label>
              <Textarea className="text-sm mt-1 min-h-24" value={newItem.content} onChange={e => setNewItem(p => ({ ...p, content: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Importance Score (1-10): {newItem.importance_score}</Label>
              <input type="range" min={1} max={10} value={newItem.importance_score}
                onChange={e => setNewItem(p => ({ ...p, importance_score: Number(e.target.value) }))}
                className="w-full mt-1" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setItemDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveItem} disabled={!newItem.title || !newItem.content}>Save Item</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
