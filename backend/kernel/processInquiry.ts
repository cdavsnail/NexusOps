
type Params = {
  agentId: number
  agentName: string
  inquiry: string
  sessionId: string
}

export default async function processInquiry(req: { params: Params; user: User }) {
  const { agentId, agentName, inquiry, sessionId } = req.params
  const startTime = Date.now()

  // Step 1: Kernel classifies inquiry and retrieves relevant knowledge
  const classifyResult = await anthropic.text.generate({
    model: 'claude-haiku-4-5-20251001',
    systemMessage: 'You are a knowledge routing kernel. Classify what knowledge categories are needed and return JSON only.',
    instruction: `An AI agent named "${agentName}" has this inquiry: "${inquiry}"

Return JSON: { "categories": ["category1", "category2"], "visibility_needed": "public|private|all", "priority": "low|medium|high" }
Categories can be: business_rules, process, public_info, competitive, hr, technical, sops`,
    temperature: 0.1,
  })

  let categories: string[] = []
  let visibilityNeeded = 'all'
  try {
    const jsonText = classifyResult.data.queryData.data
    const match = jsonText.match(/\{[\s\S]*\}/)
    if (match?.[0]) {
      const parsed = JSON.parse(match[0]) as { categories?: string[]; visibility_needed?: string }
      categories = parsed.categories ?? []
      visibilityNeeded = parsed.visibility_needed ?? 'all'
    }
  } catch {
    categories = []
  }

  // Step 2: Retrieve relevant knowledge from database
  const knowledgeQuery = categories.length > 0
    ? `SELECT title, content, category, visibility FROM knowledge_items 
       WHERE (category = ANY($1) OR $1 = '{}') 
       AND (visibility = 'public' OR $2 = 'all' OR visibility = $2)
       ORDER BY importance_score DESC LIMIT 8`
    : `SELECT title, content, category, visibility FROM knowledge_items 
       ORDER BY importance_score DESC LIMIT 5`

  const knowledgeResult = await retoolDb.query(knowledgeQuery, 
    categories.length > 0 ? [categories, visibilityNeeded] : []
  )

  const sopResult = await retoolDb.query(`
    SELECT title, content FROM sops WHERE status = 'active' ORDER BY updated_at DESC LIMIT 3
  `)

  // Step 3: Orchestrator generates response
  const knowledgeContext = knowledgeResult.data
    .map((k: Record<string, unknown>) => `[${k['category']}] ${k['title']}: ${k['content']}`)
    .join('\n\n')

  const sopContext = sopResult.data
    .map((s: Record<string, unknown>) => `SOP: ${s['title']}: ${s['content']}`)
    .join('\n\n')

  const orchestratorResult = await anthropic.text.generate({
    model: 'claude-sonnet-4-6',
    systemMessage: `You are the Orchestrator — the central intelligence that routes answers from the business knowledge base to AI agents. Be precise, factual, and cite which knowledge source informed your answer.`,
    instruction: `AI Agent "${agentName}" is asking: "${inquiry}"

RETRIEVED KNOWLEDGE BASE:
${knowledgeContext}

ACTIVE SOPs:
${sopContext}

Provide a clear, actionable answer to the agent's inquiry based on the knowledge base. Format: direct answer first, then supporting context, then any relevant SOP references.`,
    temperature: 0.2,
  })

  const response = orchestratorResult.data.queryData.data
  const responseTime = Date.now() - startTime

  // Step 4: Log to kernel logs
  await retoolDb.query(`
    INSERT INTO kernel_logs (session_id, agent_id, inquiry_type, inquiry_text, knowledge_retrieved, orchestrator_response, response_time_ms, status)
    VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, 'completed')
  `, [
    sessionId, agentId, categories.join(','), inquiry,
    JSON.stringify(knowledgeResult.data.map((k: Record<string, unknown>) => k['title'])),
    response, responseTime
  ])

  return {
    sessionId,
    agentName,
    inquiry,
    knowledgeRetrieved: knowledgeResult.data,
    response,
    responseTimeMs: responseTime,
    categoriesMatched: categories,
    timestamp: new Date().toISOString(),
  }
}
