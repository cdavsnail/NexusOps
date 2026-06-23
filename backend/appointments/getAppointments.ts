
type Params = {
  startDate?: string
  endDate?: string
}

export default async function getAppointments(req: { params: Params; user: User }) {
  const { startDate, endDate } = req.params

  if (startDate && endDate) {
    const result = await retoolDb.query(`
      SELECT * FROM appointments 
      WHERE start_time >= $1 AND start_time <= $2
      ORDER BY start_time ASC
    `, [startDate, endDate])
    return result.data
  }

  const result = await retoolDb.query(`
    SELECT * FROM appointments 
    WHERE start_time >= NOW() - INTERVAL '7 days'
    ORDER BY start_time ASC
  `)
  return result.data
}
