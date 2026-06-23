
export default async function getAgents(_req: { params: Record<string, never>; user: User }) {
  const agents = await retoolDb.query(`
    SELECT a.*,
      (SELECT COUNT(*) FROM kernel_logs kl WHERE kl.agent_id = a.id) AS total_inquiries,
      (SELECT AVG(response_time_ms) FROM kernel_logs kl WHERE kl.agent_id = a.id) AS avg_response_ms,
      (SELECT COUNT(*) FROM kernel_logs kl WHERE kl.agent_id = a.id AND kl.created_at > NOW() - INTERVAL '24 hours') AS inquiries_24h
    FROM ai_agents a ORDER BY a.name
  `)

  return agents.data
}
