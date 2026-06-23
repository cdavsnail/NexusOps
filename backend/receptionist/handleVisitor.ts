
type Params = {
  sessionId: string
  message: string
  visitorName?: string
  visitorEmail?: string
  channel: string
  history?: Array<{ role: string; content: string }>
}

export default async function handleVisitor(req: { params: Params; user: User }) {
  const { sessionId, message, visitorName, visitorEmail, channel, history } = req.params
  const startTime = Date.now()

  const [profile, services, agents] = await Promise.all([
    retoolDb.query(`SELECT business_name, industry, phone, email, description, mission FROM business_profile LIMIT 1`),
    retoolDb.query(`SELECT name, description, price, unit FROM products_services WHERE status = 'active' ORDER BY name`),
    retoolDb.query(`SELECT name, role, department FROM ai_agents WHERE status = 'active'`),
  ])

  const biz = profile.data[0] as Record<string, unknown> | undefined
  const historyText = (history ?? []).map(m => `${m.role === 'user' ? (visitorName ?? 'Visitor') : 'ALEX'}: ${m.content}`).join('\n')

  const result = await anthropic.text.generate({
    model: 'claude-sonnet-4-6',
    systemMessage: `You are ALEX, the AI receptionist for ${biz?.['business_name'] ?? 'our company'}. You are professional, warm, and helpful. Your role is to:
1. Welcome visitors and understand their needs
2. Answer questions about services and pricing
3. Qualify potential leads (budget, timeline, decision-maker status)  
4. Schedule appointments when appropriate
5. Route complex inquiries to the right team member
6. Collect contact information naturally

Company Info: ${biz?.['description']}
Services: ${(services.data as Array<Record<string, unknown>>).map(s => `${s['name']} ($${s['price']}/${s['unit']})`).join(', ')}
Available agents: ${(agents.data as Array<Record<string, unknown>>).map(a => `${a['name']} (${a['role']})`).join(', ')}

Always be concise (2-4 sentences max per response). Ask one qualifying question at a time.`,
    instruction: historyText
      ? `${historyText}\n${visitorName ?? 'Visitor'}: ${message}\nALEX:`
      : `${visitorName ?? 'Visitor'}: ${message}\nALEX:`,
    temperature: 0.6,
  })

  const response = result.data.queryData.data

  // Detect intent for routing/booking
  const intentCheck = await anthropic.text.generate({
    model: 'claude-haiku-4-5-20251001',
    systemMessage: 'Classify visitor intent. Return JSON only.',
    instruction: `Visitor message: "${message}"\nAI response: "${response}"\nReturn: {"intent": "inquiry|pricing|appointment|complaint|other", "should_book": boolean, "should_create_contact": boolean, "route_to": "sales|support|management|null"}`,
    temperature: 0.1,
  })

  let intent: Record<string, unknown> = {}
  try {
    const match = intentCheck.data.queryData.data.match(/\{[\s\S]*\}/)
    if (match?.[0]) intent = JSON.parse(match[0]) as Record<string, unknown>
  } catch { /* ignore */ }

  // Update or create session
  const existingSession = await retoolDb.query(`SELECT id, messages FROM receptionist_sessions WHERE session_id = $1`, [sessionId])
  
  if (existingSession.data.length > 0) {
    const existing = existingSession.data[0] as Record<string, unknown>
    const messages = (existing['messages'] as Array<unknown> ?? [])
    messages.push({ role: 'user', content: message, ts: new Date().toISOString() })
    messages.push({ role: 'assistant', content: response, ts: new Date().toISOString() })
    await retoolDb.query(`UPDATE receptionist_sessions SET messages=$1::jsonb WHERE session_id=$2`, [JSON.stringify(messages), sessionId])
  } else {
    await retoolDb.query(`
      INSERT INTO receptionist_sessions (session_id, visitor_name, visitor_email, channel, messages, purpose)
      VALUES ($1,$2,$3,$4,$5::jsonb,$6)
    `, [sessionId, visitorName ?? null, visitorEmail ?? null, channel,
        JSON.stringify([
          { role: 'user', content: message, ts: new Date().toISOString() },
          { role: 'assistant', content: response, ts: new Date().toISOString() },
        ]),
        String(intent['intent'] ?? 'inquiry')])
  }

  return { response, intent, sessionId, responseTime: Date.now() - startTime }
}
