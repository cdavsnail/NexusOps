
type Params = {
  employeeId?: number | string | null
  startDate?: string | null
  endDate?: string | null
}

export default async function getTimeData(req: { params: Params; user: User }) {
  const employeeId = req.params.employeeId ? Number(req.params.employeeId) : null
  const startDate = req.params.startDate ?? null
  const endDate = req.params.endDate ?? null

  const start = startDate ?? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const end = endDate ?? new Date().toISOString()

  const employees = await retoolDb.query(
    `SELECT * FROM employees WHERE status = 'active' ORDER BY name`
  )

  const entries = employeeId
    ? await retoolDb.query(
        `SELECT te.*, e.name AS employee_name, e.department, e.hourly_rate
         FROM time_entries te JOIN employees e ON e.id = te.employee_id
         WHERE te.employee_id = $1 AND te.clock_in >= $2 AND te.clock_in <= $3
         ORDER BY te.clock_in DESC`,
        [employeeId, start, end]
      )
    : await retoolDb.query(
        `SELECT te.*, e.name AS employee_name, e.department, e.hourly_rate
         FROM time_entries te JOIN employees e ON e.id = te.employee_id
         WHERE te.clock_in >= $1 AND te.clock_in <= $2
         ORDER BY te.clock_in DESC`,
        [start, end]
      )

  const activeNow = await retoolDb.query(
    `SELECT te.*, e.name AS employee_name, e.department, e.role
     FROM time_entries te JOIN employees e ON e.id = te.employee_id
     WHERE te.clock_out IS NULL`
  )

  return {
    employees: employees.data,
    entries: entries.data,
    activeNow: activeNow.data,
  }
}
