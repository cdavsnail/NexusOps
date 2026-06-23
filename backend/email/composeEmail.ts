
type Params = {
  to: string
  subject?: string
  context: string
  tone?: string
  contactId?: number
  threadId?: number
}

export default async function composeEmail(req: { params: Params; user: User }) {
  const { to, subject, context, tone, contactId } = req.params

  let contactInfo = ''
  if (contactId) {
    const contact = await retoolDb.query(`SELECT * FROM contacts WHERE id = $1`, [contactId])
    const c = contact.data[0] as Record<string, unknown> | undefined
    if (c) contactInfo = `Recipient: ${c['first_name']} ${c['last_name']}, ${c['role']} at ${c['company']}`
  }

  const profile = await retoolDb.query(`SELECT business_name, email FROM business_profile LIMIT 1`)
  const biz = profile.data[0] as Record<string, unknown> | undefined

  const result = await anthropic.text.generate({
    model: 'claude-sonnet-4-6',
    systemMessage: `You are a professional email composition AI for ${biz?.['business_name']}. Write clear, concise, professional emails.`,
    instruction: `Compose an email:
To: ${to}
${contactInfo}
Context/Purpose: ${context}
Tone: ${tone ?? 'professional'}
${subject ? `Subject hint: ${subject}` : ''}

Return JSON:
{
  "subject": "Compelling subject line",
  "body": "Full email body with proper greeting and closing",
  "suggested_follow_up": "Follow-up action recommendation",
  "schedule_send": null
}`,
    temperature: 0.5,
  })

  const text = result.data.queryData.data
  const match = text.match(/\{[\s\S]*\}/)
  if (!match?.[0]) throw new Error('Failed to parse email JSON')
  return JSON.parse(match[0])
}
