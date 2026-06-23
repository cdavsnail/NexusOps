
type Params = {
  id?: number
  title: string
  category: string
  department: string
  content: string
  steps: Array<{ step: number; title: string; description: string; owner: string }>
  version: string
  status: string
  owner: string
  frequency: string
  tags: string[]
}

export default async function saveSop(req: { params: Params; user: User }) {
  const { id, title, category, department, content, steps, version, status, owner, frequency, tags } = req.params

  if (id) {
    const result = await retoolDb.query(`
      UPDATE sops SET title=$1, category=$2, department=$3, content=$4, steps=$5::jsonb,
      version=$6, status=$7, owner=$8, frequency=$9, tags=$10::jsonb, updated_at=NOW()
      WHERE id=$11 RETURNING *
    `, [title, category, department, content, JSON.stringify(steps), version, status, owner, frequency, JSON.stringify(tags), id])
    return result.data[0]
  } else {
    const result = await retoolDb.query(`
      INSERT INTO sops (title, category, department, content, steps, version, status, owner, frequency, tags)
      VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10::jsonb) RETURNING *
    `, [title, category, department, content, JSON.stringify(steps), version, status, owner, frequency, JSON.stringify(tags)])
    return result.data[0]
  }
}
