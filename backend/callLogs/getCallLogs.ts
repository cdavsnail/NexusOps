
type Params = {
  limit?: number | string | null
  contactId?: number | string | null
}

export default async function getCallLogs(req: { params: Params; user: User }) {
  const limit = req.params.limit ? Number(req.params.limit) : 50
  const contactId = req.params.contactId ? Number(req.params.contactId) : null

  if (contactId) {
    const result = await retoolDb.query(`
      SELECT cl.*, c.first_name, c.last_name, c.company, c.email
      FROM call_logs cl LEFT JOIN contacts c ON c.id = cl.contact_id
      WHERE cl.contact_id = $1
      ORDER BY cl.created_at DESC LIMIT $2
    `, [contactId, limit])
    return { logs: result.data, stats: null }
  }

  const [logs, stats] = await Promise.all([
    retoolDb.query(`
      SELECT cl.*, c.first_name, c.last_name, c.company, c.email
      FROM call_logs cl LEFT JOIN contacts c ON c.id = cl.contact_id
      ORDER BY cl.created_at DESC LIMIT $1
    `, [limit]),
    retoolDb.query(`
      SELECT 
        COUNT(*) AS total,
        COUNT(*) FILTER (WHERE direction = 'inbound') AS inbound,
        COUNT(*) FILTER (WHERE direction = 'outbound') AS outbound,
        AVG(duration_seconds) AS avg_duration,
        COUNT(*) FILTER (WHERE sentiment = 'positive') AS positive,
        COUNT(*) FILTER (WHERE sentiment = 'negative') AS negative
      FROM call_logs WHERE created_at > NOW() - INTERVAL '30 days'
    `)
  ])

  return { logs: logs.data, stats: stats.data[0] }
}
