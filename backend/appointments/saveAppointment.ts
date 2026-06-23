
type Params = {
  id?: number
  title: string
  description?: string
  start_time: string
  end_time: string
  attendees: string[]
  location?: string
  meeting_type: string
  status: string
  notes?: string
}

export default async function saveAppointment(req: { params: Params; user: User }) {
  const { id, title, description, start_time, end_time, attendees, location, meeting_type, status, notes } = req.params

  if (id) {
    const result = await retoolDb.query(`
      UPDATE appointments SET title=$1, description=$2, start_time=$3, end_time=$4,
      attendees=$5::jsonb, location=$6, meeting_type=$7, status=$8, notes=$9, updated_at=NOW()
      WHERE id=$10 RETURNING *
    `, [title, description ?? null, start_time, end_time, JSON.stringify(attendees),
        location ?? null, meeting_type, status, notes ?? null, id])
    return result.data[0]
  } else {
    const result = await retoolDb.query(`
      INSERT INTO appointments (title, description, start_time, end_time, attendees, location, meeting_type, status, notes, created_by)
      VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10) RETURNING *
    `, [title, description ?? null, start_time, end_time, JSON.stringify(attendees),
        location ?? null, meeting_type, status, notes ?? null, req.user.email ?? 'system'])
    return result.data[0]
  }
}
