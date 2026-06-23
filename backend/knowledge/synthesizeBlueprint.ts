
type Params = {
  focusArea?: string
}

export default async function synthesizeBlueprint(req: { params: Params; user: User }) {
  const { focusArea = 'comprehensive' } = req.params

  const [profile, items, sops] = await Promise.all([
    retoolDb.query(`SELECT * FROM business_profile LIMIT 1`),
    retoolDb.query(`SELECT category, title, content, importance_score FROM knowledge_items ORDER BY importance_score DESC`),
    retoolDb.query(`SELECT title, category, department, content FROM sops WHERE status = 'active'`),
  ])

  const context = `
BUSINESS PROFILE:
${JSON.stringify(profile.data[0], null, 2)}

KNOWLEDGE ITEMS:
${items.data.map((i: Record<string, unknown>) => `[${i['category']}] ${i['title']}: ${i['content']}`).join('\n')}

ACTIVE SOPs:
${sops.data.map((s: Record<string, unknown>) => `[${s['department']}] ${s['title']}: ${s['content']}`).join('\n')}
`

  const result = await anthropic.text.generate({
    model: 'claude-sonnet-4-6',
    systemMessage: `You are a strategic business analyst AI. Synthesize the provided business information into a comprehensive, structured business blueprint. Output valid JSON only.`,
    instruction: `Based on this business data, generate a ${focusArea} business blueprint in JSON format with these sections:
    
${context}

Return a JSON object with:
{
  "executive_summary": "2-3 paragraph summary",
  "business_model": { "revenue_streams": [], "cost_structure": [], "value_proposition": "" },
  "operational_framework": { "core_processes": [], "key_departments": [], "workflow_overview": "" },
  "ai_operating_rules": [{ "rule": "", "rationale": "", "applies_to": [] }],
  "public_information": { "company_overview": "", "services": [], "differentiators": [] },
  "private_information": { "pricing": "", "margins": "", "strategic_priorities": [] },
  "growth_opportunities": [],
  "risk_factors": [],
  "recommended_sops": [{ "title": "", "priority": "", "department": "" }]
}`,
    temperature: 0.3,
  })

  const text = result.data.queryData.data
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (!jsonMatch?.[0]) {
    throw new Error('Failed to parse blueprint JSON')
  }

  const blueprint = JSON.parse(jsonMatch[0])
  return { blueprint, generatedAt: new Date().toISOString(), focusArea }
}
