
import { useEffect, useState } from 'react'
import { Settings as SettingsIcon, Building2, Bot, Bell, Link, Shield, RefreshCw, Save, Check } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Input } from '../lib/shadcn/input'
import { Label } from '../lib/shadcn/label'
import { Textarea } from '../lib/shadcn/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Switch } from '../lib/shadcn/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../lib/shadcn/tabs'
import { Separator } from '../lib/shadcn/separator'
import { useGetSettings } from '../hooks/backend/settings'
import { useUpdateSettings } from '../hooks/backend/settings'
import { cn } from '../lib/shadcn/utils'

type SettingsData = {
  settings: Record<string, Record<string, { value: unknown; description: string }>>
  profile: {
    business_name: string; industry: string; description: string; mission: string
    vision: string; website: string; phone: string; email: string; employee_count: number; revenue_range: string
  } | null
}

const INTEGRATIONS = [
  { key: 'google_calendar', label: 'Google Calendar', description: 'Sync appointments with Google Calendar', icon: '📅' },
  { key: 'stripe', label: 'Stripe Payments', description: 'Process payments and subscriptions', icon: '💳' },
  { key: 'quickbooks', label: 'QuickBooks', description: 'Accounting and financial management', icon: '📊' },
  { key: 'slack', label: 'Slack', description: 'Team notifications and alerts', icon: '💬' },
  { key: 'zapier', label: 'Zapier', description: 'Connect to 5000+ apps', icon: '⚡' },
  { key: 'twilio', label: 'Twilio', description: 'SMS and voice communications', icon: '📱' },
]

export default function Settings() {
  const { data, loading, trigger } = useGetSettings()
  const { trigger: updateSettings, loading: saving } = useUpdateSettings()
  const [saved, setSaved] = useState(false)

  const [profile, setProfile] = useState({
    business_name: '', industry: '', description: '', mission: '',
    vision: '', website: '', phone: '', email: '',
  })

  const [aiSettings, setAiSettings] = useState({
    default_model: 'claude-sonnet-4-6',
    kernel_enabled: true,
    auto_summarize_calls: true,
    knowledge_auto_sync: true,
  })

  const [notifications, setNotifications] = useState({
    email_alerts: true,
    slack_webhook: '',
  })

  const [security, setSecurity] = useState({
    mfa_required: true,
    session_timeout_minutes: '480',
  })

  useEffect(() => { trigger({}) }, [])

  useEffect(() => {
    if (!data) return
    const d = data as SettingsData
    if (d.profile) {
      setProfile({
        business_name: d.profile.business_name ?? '',
        industry: d.profile.industry ?? '',
        description: d.profile.description ?? '',
        mission: d.profile.mission ?? '',
        vision: d.profile.vision ?? '',
        website: d.profile.website ?? '',
        phone: d.profile.phone ?? '',
        email: d.profile.email ?? '',
      })
    }
    const s = d.settings ?? {}
    if (s['ai']) {
      setAiSettings({
        default_model: String(s['ai']?.['default_model']?.value ?? 'claude-sonnet-4-6'),
        kernel_enabled: Boolean(s['ai']?.['kernel_enabled']?.value ?? true),
        auto_summarize_calls: Boolean(s['ai']?.['auto_summarize_calls']?.value ?? true),
        knowledge_auto_sync: Boolean(s['ai']?.['knowledge_auto_sync']?.value ?? true),
      })
    }
    if (s['notifications']) {
      setNotifications({
        email_alerts: Boolean(s['notifications']?.['email_alerts']?.value ?? true),
        slack_webhook: String(s['notifications']?.['slack_webhook']?.value ?? ''),
      })
    }
    if (s['security']) {
      setSecurity({
        mfa_required: Boolean(s['security']?.['mfa_required']?.value ?? true),
        session_timeout_minutes: String(s['security']?.['session_timeout_minutes']?.value ?? '480'),
      })
    }
  }, [data])

  const handleSave = async (section: string) => {
    if (section === 'profile') {
      await updateSettings({ profile })
    } else if (section === 'ai') {
      await updateSettings({
        settings: [
          { category: 'ai', key: 'default_model', value: aiSettings.default_model },
          { category: 'ai', key: 'kernel_enabled', value: aiSettings.kernel_enabled },
          { category: 'ai', key: 'auto_summarize_calls', value: aiSettings.auto_summarize_calls },
          { category: 'ai', key: 'knowledge_auto_sync', value: aiSettings.knowledge_auto_sync },
        ]
      })
    } else if (section === 'notifications') {
      await updateSettings({
        settings: [
          { category: 'notifications', key: 'email_alerts', value: notifications.email_alerts },
          { category: 'notifications', key: 'slack_webhook', value: notifications.slack_webhook || null },
        ]
      })
    } else if (section === 'security') {
      await updateSettings({
        settings: [
          { category: 'security', key: 'mfa_required', value: security.mfa_required },
          { category: 'security', key: 'session_timeout_minutes', value: Number(security.session_timeout_minutes) },
        ]
      })
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    trigger({})
  }

  const SaveBtn = ({ section }: { section: string }) => (
    <Button size="sm" onClick={() => handleSave(section)} disabled={saving} className="gap-1.5">
      {saved ? <><Check className="w-3.5 h-3.5" /> Saved</> : <><Save className="w-3.5 h-3.5" /> Save Changes</>}
    </Button>
  )

  return (
    <div className="p-6 space-y-6 max-w-[900px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <SettingsIcon className="w-6 h-6 text-primary" /> Settings
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">System configuration and customizations</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => trigger({})}>
          <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Reload
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-40" />)}</div>
      ) : (
        <Tabs defaultValue="business">
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="business"><Building2 className="w-3.5 h-3.5 mr-1.5" />Business</TabsTrigger>
            <TabsTrigger value="ai"><Bot className="w-3.5 h-3.5 mr-1.5" />AI & Agents</TabsTrigger>
            <TabsTrigger value="notifications"><Bell className="w-3.5 h-3.5 mr-1.5" />Notifications</TabsTrigger>
            <TabsTrigger value="integrations"><Link className="w-3.5 h-3.5 mr-1.5" />Integrations</TabsTrigger>
            <TabsTrigger value="security"><Shield className="w-3.5 h-3.5 mr-1.5" />Security</TabsTrigger>
          </TabsList>

          {/* Business Profile */}
          <TabsContent value="business" className="mt-4 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Business Profile</CardTitle>
                <CardDescription className="text-xs">Core business information used across the system</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-0">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Business Name</Label>
                    <Input className="h-8 text-sm mt-1" value={profile.business_name}
                      onChange={e => setProfile(p => ({ ...p, business_name: e.target.value }))} />
                  </div>
                  <div>
                    <Label className="text-xs">Industry</Label>
                    <Input className="h-8 text-sm mt-1" value={profile.industry}
                      onChange={e => setProfile(p => ({ ...p, industry: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <Label className="text-xs">Business Description</Label>
                  <Textarea className="text-sm mt-1 min-h-16" value={profile.description}
                    onChange={e => setProfile(p => ({ ...p, description: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Mission Statement</Label>
                  <Textarea className="text-sm mt-1 min-h-12" value={profile.mission}
                    onChange={e => setProfile(p => ({ ...p, mission: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Vision</Label>
                  <Input className="h-8 text-sm mt-1" value={profile.vision}
                    onChange={e => setProfile(p => ({ ...p, vision: e.target.value }))} />
                </div>
                <Separator />
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs">Website</Label>
                    <Input className="h-8 text-xs mt-1" value={profile.website}
                      onChange={e => setProfile(p => ({ ...p, website: e.target.value }))} />
                  </div>
                  <div>
                    <Label className="text-xs">Phone</Label>
                    <Input className="h-8 text-xs mt-1" value={profile.phone}
                      onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} />
                  </div>
                  <div>
                    <Label className="text-xs">Email</Label>
                    <Input className="h-8 text-xs mt-1" value={profile.email}
                      onChange={e => setProfile(p => ({ ...p, email: e.target.value }))} />
                  </div>
                </div>
                <div className="flex justify-end">
                  <SaveBtn section="profile" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI & Agents */}
          <TabsContent value="ai" className="mt-4 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">AI Configuration</CardTitle>
                <CardDescription className="text-xs">Configure the AI models, kernel, and agent defaults</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-0">
                <div>
                  <Label className="text-xs">Default AI Model</Label>
                  <Select value={aiSettings.default_model} onValueChange={v => setAiSettings(p => ({ ...p, default_model: v }))}>
                    <SelectTrigger className="h-9 mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="claude-sonnet-4-6">Claude Sonnet — Best balance of speed & quality</SelectItem>
                      <SelectItem value="claude-haiku-4-5-20251001">Claude Haiku — Fastest, cost-efficient</SelectItem>
                      <SelectItem value="claude-opus-4-6">Claude Opus — Most capable, complex reasoning</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                {[
                  { key: 'kernel_enabled', label: 'Kernel Runtime', desc: 'Gate all AI agent inquiries through the kernel routing system' },
                  { key: 'auto_summarize_calls', label: 'Auto-Summarize Calls', desc: 'AI generates summaries for all logged calls automatically' },
                  { key: 'knowledge_auto_sync', label: 'Knowledge Auto-Sync', desc: 'Automatically sync and update knowledge sources' },
                ].map(({ key, label, desc }) => (
                  <div key={key} className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium">{label}</p>
                      <p className="text-xs text-muted-foreground">{desc}</p>
                    </div>
                    <Switch
                      checked={Boolean(aiSettings[key as keyof typeof aiSettings])}
                      onCheckedChange={v => setAiSettings(p => ({ ...p, [key]: v }))}
                    />
                  </div>
                ))}

                <div className="flex justify-end">
                  <SaveBtn section="ai" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications */}
          <TabsContent value="notifications" className="mt-4 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Notification Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-0">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Email Alerts</p>
                    <p className="text-xs text-muted-foreground">Receive system alerts and notifications via email</p>
                  </div>
                  <Switch
                    checked={notifications.email_alerts}
                    onCheckedChange={v => setNotifications(p => ({ ...p, email_alerts: v }))}
                  />
                </div>
                <Separator />
                <div>
                  <Label className="text-xs">Slack Webhook URL</Label>
                  <Input className="h-8 text-xs mt-1" placeholder="https://hooks.slack.com/services/..."
                    value={notifications.slack_webhook}
                    onChange={e => setNotifications(p => ({ ...p, slack_webhook: e.target.value }))} />
                  <p className="text-xs text-muted-foreground mt-1">Optional: receive alerts in Slack</p>
                </div>
                <div className="flex justify-end">
                  <SaveBtn section="notifications" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Integrations */}
          <TabsContent value="integrations" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {INTEGRATIONS.map((integration) => {
                const settingsData = data as SettingsData | undefined
                const connected = Boolean(settingsData?.settings?.['integrations']?.[integration.key]?.value)
                return (
                  <Card key={integration.key}>
                    <CardContent className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center text-xl">
                          {integration.icon}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-sm">{integration.label}</p>
                            {connected && (
                              <Badge variant="default" className="text-[10px] px-1.5 py-0">Connected</Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{integration.description}</p>
                        </div>
                        <Button variant={connected ? 'outline' : 'default'} size="sm" className="h-8 text-xs shrink-0">
                          {connected ? 'Disconnect' : 'Connect'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </TabsContent>

          {/* Security */}
          <TabsContent value="security" className="mt-4 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Security Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-0">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Multi-Factor Authentication</p>
                    <p className="text-xs text-muted-foreground">Require MFA for all user accounts</p>
                  </div>
                  <Switch
                    checked={security.mfa_required}
                    onCheckedChange={v => setSecurity(p => ({ ...p, mfa_required: v }))}
                  />
                </div>
                <Separator />
                <div>
                  <Label className="text-xs">Session Timeout (minutes)</Label>
                  <Select value={security.session_timeout_minutes}
                    onValueChange={v => setSecurity(p => ({ ...p, session_timeout_minutes: v }))}>
                    <SelectTrigger className="h-8 mt-1 w-48 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="60">1 hour</SelectItem>
                      <SelectItem value="240">4 hours</SelectItem>
                      <SelectItem value="480">8 hours (recommended)</SelectItem>
                      <SelectItem value="1440">24 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Separator />
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="text-xs font-semibold mb-2">Compliance & Replication</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    This system is designed for easy replication across SMB environments. Export all settings, 
                    agent configurations, knowledge base, and SOPs to create a template for rapid deployment 
                    in new business contexts.
                  </p>
                  <Button variant="outline" size="sm" className="mt-3 text-xs h-7">
                    Export System Template
                  </Button>
                </div>
                <div className="flex justify-end">
                  <SaveBtn section="security" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
