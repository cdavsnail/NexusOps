
type Params = {
  id?: number
  first_name: string
  last_name?: string
  email?: string
  phone?: string
  company?: string
  role?: string
  status: string
  source?: string
  tags?: string[]
  notes?: string
}

export default async function saveContact(req: { params: Params; user: User }) {
  const { id, first_name, last_name, email, phone, company, role, status, source, tags, notes } = req.params

  if (id) {
    const result = await retoolDb.query(`
      UPDATE contacts SET first_name=$1, last_name=$2, email=$3, phone=$4, company=$5, role=$6,
      status=$7, source=$8, tags=$9::jsonb, notes=$10, updated_at=NOW()
      WHERE id=$11 RETURNING *
    `, [first_name, last_name ?? null, email ?? null, phone ?? null, company ?? null,
        role ?? null, status, source ?? null, JSON.stringify(tags ?? []), notes ?? null, id])
    return result.data[0]
  } else {
    const result = await retoolDb.query(`
      INSERT INTO contacts (first_name, last_name, email, phone, company, role, status, source, tags, notes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10) RETURNING *
    `, [first_name, last_name ?? null, email ?? null, phone ?? null, company ?? null,
        role ?? null, status, source ?? null, JSON.stringify(tags ?? []), notes ?? null])
    return result.data[0]
  }
}
