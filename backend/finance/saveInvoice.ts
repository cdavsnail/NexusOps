
type InvoiceItem = { name: string; qty: number; price: number; total: number }

type Params = {
  id?: number
  contact_id?: number
  deal_id?: number
  status?: string
  due_date?: string
  notes?: string
  terms?: string
  items?: InvoiceItem[]
}

export default async function saveInvoice(req: { params: Params; user: User }) {
  const { id, contact_id, deal_id, status, due_date, notes, terms, items } = req.params

  if (id) {
    const subtotal = (items ?? []).reduce((s, i) => s + Number(i.total), 0)
    const tax_amount = Math.round(subtotal * 0.08 * 100) / 100
    const total = subtotal + tax_amount

    const result = await retoolDb.query(`
      UPDATE invoices SET
        contact_id=$1, deal_id=$2, status=$3, due_date=$4,
        notes=$5, terms=$6, items=$7::jsonb,
        subtotal=$8, tax_amount=$9, total=$10,
        updated_at=NOW()
      WHERE id=$11 RETURNING *
    `, [contact_id ?? null, deal_id ?? null, status ?? 'draft', due_date ?? null,
        notes ?? null, terms ?? null, JSON.stringify(items ?? []),
        subtotal, tax_amount, total, id])
    return result.data[0]
  } else {
    const numResult = await retoolDb.query(`
      SELECT 'INV-' || to_char(NOW(), 'YYYY') || '-' || LPAD(COALESCE(MAX(id)+1,1)::text,3,'0') AS num FROM invoices
    `)
    const invoice_number = String((numResult.data[0] as Record<string, unknown>)?.['num'] ?? `INV-${Date.now()}`)
    const subtotal = (items ?? []).reduce((s, i) => s + Number(i.total), 0)
    const tax_amount = Math.round(subtotal * 0.08 * 100) / 100
    const total = subtotal + tax_amount

    const result = await retoolDb.query(`
      INSERT INTO invoices (invoice_number, contact_id, deal_id, status, due_date, notes, terms, items, subtotal, tax_amount, total, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12) RETURNING *
    `, [invoice_number, contact_id ?? null, deal_id ?? null, status ?? 'draft',
        due_date ?? null, notes ?? null, terms ?? null, JSON.stringify(items ?? []),
        subtotal, tax_amount, total, req.user.email ?? 'system'])
    return result.data[0]
  }
}
