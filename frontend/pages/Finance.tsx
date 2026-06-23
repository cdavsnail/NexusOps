
import { useEffect, useState } from 'react'
import { DollarSign, FileText, CreditCard, AlertCircle, RefreshCw, Plus, CheckCircle, TrendingUp } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../lib/shadcn/dialog'
import { Label } from '../lib/shadcn/label'
import { Input } from '../lib/shadcn/input'
import { Textarea } from '../lib/shadcn/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../lib/shadcn/tabs'
import { Progress } from '../lib/shadcn/progress'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useGetFinanceData } from '../hooks/backend/finance'
import { useSaveInvoice } from '../hooks/backend/finance'
import { useGenerateInvoice } from '../hooks/backend/finance'
import { cn } from '../lib/shadcn/utils'

type Invoice = {
  id: number; invoice_number: string; status: string; issue_date: string; due_date: string
  total: number; amount_paid: number; notes: string; first_name: string; last_name: string; company: string
  items: Array<{ name: string; qty: number; price: number; total: number }>
}
type Collection = { id: number; invoice_number: string; amount_due: number; days_overdue: number; status: string; priority: string; ai_recommendation: string; first_name: string; last_name: string; company: string; next_action: string; next_action_date: string }
type Payroll = { id: number; employee_name: string; department: string; role: string; pay_period_start: string; pay_period_end: string; gross_pay: number; net_pay: number; status: string }
type AP = { id: number; vendor_name: string; bill_number: string; description: string; amount: number; due_date: string; status: string; category: string }
type Budget = { id: number; category: string; department: string; budgeted_amount: number; actual_amount: number; period: string; status: string }
type Revenue = { metric_date: string; total_revenue: number; mrr: number; target_revenue: number }

const STATUS_COLOR: Record<string, string> = {
  paid: 'bg-primary/10 text-primary border-primary/20',
  sent: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  overdue: 'bg-destructive/10 text-destructive border-destructive/20',
  draft: 'bg-muted text-muted-foreground',
  pending: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20',
  approved: 'bg-primary/10 text-primary',
  on_track: 'text-primary', over_budget: 'text-destructive', under_budget: 'text-yellow-600 dark:text-yellow-400',
}

export default function Finance() {
  const { data, loading, trigger } = useGetFinanceData()
  const { trigger: saveInvoice, loading: savingInvoice } = useSaveInvoice()
  useGenerateInvoice()
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false)
  const [newInvoice, setNewInvoice] = useState({ contact_id: '', status: 'draft', due_date: '', notes: '', items: [{ name: '', qty: 1, price: 0, total: 0 }] })

  useEffect(() => { trigger({}) }, [])

  const d = data as {
    invoices: Invoice[]; collections: Collection[]; payroll: Payroll[]
    ap: AP[]; budget: Budget[]; revenue: Revenue[]; invoiceSummary: Record<string, unknown>
  } | undefined

  const fmt = (n: unknown) => `$${Number(n ?? 0).toLocaleString()}`

  const handleSaveInvoice = async () => {
    const items = newInvoice.items.map(i => ({ ...i, total: i.qty * i.price }))
    await saveInvoice({ contact_id: Number(newInvoice.contact_id) || undefined, status: newInvoice.status, due_date: newInvoice.due_date, notes: newInvoice.notes, items })
    setInvoiceDialogOpen(false)
    trigger({})
  }

  return (
    <div className="p-6 space-y-5 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-primary" /> Finance & Billing
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Invoicing, collections, payroll, AP, and revenue</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => trigger({})}>
            <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Refresh
          </Button>
          <Button size="sm" onClick={() => setInvoiceDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" /> New Invoice
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Outstanding', value: fmt(d?.invoiceSummary?.['total_outstanding']), sub: 'sent invoices', icon: FileText, color: 'text-blue-500' },
          { label: 'Overdue', value: fmt(d?.invoiceSummary?.['total_overdue']), sub: 'past due', icon: AlertCircle, color: 'text-destructive' },
          { label: 'Collected (30d)', value: fmt(d?.invoiceSummary?.['collected_30d']), sub: 'payments received', icon: CheckCircle, color: 'text-primary' },
          { label: 'Total Billed', value: fmt(d?.invoiceSummary?.['total_billed']), sub: 'all invoices', icon: DollarSign, color: 'text-purple-500' },
        ].map(({ label, value, sub, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
                  <p className="text-2xl font-bold mt-0.5">{value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
                </div>
                <Icon className={cn('w-5 h-5', color)} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="invoices">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="invoices">Invoicing</TabsTrigger>
          <TabsTrigger value="collections">Collections</TabsTrigger>
          <TabsTrigger value="payroll">Payroll</TabsTrigger>
          <TabsTrigger value="ap">Accounts Payable</TabsTrigger>
          <TabsTrigger value="budget">Controlling</TabsTrigger>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
        </TabsList>

        {/* Invoices */}
        <TabsContent value="invoices" className="mt-4 space-y-2">
          {loading ? <Skeleton className="h-48" /> : (d?.invoices ?? []).map((inv) => (
            <Card key={inv.id} className="hover:border-primary/40 transition-colors">
              <CardContent className="py-3 px-4">
                <div className="flex items-center gap-4">
                  <div className="min-w-[90px]">
                    <p className="text-xs font-mono font-semibold text-primary">{inv.invoice_number}</p>
                    <p className="text-[10px] text-muted-foreground">{inv.issue_date?.slice(0, 10)}</p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{inv.first_name ? `${inv.first_name} ${inv.last_name ?? ''}` : '—'}</p>
                    <p className="text-xs text-muted-foreground truncate">{inv.company ?? inv.notes}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold">{fmt(inv.total)}</p>
                    <p className="text-[10px] text-muted-foreground">Due {inv.due_date?.slice(0, 10)}</p>
                  </div>
                  <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 capitalize shrink-0', STATUS_COLOR[inv.status])}>
                    {inv.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Collections */}
        <TabsContent value="collections" className="mt-4 space-y-3">
          {(d?.collections ?? []).map((col) => (
            <Card key={col.id} className={cn('border-l-4', col.priority === 'high' ? 'border-l-destructive' : 'border-l-yellow-500')}>
              <CardContent className="py-3 px-4">
                <div className="flex items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-sm">{col.first_name} {col.last_name} — {col.company}</p>
                      <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0', col.priority === 'high' ? 'text-destructive border-destructive/30' : 'text-yellow-600 dark:text-yellow-400')}>
                        {col.priority} priority
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">Invoice: {col.invoice_number} · {col.days_overdue} days overdue</p>
                    {col.ai_recommendation && (
                      <div className="p-2 rounded-md bg-primary/5 border border-primary/20">
                        <p className="text-[10px] text-primary font-semibold mb-0.5">AI RECOMMENDATION</p>
                        <p className="text-xs text-muted-foreground">{col.ai_recommendation}</p>
                      </div>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-lg font-bold text-destructive">{fmt(col.amount_due)}</p>
                    <p className="text-xs text-muted-foreground">Next: {col.next_action}</p>
                    <Button size="sm" variant="outline" className="mt-2 h-7 text-xs">Take Action</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Payroll */}
        <TabsContent value="payroll" className="mt-4 space-y-3">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-sm font-medium">Current Pay Period</p>
              <p className="text-xs text-muted-foreground">
                Total Gross: {fmt(d?.payroll?.reduce((s, p) => s + Number(p.gross_pay), 0))} · 
                Net: {fmt(d?.payroll?.reduce((s, p) => s + Number(p.net_pay), 0))}
              </p>
            </div>
            <Button size="sm"><CreditCard className="w-4 h-4 mr-2" /> Run Payroll</Button>
          </div>
          {(d?.payroll ?? []).map((pr) => (
            <Card key={pr.id}>
              <CardContent className="py-3 px-4">
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                    {pr.employee_name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{pr.employee_name}</p>
                    <p className="text-xs text-muted-foreground">{pr.department} · {pr.pay_period_start?.slice(0, 10)} to {pr.pay_period_end?.slice(0, 10)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-semibold">{fmt(pr.gross_pay)}</p>
                    <p className="text-[10px] text-muted-foreground">gross</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-bold text-primary">{fmt(pr.net_pay)}</p>
                    <p className="text-[10px] text-muted-foreground">net</p>
                  </div>
                  <Badge variant={pr.status === 'approved' ? 'default' : 'secondary'} className="capitalize text-xs">
                    {pr.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* AP */}
        <TabsContent value="ap" className="mt-4 space-y-2">
          <div className="text-sm text-muted-foreground mb-3">
            Total Due: <span className="font-semibold text-foreground">{fmt(d?.ap?.reduce((s, a) => s + Number(a.amount), 0))}</span>
          </div>
          {(d?.ap ?? []).map((bill) => (
            <Card key={bill.id} className={cn('hover:border-primary/40 transition-colors', bill.status === 'overdue' && 'border-destructive/40')}>
              <CardContent className="py-3 px-4">
                <div className="flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{bill.vendor_name}</p>
                    <p className="text-xs text-muted-foreground">{bill.description} · {bill.bill_number}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold">{fmt(bill.amount)}</p>
                    <p className="text-[10px] text-muted-foreground">Due {bill.due_date?.slice(0, 10)}</p>
                  </div>
                  <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 capitalize', STATUS_COLOR[bill.status])}>
                    {bill.status}
                  </Badge>
                  <Button size="sm" variant="outline" className="h-7 text-xs shrink-0">Pay</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Budget / Controlling */}
        <TabsContent value="budget" className="mt-4 space-y-3">
          {(d?.budget ?? []).map((item) => {
            const pct = Math.round((Number(item.actual_amount) / Number(item.budgeted_amount)) * 100)
            return (
              <Card key={item.id}>
                <CardContent className="py-3 px-4">
                  <div className="flex items-center gap-4 mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{item.category}</p>
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0">{item.department}</Badge>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-bold">{fmt(item.actual_amount)}</span>
                      <span className="text-xs text-muted-foreground"> / {fmt(item.budgeted_amount)}</span>
                    </div>
                    <span className={cn('text-xs font-semibold w-24 text-right capitalize', STATUS_COLOR[item.status])}>
                      {item.status.replace('_', ' ')}
                    </span>
                  </div>
                  <Progress value={Math.min(pct, 100)} className={cn('h-1.5', pct > 100 ? '[&>div]:bg-destructive' : pct > 85 ? '[&>div]:bg-yellow-500' : '')} />
                  <p className="text-[10px] text-muted-foreground mt-1">{pct}% of budget used</p>
                </CardContent>
              </Card>
            )
          })}
        </TabsContent>

        {/* Revenue */}
        <TabsContent value="revenue" className="mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" /> Revenue Trend (6 Months)
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={(d?.revenue ?? []).map(r => ({
                  month: new Date(r.metric_date).toLocaleString('en-US', { month: 'short' }),
                  Revenue: Math.round(Number(r.total_revenue)),
                  Target: Math.round(Number(r.target_revenue)),
                  MRR: Math.round(Number(r.mrr)),
                }))}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `$${(v / 1000).toFixed(0)}K`} />
                  <Tooltip formatter={v => `$${Number(v).toLocaleString()}`} />
                  <Area type="monotone" dataKey="Revenue" stroke="hsl(var(--chart-1))" fill="hsl(var(--chart-1))" fillOpacity={0.15} strokeWidth={2} />
                  <Area type="monotone" dataKey="Target" stroke="hsl(var(--chart-2))" fill="none" strokeDasharray="5 5" strokeWidth={1.5} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* New Invoice Dialog */}
      <Dialog open={invoiceDialogOpen} onOpenChange={setInvoiceDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Create Invoice</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={newInvoice.status} onValueChange={v => setNewInvoice(p => ({ ...p, status: v }))}>
                  <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="sent">Send Immediately</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Due Date</Label>
                <Input type="date" className="h-8 text-xs mt-1" value={newInvoice.due_date} onChange={e => setNewInvoice(p => ({ ...p, due_date: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Line Items</Label>
              {newInvoice.items.map((item, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 mt-1.5">
                  <Input className="col-span-6 h-7 text-xs" placeholder="Item name" value={item.name}
                    onChange={e => setNewInvoice(p => { const items = [...p.items]; items[i] = { ...items[i]!, name: e.target.value }; return { ...p, items } })} />
                  <Input type="number" className="col-span-2 h-7 text-xs" placeholder="Qty" value={item.qty}
                    onChange={e => setNewInvoice(p => { const items = [...p.items]; items[i] = { ...items[i]!, qty: Number(e.target.value), total: Number(e.target.value) * items[i]!.price }; return { ...p, items } })} />
                  <Input type="number" className="col-span-3 h-7 text-xs" placeholder="Price" value={item.price}
                    onChange={e => setNewInvoice(p => { const items = [...p.items]; items[i] = { ...items[i]!, price: Number(e.target.value), total: items[i]!.qty * Number(e.target.value) }; return { ...p, items } })} />
                  <div className="col-span-1 flex items-center justify-center text-xs font-bold text-muted-foreground">${item.total}</div>
                </div>
              ))}
              <Button variant="outline" size="sm" className="mt-2 h-7 text-xs w-full"
                onClick={() => setNewInvoice(p => ({ ...p, items: [...p.items, { name: '', qty: 1, price: 0, total: 0 }] }))}>
                + Add Line Item
              </Button>
            </div>
            <div>
              <Label className="text-xs">Notes</Label>
              <Textarea className="text-xs mt-1 min-h-12" value={newInvoice.notes} onChange={e => setNewInvoice(p => ({ ...p, notes: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInvoiceDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveInvoice} disabled={savingInvoice}>Create Invoice</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
