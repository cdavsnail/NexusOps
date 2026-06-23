
import { useEffect, useState } from 'react'
import { Package, Plus, RefreshCw, Tag, DollarSign, BarChart2 } from 'lucide-react'
import { Card, CardContent } from '../lib/shadcn/card'
import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Input } from '../lib/shadcn/input'
import { Label } from '../lib/shadcn/label'
import { Textarea } from '../lib/shadcn/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../lib/shadcn/select'
import { Skeleton } from '../lib/shadcn/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../lib/shadcn/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../lib/shadcn/tabs'
import { useGetProductsServices } from '../hooks/backend/finance'
import { useSaveProductService } from '../hooks/backend/finance'
import { cn } from '../lib/shadcn/utils'

type ProductService = {
  id: number; name: string; type: string; description: string; sku: string
  price: number; cost: number; unit: string; tax_rate: number; category: string; status: string
}

const BLANK = { name: '', type: 'service', description: '', sku: '', price: 0, cost: 0, unit: 'project', tax_rate: 0, category: '', status: 'active', tags: [] as string[] }

export default function ServicesProducts() {
  const { data, loading, trigger } = useGetProductsServices()
  const { trigger: save, loading: saving } = useSaveProductService()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editItem, setEditItem] = useState<Partial<ProductService> & typeof BLANK>(BLANK)

  useEffect(() => { trigger({}) }, [])

  const d = data as { items: ProductService[]; summary: Array<Record<string, unknown>> } | undefined
  const items = d?.items ?? []

  const handleSave = async () => {
    await save(editItem)
    setDialogOpen(false)
    trigger({})
  }

  const handleOpen = (item?: ProductService) => {
    setEditItem(item ? { ...item, tags: [] } : { ...BLANK })
    setDialogOpen(true)
  }

  const margin = (p: ProductService) => {
    if (!p.cost || !p.price) return '—'
    return `${Math.round(((p.price - p.cost) / p.price) * 100)}%`
  }

  const services = items.filter(i => i.type === 'service')
  const products = items.filter(i => i.type === 'product')

  return (
    <div className="p-6 space-y-5 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Package className="w-6 h-6 text-primary" /> Services & Products
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Your full catalog with pricing, margins, and SKUs</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => trigger({})}>
            <RefreshCw className={cn('w-4 h-4 mr-2', loading && 'animate-spin')} /> Refresh
          </Button>
          <Button size="sm" onClick={() => handleOpen()}>
            <Plus className="w-4 h-4 mr-2" /> Add Item
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Services', value: services.length, icon: BarChart2, color: 'text-blue-500' },
          { label: 'Total Products', value: products.length, icon: Package, color: 'text-purple-500' },
          { label: 'Avg Service Price', value: services.length ? `$${Math.round(services.reduce((s, i) => s + Number(i.price), 0) / services.length).toLocaleString()}` : '—', icon: DollarSign, color: 'text-primary' },
          { label: 'Active Items', value: items.filter(i => i.status === 'active').length, icon: Tag, color: 'text-green-500' },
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

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All ({items.length})</TabsTrigger>
          <TabsTrigger value="services">Services ({services.length})</TabsTrigger>
          <TabsTrigger value="products">Products ({products.length})</TabsTrigger>
        </TabsList>

        {(['all', 'services', 'products'] as const).map(tab => (
          <TabsContent key={tab} value={tab} className="mt-4">
            {loading ? (
              <div className="space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(tab === 'all' ? items : tab === 'services' ? services : products).map((item) => (
                  <Card key={item.id} className="hover:border-primary/40 cursor-pointer transition-colors" onClick={() => handleOpen(item)}>
                    <CardContent className="py-3 px-4">
                      <div className="flex items-start gap-3">
                        <div className={cn('p-2 rounded-lg shrink-0',
                          item.type === 'service' ? 'bg-blue-500/10' : 'bg-purple-500/10')}>
                          {item.type === 'service'
                            ? <BarChart2 className="w-4 h-4 text-blue-500" />
                            : <Package className="w-4 h-4 text-purple-500" />
                          }
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <p className="font-semibold text-sm truncate">{item.name}</p>
                            {item.sku && <span className="text-[10px] font-mono text-muted-foreground">{item.sku}</span>}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">{item.description}</p>
                          <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                            <span className="text-xs font-bold text-primary">${Number(item.price).toLocaleString()}/{item.unit}</span>
                            <span className="text-[10px] text-muted-foreground">Cost: ${Number(item.cost).toLocaleString()}</span>
                            <span className="text-[10px] text-primary font-medium">Margin: {margin(item)}</span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {item.category && <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{item.category}</Badge>}
                          <Badge variant={item.status === 'active' ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0 capitalize">{item.status}</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editItem.id ? 'Edit Item' : 'Add Service / Product'}</DialogTitle></DialogHeader>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Name *</Label>
                <Input className="h-8 text-sm mt-1" value={editItem.name} onChange={e => setEditItem(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Type</Label>
                <Select value={editItem.type} onValueChange={v => setEditItem(p => ({ ...p, type: v }))}>
                  <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="service">Service</SelectItem>
                    <SelectItem value="product">Product</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-xs">Description</Label>
              <Textarea className="text-xs mt-1 min-h-14" value={editItem.description} onChange={e => setEditItem(p => ({ ...p, description: e.target.value }))} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">SKU</Label>
                <Input className="h-8 text-xs mt-1" placeholder="SVC-001" value={editItem.sku} onChange={e => setEditItem(p => ({ ...p, sku: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Price ($)</Label>
                <Input type="number" className="h-8 text-xs mt-1" value={editItem.price} onChange={e => setEditItem(p => ({ ...p, price: Number(e.target.value) }))} />
              </div>
              <div>
                <Label className="text-xs">Cost ($)</Label>
                <Input type="number" className="h-8 text-xs mt-1" value={editItem.cost} onChange={e => setEditItem(p => ({ ...p, cost: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Unit</Label>
                <Input className="h-8 text-xs mt-1" placeholder="project, month..." value={editItem.unit} onChange={e => setEditItem(p => ({ ...p, unit: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Category</Label>
                <Input className="h-8 text-xs mt-1" value={editItem.category} onChange={e => setEditItem(p => ({ ...p, category: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={editItem.status} onValueChange={v => setEditItem(p => ({ ...p, status: v }))}>
                  <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="discontinued">Discontinued</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {editItem.price > 0 && editItem.cost > 0 && (
              <div className="p-2.5 rounded-lg bg-primary/5 border border-primary/20">
                <p className="text-xs text-muted-foreground">
                  Gross Margin: <span className="font-bold text-primary">{margin(editItem as ProductService)}</span> ·
                  Profit per unit: <span className="font-bold">${(Number(editItem.price) - Number(editItem.cost)).toLocaleString()}</span>
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!editItem.name || saving}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
