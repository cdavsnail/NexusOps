
export default async function getSalesData(_req: { params: Record<string, never>; user: User }) {
  const [proposals, pipeline, adCampaigns, adSummary] = await Promise.all([
    retoolDb.query(`
      SELECT p.*, c.first_name, c.last_name, c.company
      FROM proposals p LEFT JOIN contacts c ON c.id = p.contact_id
      ORDER BY p.updated_at DESC
    `),
    retoolDb.query(`
      SELECT d.*, c.first_name, c.last_name, c.company, c.email, c.phone
      FROM deals d LEFT JOIN contacts c ON c.id = d.contact_id
      ORDER BY d.value DESC
    `),
    retoolDb.query(`SELECT * FROM ad_campaigns ORDER BY spend DESC`),
    retoolDb.query(`
      SELECT 
        SUM(budget) AS total_budget,
        SUM(spend) AS total_spend,
        SUM(impressions) AS total_impressions,
        SUM(clicks) AS total_clicks,
        SUM(conversions) AS total_conversions,
        SUM(revenue_attributed) AS total_revenue,
        AVG(roas) AS avg_roas
      FROM ad_campaigns
    `),
  ])

  const pipelineSummary = await retoolDb.query(`
    SELECT stage, COUNT(*) AS count, COALESCE(SUM(value),0) AS value
    FROM deals GROUP BY stage
    ORDER BY CASE stage 
      WHEN 'prospect' THEN 1 WHEN 'discovery' THEN 2 WHEN 'proposal' THEN 3 
      WHEN 'negotiation' THEN 4 WHEN 'contract' THEN 5 WHEN 'closed_won' THEN 6 ELSE 7 END
  `)

  return {
    proposals: proposals.data,
    pipeline: pipeline.data,
    pipelineSummary: pipelineSummary.data,
    adCampaigns: adCampaigns.data,
    adSummary: adSummary.data[0],
  }
}
