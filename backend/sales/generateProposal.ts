
type Params = {
  contactId: number
  dealId?: number
  proposalType: 'proposal' | 'bid' | 'quote'
  context?: string
  requirements?: string
}

export default async function generateProposal(req: { params: Params; user: User }) {
  const { contactId, dealId, proposalType, context, requirements } = req.params

  const [contact, deal, products, knowledgeItems, profile] = await Promise.all([
    retoolDb.query(`SELECT * FROM contacts WHERE id = $1`, [contactId]),
    dealId ? retoolDb.query(`SELECT * FROM deals WHERE id = $1`, [dealId]) : Promise.resolve({ data: [] }),
    retoolDb.query(`SELECT * FROM products_services WHERE status = 'active'`),
    retoolDb.query(`SELECT title, content FROM knowledge_items WHERE visibility = 'public' AND importance_score >= 7`),
    retoolDb.query(`SELECT business_name, industry, mission, description FROM business_profile LIMIT 1`),
  ])

  const contactData = contact.data[0] as Record<string, unknown> | undefined
  const dealData = deal.data[0] as Record<string, unknown> | undefined
  const bizData = profile.data[0] as Record<string, unknown> | undefined

  const result = await anthropic.text.generate({
    model: 'claude-sonnet-4-6',
    systemMessage: `You are an expert business development AI creating professional proposals for ${bizData?.['business_name'] ?? 'our company'}. Generate compelling, detailed proposals that win business.`,
    instruction: `Create a ${proposalType} for:

Client: ${contactData?.['first_name']} ${contactData?.['last_name']}, ${contactData?.['role']} at ${contactData?.['company']}
Deal Value: $${dealData?.['value'] ?? 'TBD'}
Type: ${proposalType}
${context ? `Context: ${context}` : ''}
${requirements ? `Requirements: ${requirements}` : ''}

Our Services:
${(products.data as Array<Record<string, unknown>>).map(p => `- ${p['name']}: $${p['price']}/${p['unit']}`).join('\n')}

Company Differentiators:
${(knowledgeItems.data as Array<Record<string, unknown>>).map(k => `- ${k['title']}: ${k['content']}`).join('\n')}

Return JSON:
{
  "cover_letter": "Professional, personalized cover letter (3 paragraphs)",
  "scope_of_work": "Detailed scope with numbered phases",
  "items": [{"name": "", "description": "", "qty": 1, "price": 0, "total": 0}],
  "timeline": "Project timeline description",
  "why_us": "Why choose us section",
  "terms": "Payment and contract terms",
  "subtotal": 0,
  "total": 0
}`,
    temperature: 0.4,
  })

  const text = result.data.queryData.data
  const match = text.match(/\{[\s\S]*\}/)
  if (!match?.[0]) throw new Error('Failed to parse proposal JSON')
  const parsed = JSON.parse(match[0]) as Record<string, unknown>

  // Auto-save the proposal
  const numResult = await retoolDb.query(`SELECT COALESCE(MAX(id)+1,1) AS next_id FROM proposals`)
  const nextId = (numResult.data[0] as Record<string, unknown>)?.['next_id'] ?? 1
  const propNumber = `PROP-${new Date().getFullYear()}-${String(nextId).padStart(3, '0')}`

  const savedResult = await retoolDb.query(`
    INSERT INTO proposals (title, proposal_number, contact_id, deal_id, status, type, items, 
      subtotal, total, cover_letter, scope_of_work, terms, ai_generated, created_by)
    VALUES ($1,$2,$3,$4,'draft',$5,$6::jsonb,$7,$8,$9,$10,$11,true,$12) RETURNING *
  `, [
    `${proposalType.charAt(0).toUpperCase() + proposalType.slice(1)} for ${contactData?.['company']}`,
    propNumber, contactId, dealId ?? null, proposalType,
    JSON.stringify(parsed['items'] ?? []),
    parsed['subtotal'] ?? 0, parsed['total'] ?? 0,
    parsed['cover_letter'] ?? '', parsed['scope_of_work'] ?? '',
    parsed['terms'] ?? 'Net 30', req.user.email ?? 'system',
  ])

  return { proposal: savedResult.data[0], content: parsed }
}
