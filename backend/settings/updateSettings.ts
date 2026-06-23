
type Params = {
  settings?: Array<{ category: string; key: string; value: unknown }>
  profile?: {
    business_name?: string
    industry?: string
    description?: string
    mission?: string
    vision?: string
    website?: string
    phone?: string
    email?: string
  }
}

export default async function updateSettings(req: { params: Params; user: User }) {
  const { settings, profile } = req.params

  if (settings && settings.length > 0) {
    for (const setting of settings) {
      await retoolDb.query(`
        INSERT INTO system_settings (category, key, value, updated_at)
        VALUES ($1, $2, $3::jsonb, NOW())
        ON CONFLICT (category, key) DO UPDATE SET value = $3::jsonb, updated_at = NOW()
      `, [setting.category, setting.key, JSON.stringify(setting.value)])
    }
  }

  if (profile) {
    const existing = await retoolDb.query(`SELECT id FROM business_profile LIMIT 1`)
    if (existing.data.length === 0) {
      return { success: true, updatedAt: new Date().toISOString() }
    }

    const profileId = (existing.data[0] as { id: number })['id']

    // Update each field individually to avoid dynamic SQL
    if (profile.business_name !== undefined) {
      await retoolDb.query(`UPDATE business_profile SET business_name=$1, updated_at=NOW() WHERE id=$2`, [profile.business_name, profileId])
    }
    if (profile.industry !== undefined) {
      await retoolDb.query(`UPDATE business_profile SET industry=$1, updated_at=NOW() WHERE id=$2`, [profile.industry, profileId])
    }
    if (profile.description !== undefined) {
      await retoolDb.query(`UPDATE business_profile SET description=$1, updated_at=NOW() WHERE id=$2`, [profile.description, profileId])
    }
    if (profile.mission !== undefined) {
      await retoolDb.query(`UPDATE business_profile SET mission=$1, updated_at=NOW() WHERE id=$2`, [profile.mission, profileId])
    }
    if (profile.vision !== undefined) {
      await retoolDb.query(`UPDATE business_profile SET vision=$1, updated_at=NOW() WHERE id=$2`, [profile.vision, profileId])
    }
    if (profile.website !== undefined) {
      await retoolDb.query(`UPDATE business_profile SET website=$1, updated_at=NOW() WHERE id=$2`, [profile.website, profileId])
    }
    if (profile.phone !== undefined) {
      await retoolDb.query(`UPDATE business_profile SET phone=$1, updated_at=NOW() WHERE id=$2`, [profile.phone, profileId])
    }
    if (profile.email !== undefined) {
      await retoolDb.query(`UPDATE business_profile SET email=$1, updated_at=NOW() WHERE id=$2`, [profile.email, profileId])
    }
  }

  return { success: true, updatedAt: new Date().toISOString() }
}
