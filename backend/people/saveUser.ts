
type Params = {
  id?: number
  name: string
  email: string
  role: string
  department: string
  permissions: Record<string, boolean>
  status: string
}

export default async function saveUser(req: { params: Params; user: User }) {
  const { id, name, email, role, department, permissions, status } = req.params

  if (id) {
    const result = await retoolDb.query(`
      UPDATE system_users SET name=$1, email=$2, role=$3, department=$4, permissions=$5::jsonb, status=$6
      WHERE id=$7 RETURNING *
    `, [name, email, role, department, JSON.stringify(permissions), status, id])
    return result.data[0]
  } else {
    const result = await retoolDb.query(`
      INSERT INTO system_users (name, email, role, department, permissions, status)
      VALUES ($1,$2,$3,$4,$5::jsonb,$6) RETURNING *
    `, [name, email, role, department, JSON.stringify(permissions), status])
    return result.data[0]
  }
}
