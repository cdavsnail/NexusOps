
export default async function getEmailData(_req: { params: Record<string, never>; user: User }) {
  const [accounts, threads] = await Promise.all([
    retoolDb.query(`SELECT * FROM email_accounts ORDER BY name`),
    retoolDb.query(`
      SELECT et.*, ea.name AS account_name, c.first_name, c.last_name, c.company
      FROM email_threads et
      LEFT JOIN email_accounts ea ON ea.id = et.account_id
      LEFT JOIN contacts c ON c.id = et.contact_id
      ORDER BY et.created_at DESC LIMIT 50
    `),
  ])

  const stats = await retoolDb.query(`
    SELECT 
      COUNT(*) AS total,
      COUNT(*) FILTER (WHERE status = 'unread') AS unread,
      COUNT(*) FILTER (WHERE direction = 'inbound') AS inbound,
      COUNT(*) FILTER (WHERE direction = 'outbound') AS outbound
    FROM email_threads
  `)

  return { accounts: accounts.data, threads: threads.data, stats: stats.data[0] }
}
