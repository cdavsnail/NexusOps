
export default async function getReceptionistData(_req: { params: Record<string, never>; user: User }) {
  const [sessions, stats] = await Promise.all([
    retoolDb.query(`SELECT * FROM receptionist_sessions ORDER BY created_at DESC LIMIT 30`),
    retoolDb.query(`
      SELECT 
        COUNT(*) AS total_sessions,
        COUNT(*) FILTER (WHERE appointment_booked = true) AS appointments_booked,
        COUNT(*) FILTER (WHERE contact_created = true) AS contacts_created,
        COUNT(*) FILTER (WHERE channel = 'web') AS web_sessions,
        AVG(duration_seconds) AS avg_duration
      FROM receptionist_sessions WHERE created_at > NOW() - INTERVAL '30 days'
    `),
  ])
  return { sessions: sessions.data, stats: stats.data[0] }
}
