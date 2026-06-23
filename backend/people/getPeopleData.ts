
export default async function getPeopleData(_req: { params: Record<string, never>; user: User }) {
  const [employees, users, reviews, onboarding, payrollSummary] = await Promise.all([
    retoolDb.query(`
      SELECT e.*,
        (SELECT COUNT(*) FROM time_entries te WHERE te.employee_id = e.id AND te.clock_out IS NULL) AS clocked_in
      FROM employees e WHERE e.status = 'active' ORDER BY e.name
    `),
    retoolDb.query(`SELECT * FROM system_users ORDER BY role, name`),
    retoolDb.query(`
      SELECT pr.*, e.name AS employee_name, e.department
      FROM performance_reviews pr JOIN employees e ON e.id = pr.employee_id
      ORDER BY pr.created_at DESC
    `),
    retoolDb.query(`SELECT * FROM onboarding_workflows ORDER BY created_at DESC`),
    retoolDb.query(`
      SELECT 
        COUNT(DISTINCT employee_id) AS employees_paid,
        SUM(gross_pay) AS total_gross,
        SUM(net_pay) AS total_net,
        MAX(pay_period_end) AS last_payroll
      FROM payroll_records WHERE status = 'approved'
    `),
  ])

  return {
    employees: employees.data,
    users: users.data,
    reviews: reviews.data,
    onboarding: onboarding.data,
    payrollSummary: payrollSummary.data[0],
  }
}
