
export default async function getCommunications(_req: { params: Record<string, never>; user: User }) {
  const [messages, campaigns, automations] = await Promise.all([
    retoolDb.query(`
      SELECT m.*, c.first_name, c.last_name, c.company, c.email
      FROM messages m LEFT JOIN contacts c ON c.id = m.contact_id
      ORDER BY m.created_at DESC LIMIT 50
    `),
    retoolDb.query(`SELECT * FROM campaigns ORDER BY updated_at DESC`),
    retoolDb.query(`SELECT * FROM automations ORDER BY created_at DESC`),
  ])

  const channelStats = await retoolDb.query(`
    SELECT channel, COUNT(*) AS count, 
      COUNT(*) FILTER (WHERE direction='outbound') AS sent,
      COUNT(*) FILTER (WHERE direction='inbound') AS received
    FROM messages WHERE created_at > NOW() - INTERVAL '30 days'
    GROUP BY channel
  `)

  return {
    messages: messages.data,
    campaigns: campaigns.data,
    automations: automations.data,
    channelStats: channelStats.data,
  }
}
