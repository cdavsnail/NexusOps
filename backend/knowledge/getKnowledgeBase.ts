
export default async function getKnowledgeBase(_req: { params: Record<string, never>; user: User }) {
  const [profile, sources, items, sops] = await Promise.all([
    retoolDb.query(`SELECT * FROM business_profile LIMIT 1`),
    retoolDb.query(`SELECT * FROM knowledge_sources ORDER BY priority DESC, created_at DESC`),
    retoolDb.query(`SELECT * FROM knowledge_items ORDER BY importance_score DESC, created_at DESC`),
    retoolDb.query(`SELECT * FROM sops ORDER BY status, updated_at DESC`),
  ])

  return {
    profile: profile.data[0] ?? null,
    sources: sources.data,
    items: items.data,
    sops: sops.data,
  }
}
