
type Params = {
  contactId: number
  dealId?: number
  context?: string
}

export default async function generateInvoice(req: { params: Params; user: User }) {
  const { contactId, dealId, context } = req.params

  const [contact, deal, products, profile] = await Promise.all([
    retoolDb.query(`SELECT * FROM contacts WHERE id = $1`, [contactId]),
    dealId ? retoolDb.query(`SELECT * FROM deals WHERE id = $1`, [dealId]) : Promise.resolve({ data: [] }),
    retoolDb.query(`SELECT * FROM products_services WHERE status = 'active' ORDER BY name`),
    retoolDb.query(`SELECT business_name, email, phone FROM business_profile LIMIT 1`),
  ])

  const dealData = deal.data[0] as Record<string, unknown> | undefined
  const contactData = contact.data[0] as Record<string, unknown> | undefined

  const result = await anthropic.text.generate({
    model: 'claude-sonnet-4-6',
    systemMessage: 'You are a professional invoice and billing AI. Generate accurate invoice line items based on context. Return JSON only.',
    instruction: `Generate invoice items for:
Contact: ${contactData?.['first_name']} ${contactData?.['last_name']} - ${contactData?.['company']}
Deal: ${dealData?.['title'] ?? 'N/A'} - $${dealData?.['value'] ?? 0}
Context: ${context ?? 'Standard service engagement'}

Available services:
${(products.data as Array<Record<string, unknown>>).map(p => `- ${p['name']}: $${p['price']}/${p['unit']}`).join('\n')}

Return JSON: {
  "items": [{"name": "", "qty": 1, "price": 0, "total": 0}],
  "notes": "Professional invoice notes",
  "terms": "Payment due within 30 days",
  "cover_note": "Brief professional note to client"
}`,
    temperature: 0.3,
  })

  const text = result.data.queryData.data
  const match = text.match(/\{[\s\S]*\}/)
  if (!match?.[0]) throw new Error('Failed to parse invoice JSON')
  return JSON.parse(match[0])
}
