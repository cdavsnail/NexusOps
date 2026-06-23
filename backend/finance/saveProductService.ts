
type Params = {
  id?: number
  name: string
  type: string
  description?: string
  sku?: string
  price: number
  cost?: number
  unit?: string
  tax_rate?: number
  category?: string
  status?: string
  tags?: string[]
}

export default async function saveProductService(req: { params: Params; user: User }) {
  const { id, name, type, description, sku, price, cost, unit, tax_rate, category, status, tags } = req.params

  if (id) {
    const result = await retoolDb.query(`
      UPDATE products_services SET name=$1, type=$2, description=$3, sku=$4, price=$5,
      cost=$6, unit=$7, tax_rate=$8, category=$9, status=$10, tags=$11::jsonb, updated_at=NOW()
      WHERE id=$12 RETURNING *
    `, [name, type, description ?? null, sku ?? null, price, cost ?? 0, unit ?? 'each',
        tax_rate ?? 0, category ?? null, status ?? 'active', JSON.stringify(tags ?? []), id])
    return result.data[0]
  } else {
    const result = await retoolDb.query(`
      INSERT INTO products_services (name, type, description, sku, price, cost, unit, tax_rate, category, status, tags)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb) RETURNING *
    `, [name, type, description ?? null, sku ?? null, price, cost ?? 0, unit ?? 'each',
        tax_rate ?? 0, category ?? null, status ?? 'active', JSON.stringify(tags ?? [])])
    return result.data[0]
  }
}
