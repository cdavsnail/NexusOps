
export default async function analyzeMarket(_req: { params: Record<string, never>; user: User }) {
  const [competitors, events, profile, deals] = await Promise.all([
    retoolDb.query(`SELECT * FROM competitors ORDER BY threat_level DESC`),
    retoolDb.query(`SELECT * FROM market_events ORDER BY created_at DESC LIMIT 10`),
    retoolDb.query(`SELECT business_name, industry, mission FROM business_profile LIMIT 1`),
    retoolDb.query(`SELECT SUM(value) AS pipeline, COUNT(*) AS total FROM deals WHERE stage NOT IN ('closed_lost')`),
  ])

  const biz = profile.data[0] as Record<string, unknown> | undefined

  const result = await anthropic.text.generate({
    model: 'claude-sonnet-4-6',
    systemMessage: 'You are a strategic market intelligence AI. Provide actionable competitive intelligence and market insights.',
    instruction: `Analyze the competitive landscape and market conditions for ${biz?.['business_name']} (${biz?.['industry']}):

COMPETITORS:
${(competitors.data as Array<Record<string, unknown>>).map(c => 
  `- ${c['name']} [${c['threat_level']} threat]: Strengths: ${JSON.stringify(c['strengths'])}, Position: ${c['market_position']}`
).join('\n')}

RECENT MARKET EVENTS:
${(events.data as Array<Record<string, unknown>>).map(e => 
  `- [${e['impact']}] ${e['title']}: ${e['summary']}`
).join('\n')}

Return JSON:
{
  "executive_summary": "Strategic overview (2 paragraphs)",
  "immediate_threats": [{"threat": "", "source": "", "action": "", "urgency": "high|medium|low"}],
  "opportunities": [{"opportunity": "", "rationale": "", "priority": "high|medium|low"}],
  "positioning_recommendations": ["recommendation1", "recommendation2"],
  "competitive_advantages": ["advantage1", "advantage2"],
  "market_score": 1-10
}`,
    temperature: 0.3,
  })

  const text = result.data.queryData.data
  const match = text.match(/\{[\s\S]*\}/)
  if (!match?.[0]) throw new Error('Failed to parse market analysis')
  return { analysis: JSON.parse(match[0]), generatedAt: new Date().toISOString() }
}
