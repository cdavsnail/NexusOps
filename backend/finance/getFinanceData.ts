
export default async function getFinanceData(_req: { params: Record<string, never>; user: User }) {
  const [invoices, collections, payroll, vendors, ap, budget, revenue] = await Promise.all([
    retoolDb.query(`
      SELECT i.*, c.first_name, c.last_name, c.company
      FROM invoices i LEFT JOIN contacts c ON c.id = i.contact_id
      ORDER BY i.created_at DESC
    `),
    retoolDb.query(`
      SELECT col.*, i.invoice_number, c.first_name, c.last_name, c.company
      FROM collections col
      LEFT JOIN invoices i ON i.id = col.invoice_id
      LEFT JOIN contacts c ON c.id = col.contact_id
      ORDER BY col.days_overdue DESC
    `),
    retoolDb.query(`
      SELECT pr.*, e.name AS employee_name, e.department, e.role
      FROM payroll_records pr JOIN employees e ON e.id = pr.employee_id
      ORDER BY pr.pay_period_end DESC
    `),
    retoolDb.query(`SELECT * FROM vendors ORDER BY name`),
    retoolDb.query(`
      SELECT ap.*, v.name AS vendor_name
      FROM accounts_payable ap LEFT JOIN vendors v ON v.id = ap.vendor_id
      ORDER BY ap.due_date ASC
    `),
    retoolDb.query(`SELECT * FROM budget_items ORDER BY category`),
    retoolDb.query(`SELECT * FROM revenue_metrics ORDER BY metric_date ASC`),
  ])

  const invoiceSummary = await retoolDb.query(`
    SELECT 
      COUNT(*) AS total,
      COALESCE(SUM(total), 0) AS total_billed,
      COALESCE(SUM(total) FILTER (WHERE status = 'paid'), 0) AS total_paid,
      COALESCE(SUM(total) FILTER (WHERE status = 'overdue'), 0) AS total_overdue,
      COALESCE(SUM(total) FILTER (WHERE status = 'sent'), 0) AS total_outstanding
    FROM invoices
  `)

  return {
    invoices: invoices.data,
    collections: collections.data,
    payroll: payroll.data,
    vendors: vendors.data,
    ap: ap.data,
    budget: budget.data,
    revenue: revenue.data,
    invoiceSummary: invoiceSummary.data[0],
  }
}
