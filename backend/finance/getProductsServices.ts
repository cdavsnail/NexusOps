
export default async function getProductsServices(_req: { params: Record<string, never>; user: User }) {
  const [items, summary] = await Promise.all([
    retoolDb.query(`SELECT * FROM products_services ORDER BY type, name`),
    retoolDb.query(`
      SELECT 
        type,
        COUNT(*) AS count,
        AVG(price) AS avg_price,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_count
      FROM products_services GROUP BY type
    `),
  ])
  return { items: items.data, summary: summary.data }
}
