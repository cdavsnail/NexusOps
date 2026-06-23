
type Params = {
  employeeId: number
  action: 'in' | 'out'
  notes?: string
}

export default async function clockAction(req: { params: Params; user: User }) {
  const { employeeId, action, notes } = req.params

  if (action === 'in') {
    const existing = await retoolDb.query(`
      SELECT id FROM time_entries WHERE employee_id = $1 AND clock_out IS NULL
    `, [employeeId])

    if (existing.data.length > 0) {
      throw new Error('Employee is already clocked in')
    }

    const result = await retoolDb.query(`
      INSERT INTO time_entries (employee_id, clock_in, notes) VALUES ($1, NOW(), $2) RETURNING *
    `, [employeeId, notes ?? null])
    return { action: 'clocked_in', entry: result.data[0] }
  } else {
    const notesValue = notes ?? null
    const result = await retoolDb.query(`
      UPDATE time_entries SET clock_out = NOW(), notes = COALESCE($1, notes)
      WHERE employee_id = $2 AND clock_out IS NULL
      RETURNING *
    `, [notesValue, employeeId])

    if (!result.data.length) {
      throw new Error('No active clock-in found for this employee')
    }
    return { action: 'clocked_out', entry: result.data[0] }
  }
}
