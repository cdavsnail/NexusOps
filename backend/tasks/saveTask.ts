
type Params = {
  id?: number
  title: string
  description?: string
  status: string
  priority: string
  assignee?: string
  department?: string
  due_date?: string
  tags?: string[]
}

export default async function saveTask(req: { params: Params; user: User }) {
  const { id, title, description, status, priority, assignee, department, due_date, tags } = req.params

  if (id) {
    const result = await retoolDb.query(`
      UPDATE tasks SET title=$1, description=$2, status=$3, priority=$4, assignee=$5,
      department=$6, due_date=$7, tags=$8::jsonb, 
      completed_at = CASE WHEN $3 = 'done' THEN NOW() ELSE NULL END,
      updated_at=NOW()
      WHERE id=$9 RETURNING *
    `, [title, description ?? null, status, priority, assignee ?? null, department ?? null,
        due_date ?? null, JSON.stringify(tags ?? []), id])
    return result.data[0]
  } else {
    const result = await retoolDb.query(`
      INSERT INTO tasks (title, description, status, priority, assignee, department, due_date, tags, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9) RETURNING *
    `, [title, description ?? null, status, priority, assignee ?? null, department ?? null,
        due_date ?? null, JSON.stringify(tags ?? []), req.user.email ?? 'system'])
    return result.data[0]
  }
}
