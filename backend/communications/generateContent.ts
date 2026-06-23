
type Params = {
  contentType: 'email' | 'campaign' | 'sms' | 'social' | 'follow_up'
  audience?: string
  goal?: string
  tone?: string
  context?: string
}

export default async function generateContent(req: { params: Params; user: User }) {
  const { contentType, audience, goal, tone, context } = req.params

  const [profile, publicItems] = await Promise.all([
    retoolDb.query(`SELECT business_name, industry, mission, description FROM business_profile LIMIT 1`),
    retoolDb.query(`SELECT title, content FROM knowledge_items WHERE visibility = 'public' LIMIT 5`),
  ])

  const biz = profile.data[0] as Record<string, string> | undefined
  const bizContext = biz
    ? `Business: ${biz['business_name'] ?? ''} | Industry: ${biz['industry'] ?? ''} | Mission: ${biz['mission'] ?? ''}`
    : ''

  const typeInstructions: Record<string, string> = {
    email: 'Write a professional email with subject line, greeting, 2-3 body paragraphs, and CTA.',
    campaign: 'Create a complete email campaign sequence: 3 emails spaced over 2 weeks.',
    sms: 'Write a short SMS message (160 chars max) with a clear CTA.',
    social: 'Create 3 social media posts for LinkedIn, Twitter, and Instagram.',
    follow_up: 'Write a warm follow-up email that is concise and adds value.',
  }

  const result = await anthropic.text.generate({
    model: 'claude-sonnet-4-6',
    systemMessage: `You are NOVA, an expert marketing AI. Create compelling, conversion-focused content. Always be professional and on-brand. ${bizContext}`,
    instruction: `Create ${contentType} content.
${typeInstructions[contentType] ?? ''}
${audience ? `Target Audience: ${audience}` : ''}
${goal ? `Goal: ${goal}` : ''}
${tone ? `Tone: ${tone}` : 'Tone: Professional and friendly'}
${context ? `Additional Context: ${context}` : ''}

Public Company Info:
${publicItems.data.map((i: Record<string, unknown>) => `- ${i['title']}: ${i['content']}`).join('\n')}

Format your response clearly with labeled sections.`,
    temperature: 0.7,
  })

  return {
    contentType,
    content: result.data.queryData.data,
    generatedAt: new Date().toISOString(),
  }
}
