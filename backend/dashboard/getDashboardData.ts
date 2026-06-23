
export default async function getDashboardData(_req: { params: Record<string, never>; user: User }) {
  const [tasks, deals, contacts, calls, appointments, agents, timeEntries, invoiceSummary, securitySummary, adSummary] = await Promise.all([
    retoolDb.query(`
      SELECT 
        COUNT(*) FILTER (WHERE status = 'todo') AS todo,
        COUNT(*) FILTER (WHERE status = 'in_progress') AS in_progress,
        COUNT(*) FILTER (WHERE status = 'done') AS done,
        COUNT(*) FILTER (WHERE priority = 'urgent' AND status != 'done') AS urgent
      FROM tasks
    `),
    retoolDb.query(`
      SELECT 
        COUNT(*) AS total,
        COALESCE(SUM(value) FILTER (WHERE stage = 'contract'), 0) AS closed_value,
        COALESCE(SUM(value), 0) AS pipeline_value,
        COUNT(*) FILTER (WHERE stage IN ('negotiation', 'contract')) AS near_close
      FROM deals
    `),
    retoolDb.query(`
      SELECT 
        COUNT(*) AS total,
        COUNT(*) FILTER (WHERE status = 'customer') AS customers,
        COUNT(*) FILTER (WHERE status = 'lead') AS leads,
        COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '30 days') AS new_this_month
      FROM contacts
    `),
    retoolDb.query(`
      SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '7 days') AS this_week
      FROM call_logs
    `),
    retoolDb.query(`
      SELECT * FROM appointments WHERE start_time > NOW() ORDER BY start_time ASC LIMIT 5
    `),
    retoolDb.query(`
      SELECT name, role, status, department FROM ai_agents ORDER BY name
    `),
    retoolDb.query(`
      SELECT e.name, te.clock_in, te.clock_out, te.break_minutes
      FROM time_entries te JOIN employees e ON e.id = te.employee_id
      WHERE te.clock_out IS NULL
    `),
    retoolDb.query(`
      SELECT 
        COALESCE(SUM(total) FILTER (WHERE status = 'sent'), 0) AS outstanding,
        COALESCE(SUM(total) FILTER (WHERE status = 'overdue'), 0) AS overdue,
        COALESCE(SUM(total) FILTER (WHERE status = 'paid' AND updated_at > NOW() - INTERVAL '30 days'), 0) AS collected_30d
      FROM invoices
    `),
    retoolDb.query(`
      SELECT COUNT(*) FILTER (WHERE resolved = false AND severity = 'warning') AS open_warnings,
             COUNT(*) FILTER (WHERE severity = 'critical' AND resolved = false) AS critical
      FROM security_events WHERE created_at > NOW() - INTERVAL '24 hours'
    `),
    retoolDb.query(`
      SELECT SUM(spend) AS total_spend, SUM(revenue_attributed) AS total_revenue, AVG(roas) AS avg_roas
      FROM ad_campaigns WHERE status = 'active'
    `),
  ])

  const [recentTasks, recentCalls, marketEvents, proposals] = await Promise.all([
    retoolDb.query(`SELECT * FROM tasks ORDER BY updated_at DESC LIMIT 6`),
    retoolDb.query(`
      SELECT cl.*, c.first_name, c.last_name, c.company 
      FROM call_logs cl LEFT JOIN contacts c ON c.id = cl.contact_id
      ORDER BY cl.created_at DESC LIMIT 5
    `),
    retoolDb.query(`SELECT * FROM market_events WHERE action_required = true ORDER BY created_at DESC LIMIT 3`),
    retoolDb.query(`SELECT * FROM proposals WHERE status IN ('sent','draft') ORDER BY updated_at DESC LIMIT 3`),
  ])

  return {
    kpis: {
      tasks: tasks.data[0],
      deals: deals.data[0],
      contacts: contacts.data[0],
      calls: calls.data[0],
      invoices: invoiceSummary.data[0],
      security: securitySummary.data[0],
      ads: adSummary.data[0],
    },
    upcomingAppointments: appointments.data,
    activeAgents: agents.data,
    clockedIn: timeEntries.data,
    recentTasks: recentTasks.data,
    recentCalls: recentCalls.data,
    marketAlerts: marketEvents.data,
    openProposals: proposals.data,
  }
}
