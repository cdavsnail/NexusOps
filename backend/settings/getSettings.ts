
export default async function getSettings(_req: { params: Record<string, never>; user: User }) {
  const [settings, profile] = await Promise.all([
    retoolDb.query(`SELECT * FROM system_settings ORDER BY category, key`),
    retoolDb.query(`SELECT * FROM business_profile LIMIT 1`),
  ])

  const grouped: Record<string, Record<string, unknown>> = {}
  for (const row of settings.data as Array<{ category: string; key: string; value: unknown; description: string }>) {
    if (!grouped[row.category]) grouped[row.category] = {}
    grouped[row.category]![row.key] = { value: row.value, description: row.description }
  }

  return { settings: grouped, profile: profile.data[0] ?? null }
}
