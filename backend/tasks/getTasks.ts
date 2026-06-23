
type Params = {
  status?: string
  priority?: string
  assignee?: string
  department?: string
}

export default async function getTasks(req: { params: Params; user: User }) {
  const { status, priority, assignee, department } = req.params

  const conditions: string[] = []
  const values: unknown[] = []
  let i = 1

  if (status && status !== 'all') { conditions.push(`status = $${i++}`); values.push(status) }
  if (priority && priority !== 'all') { conditions.push(`priority = $${i++}`); values.push(priority) }
  if (assignee) { conditions.push(`assignee ILIKE $${i++}`); values.push(`%${assignee}%`) }
  if (department) { conditions.push(`department = $${i++}`); values.push(department) }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

  const result = await retoolDb.query(`
    SELECT * FROM tasks ${where} ORDER BY 
      CASE priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
      due_date ASC NULLS LAST, created_at DESC
  `, values)

  return result.data
}
