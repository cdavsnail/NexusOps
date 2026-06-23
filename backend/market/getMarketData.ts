
export default async function getMarketData(_req: { params: Record<string, never>; user: User }) {
  const [competitors, events, analysis] = await Promise.all([
    retoolDb.query(`SELECT * FROM competitors ORDER BY threat_level DESC, name`),
    retoolDb.query(`SELECT * FROM market_events ORDER BY created_at DESC LIMIT 20`),
    retoolDb.query(`
      SELECT 
        COUNT(*) FILTER (WHERE threat_level = 'high') AS high_threats,
        COUNT(*) FILTER (WHERE threat_level = 'medium') AS medium_threats,
        COUNT(*) FILTER (WHERE threat_level = 'low') AS low_threats
      FROM competitors
    `),
  ])

  const actionableEvents = await retoolDb.query(`
    SELECT COUNT(*) AS count FROM market_events WHERE action_required = true AND created_at > NOW() - INTERVAL '30 days'
  `)

  return {
    competitors: competitors.data,
    events: events.data,
    competitorSummary: analysis.data[0],
    actionableEvents: actionableEvents.data[0],
  }
}
