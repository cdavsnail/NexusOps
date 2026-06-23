
type Params = {
  agentId: number
  message: string
  sessionId: string
}

export default async function chatWithAgent(req: { params: Params; user: User }) {
  const { agentId, message, sessionId } = req.params

  const agentResult = await retoolDb.query<{
    name: string; role: string; personality: string; system_prompt: string;
    model: string; temperature: number; knowledge_access: string[]
  }>(`SELECT * FROM ai_agents WHERE id = $1`, [agentId])

  if (!agentResult.data.length) throw new Error('Agent not found')
  const agent = agentResult.data[0]!

  // Get conversation history
  const historyResult = await retoolDb.query<{ role: string; content: string }>(`
    SELECT role, content FROM ai_conversations
    WHERE agent_id = $1 AND session_id = $2
    ORDER BY created_at ASC LIMIT 20
  `, [agentId, sessionId])

  // Build conversation context
  const historyText = historyResult.data
    .map((m) => `${m.role === 'user' ? 'Human' : agent.name}: ${m.content}`)
    .join('\n')

  const fullInstruction = historyText
    ? `${historyText}\nHuman: ${message}\n${agent.name}:`
    : `Human: ${message}\n${agent.name}:`

  // Store user message
  await retoolDb.query(`
    INSERT INTO ai_conversations (agent_id, session_id, role, content) VALUES ($1,$2,'user',$3)
  `, [agentId, sessionId, message])

  const result = await anthropic.text.generate({
    model: agent.model as 'claude-sonnet-4-6' | 'claude-haiku-4-5-20251001',
    systemMessage: `${agent.system_prompt}\n\nPersonality: ${agent.personality}\nRole: ${agent.role}`,
    instruction: fullInstruction,
    temperature: Number(agent.temperature),
  })

  const response = result.data.queryData.data

  // Store agent response
  await retoolDb.query(`
    INSERT INTO ai_conversations (agent_id, session_id, role, content) VALUES ($1,$2,'assistant',$3)
  `, [agentId, sessionId, response])

  return { agentName: agent.name, response, sessionId, timestamp: new Date().toISOString() }
}
