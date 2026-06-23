
type Params = {
  contactStatus?: string
  search?: string
}

export default async function getCrmData(req: { params: Params; user: User }) {
  const { contactStatus, search } = req.params

  let contactQuery = `SELECT * FROM contacts`
  const contactValues: unknown[] = []

  if (search) {
    contactQuery += ` WHERE (first_name ILIKE $1 OR last_name ILIKE $1 OR email ILIKE $1 OR company ILIKE $1)`
    contactValues.push(`%${search}%`)
    if (contactStatus && contactStatus !== 'all') {
      contactQuery += ` AND status = $2`
      contactValues.push(contactStatus)
    }
  } else if (contactStatus && contactStatus !== 'all') {
    contactQuery += ` WHERE status = $1`
    contactValues.push(contactStatus)
  }

  contactQuery += ` ORDER BY updated_at DESC`

  const [contacts, deals, pipelineStats] = await Promise.all([
    retoolDb.query(contactQuery, contactValues),
    retoolDb.query(`
      SELECT d.*, c.first_name, c.last_name, c.company
      FROM deals d LEFT JOIN contacts c ON c.id = d.contact_id
      ORDER BY d.value DESC
    `),
    retoolDb.query(`
      SELECT 
        stage,
        COUNT(*) AS count,
        COALESCE(SUM(value), 0) AS total_value,
        AVG(probability) AS avg_probability
      FROM deals GROUP BY stage
      ORDER BY CASE stage 
        WHEN 'prospect' THEN 1 WHEN 'discovery' THEN 2 WHEN 'proposal' THEN 3 
        WHEN 'negotiation' THEN 4 WHEN 'contract' THEN 5 WHEN 'closed_won' THEN 6 
        WHEN 'closed_lost' THEN 7 ELSE 8 END
    `),
  ])

  return {
    contacts: contacts.data,
    deals: deals.data,
    pipelineStats: pipelineStats.data,
  }
}
