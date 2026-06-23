
import { useEffect, useState } from 'react'
import { MessageSquare, Wand2, Send, RefreshCw, Zap, Mail, Plus } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Input } from '../lib/shadcn/input'
import { Label } from '../lib/shadcn/label'
import { Textarea } from '../lib/shadcn/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../lib/shadcn/tabs'
import { ScrollArea } from '../lib/shadcn/scroll-area'
import { useGetCommunications } from '../hooks/backend/communications'
import { useGenerateContent } from '../hooks/backend/communications'
import { cn } from '../lib/shadcn/utils'

type Campaign = {
  id: number; name: string; type: string; status: string; subject: string
  ai_generated: boolean; created_at: string; metrics: Record<string, unknown>
}

type Automation = {
  id: number; name: string; trigger_type: string; status: string; run_count: number; last_run: string
}

const CAMPAIGN_STATUS_COLORS: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  active: 'bg-primary/10 text-primary',
  paused: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
  completed: 'bg-green-500/10 text-green-600 dark:text-green-400',
}

export default function Communications() {
  const { data, loading, trigger } = useGetCommunications()
  const { data: generatedContent, loading: generating, trigger: generate } = useGenerateContent()

  const [contentType, setContentType] = useState<'email' | 'campaign' | 'sms' | 'social' | 'follow_up'>('email')
  const [audience, setAudience] = useState('')
  const [goal, setGoal] = useState('')
  const [tone, setTone] = useState('professional')
  const [context, setContext] = useState('')

  useEffect(() => { trigger({}) }, [])

  const commsData = data as {
    messages: Array<Record<string, unknown>>
    campaigns: Campaign[]
    automations: Automation[]
    channelStats: Array<Record<string, unknown>>
  } | undefined

  const handleGenerate = () => {
    generate({ contentType, audience, goal, tone, context })
  }

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-primary" /> Communications & Marketing
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">AI-powered messaging, campaigns, and automations</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => trigger({})}>
            <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Refresh
          </Button>
        </div>
      </div>

      <Tabs defaultValue="composer">
        <TabsList>
          <TabsTrigger value="composer">AI Composer</TabsTrigger>
          <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
          <TabsTrigger value="automations">Automations</TabsTrigger>
          <TabsTrigger value="messages">Message Log</TabsTrigger>
        </TabsList>

        {/* AI Content Composer */}
        <TabsContent value="composer" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-primary" /> AI Content Generator
                </CardTitle>
                <CardDescription className="text-xs">
                  Let NOVA generate professional marketing content from your business knowledge base
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-0">
                <div>
                  <Label className="text-xs">Content Type</Label>
                  <Select value={contentType} onValueChange={v => setContentType(v as typeof contentType)}>
                    <SelectTrigger className="h-9 mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="campaign">Email Campaign Sequence</SelectItem>
                      <SelectItem value="sms">SMS Message</SelectItem>
                      <SelectItem value="social">Social Media Posts</SelectItem>
                      <SelectItem value="follow_up">Follow-up Email</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Target Audience</Label>
                  <Input className="h-8 text-sm mt-1" placeholder="e.g. SMB owners in retail sector"
                    value={audience} onChange={e => setAudience(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">Goal / Objective</Label>
                  <Input className="h-8 text-sm mt-1" placeholder="e.g. Schedule a discovery call"
                    value={goal} onChange={e => setGoal(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">Tone</Label>
                  <Select value={tone} onValueChange={setTone}>
                    <SelectTrigger className="h-8 mt-1 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="professional">Professional</SelectItem>
                      <SelectItem value="friendly">Friendly & Casual</SelectItem>
                      <SelectItem value="authoritative">Authoritative</SelectItem>
                      <SelectItem value="empathetic">Empathetic</SelectItem>
                      <SelectItem value="urgent">Urgent & Direct</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Additional Context</Label>
                  <Textarea className="text-sm mt-1 min-h-20"
                    placeholder="Any specific details, offers, or constraints..."
                    value={context} onChange={e => setContext(e.target.value)} />
                </div>
                <Button className="w-full" onClick={handleGenerate} disabled={generating}>
                  {generating
                    ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> NOVA is writing...</>
                    : <><Wand2 className="w-4 h-4 mr-2" /> Generate Content</>
                  }
                </Button>
              </CardContent>
            </Card>

            {/* Output */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Mail className="w-4 h-4 text-primary" /> Generated Content
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                {!generatedContent && !generating && (
                  <div className="flex flex-col items-center justify-center h-64 text-center">
                    <Wand2 className="w-10 h-10 text-muted-foreground mb-3" />
                    <p className="text-sm text-muted-foreground">Content will appear here</p>
                    <p className="text-xs text-muted-foreground mt-1">Fill in the form and click Generate</p>
                  </div>
                )}
                {generating && (
                  <div className="space-y-3">
                    {[...Array(6)].map((_, i) => <Skeleton key={i} className={`h-4 ${i % 3 === 2 ? 'w-3/4' : 'w-full'}`} />)}
                  </div>
                )}
                {generatedContent && !generating && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs text-primary border-primary/30">
                        <Wand2 className="w-3 h-3 mr-1" /> NOVA Generated
                      </Badge>
                      <Button variant="ghost" size="sm" className="ml-auto h-7 text-xs">
                        <Send className="w-3 h-3 mr-1" /> Use This
                      </Button>
                    </div>
                    <ScrollArea className="h-[400px]">
                      <div className="whitespace-pre-wrap text-sm text-foreground leading-relaxed pr-3">
                        {String((generatedContent as { content: string }).content ?? '')}
                      </div>
                    </ScrollArea>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Campaigns */}
        <TabsContent value="campaigns" className="mt-4">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-muted-foreground">{(commsData?.campaigns ?? []).length} campaigns</p>
            <Button size="sm"><Plus className="w-4 h-4 mr-2" /> New Campaign</Button>
          </div>
          {loading ? (
            <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
          ) : (commsData?.campaigns ?? []).length === 0 ? (
            <div className="text-center py-16">
              <Mail className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No campaigns yet</p>
              <p className="text-xs text-muted-foreground">Use the AI Composer to generate your first campaign</p>
            </div>
          ) : (
            <div className="space-y-3">
              {(commsData?.campaigns ?? []).map((campaign) => (
                <Card key={campaign.id}>
                  <CardContent className="py-3 px-4">
                    <div className="flex items-center gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="font-semibold text-sm">{campaign.name}</p>
                          {campaign.ai_generated && (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-primary border-primary/30">
                              <Wand2 className="w-2.5 h-2.5 mr-0.5" /> AI
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">{campaign.subject}</p>
                      </div>
                      <Badge variant="secondary" className={cn('text-xs capitalize', CAMPAIGN_STATUS_COLORS[campaign.status])}>
                        {campaign.status}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Automations */}
        <TabsContent value="automations" className="mt-4">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-muted-foreground">{(commsData?.automations ?? []).length} automations</p>
            <Button size="sm"><Plus className="w-4 h-4 mr-2" /> New Automation</Button>
          </div>
          {loading ? (
            <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : (commsData?.automations ?? []).length === 0 ? (
            <div className="text-center py-16">
              <Zap className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No automations yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {(commsData?.automations ?? []).map((auto) => (
                <Card key={auto.id}>
                  <CardContent className="py-3 px-4">
                    <div className="flex items-center gap-4">
                      <div className={cn('p-2 rounded-lg shrink-0',
                        auto.status === 'active' ? 'bg-primary/10' : 'bg-muted')}>
                        <Zap className={cn('w-4 h-4', auto.status === 'active' ? 'text-primary' : 'text-muted-foreground')} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{auto.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Trigger: {auto.trigger_type?.replace('_', ' ')}
                          {auto.run_count > 0 ? ` · Ran ${auto.run_count}x` : ''}
                        </p>
                      </div>
                      <Badge variant={auto.status === 'active' ? 'default' : 'secondary'} className="capitalize">
                        {auto.status}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Message Log */}
        <TabsContent value="messages" className="mt-4">
          {(commsData?.messages ?? []).length === 0 ? (
            <div className="text-center py-16">
              <MessageSquare className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No messages logged yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {(commsData?.messages ?? []).map((msg) => (
                <Card key={String(msg['id'])}>
                  <CardContent className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-[10px] capitalize shrink-0">{String(msg['channel'])}</Badge>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{String(msg['subject'] ?? '(No subject)')}</p>
                        <p className="text-xs text-muted-foreground truncate">{String(msg['content'])}</p>
                      </div>
                      <Badge variant={msg['direction'] === 'outbound' ? 'default' : 'secondary'} className="text-[10px] capitalize">
                        {String(msg['direction'])}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
