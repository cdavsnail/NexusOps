
type Params = {
  limit?: number
  agentId?: number
}

export default async function getKernelLogs(req: { params: Params; user: User }) {
  const { limit = 50, agentId } = req.params

  const logs = agentId
    ? await retoolDb.query(`
        SELECT kl.*, a.name AS agent_name, a.role AS agent_role
        FROM kernel_logs kl LEFT JOIN ai_agents a ON a.id = kl.agent_id
        WHERE kl.agent_id = $1
        ORDER BY kl.created_at DESC LIMIT $2
      `, [agentId, limit])
    : await retoolDb.query(`
        SELECT kl.*, a.name AS agent_name, a.role AS agent_role
        FROM kernel_logs kl LEFT JOIN ai_agents a ON a.id = kl.agent_id
        ORDER BY kl.created_at DESC LIMIT $1
      `, [limit])

  const stats = await retoolDb.query(`
    SELECT 
      COUNT(*) AS total_inquiries,
      AVG(response_time_ms) AS avg_response_ms,
      COUNT(DISTINCT session_id) AS sessions,
      COUNT(DISTINCT agent_id) AS active_agents
    FROM kernel_logs
    WHERE created_at > NOW() - INTERVAL '24 hours'
  `)

  return { logs: logs.data, stats: stats.data[0] }
}
