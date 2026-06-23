
type Params = {
  employeeId: number
  period: string
  rating: number
  notes?: string
}

export default async function generatePerformanceReview(req: { params: Params; user: User }) {
  const { employeeId, period, rating, notes } = req.params

  const [employee, timeData, tasks] = await Promise.all([
    retoolDb.query(`SELECT * FROM employees WHERE id = $1`, [employeeId]),
    retoolDb.query(`
      SELECT COUNT(*) AS sessions,
        COALESCE(SUM(EXTRACT(EPOCH FROM (COALESCE(clock_out, NOW()) - clock_in))/3600 - break_minutes/60.0), 0) AS total_hours
      FROM time_entries WHERE employee_id = $1
    `, [employeeId]),
    retoolDb.query(`
      SELECT COUNT(*) AS total,
        COUNT(*) FILTER (WHERE status='done') AS completed
      FROM tasks WHERE assignee ILIKE $1
    `, [`%${((await retoolDb.query(`SELECT name FROM employees WHERE id = $1`, [employeeId])).data[0] as { name: string } | undefined)?.name ?? ''}%`]),
  ])

  const emp = employee.data[0] as Record<string, unknown> | undefined
  if (!emp) throw new Error('Employee not found')

  const result = await anthropic.text.generate({
    model: 'claude-sonnet-4-6',
    systemMessage: 'You are an HR performance review AI. Generate balanced, constructive, professional performance reviews.',
    instruction: `Generate a performance review for:
Employee: ${String(emp['name'])} - ${String(emp['role'])} (${String(emp['department'])})
Period: ${period}
Rating: ${rating}/5
Hours Logged: ${Number((timeData.data[0] as Record<string, unknown>)?.['total_hours'] ?? 0).toFixed(1)}
Tasks Completed: ${String((tasks.data[0] as Record<string, unknown>)?.['completed'] ?? 0)} of ${String((tasks.data[0] as Record<string, unknown>)?.['total'] ?? 0)}
Additional Notes: ${notes ?? 'N/A'}

Return JSON:
{
  "summary": "2-paragraph executive summary",
  "strengths": "Specific strengths observed",
  "improvements": "Constructive improvement areas",
  "kpis": [{"metric": "", "target": "", "actual": "", "status": "met|partial|missed"}],
  "goals": [{"goal": "", "timeline": "", "priority": "high|medium|low"}]
}`,
    temperature: 0.4,
  })

  const text = result.data.queryData.data
  const match = text.match(/\{[\s\S]*\}/)
  if (!match?.[0]) throw new Error('Failed to parse review JSON')
  const parsed = JSON.parse(match[0]) as Record<string, unknown>

  const saved = await retoolDb.query(`
    INSERT INTO performance_reviews (employee_id, reviewer, period, rating, kpis, strengths, improvements, goals, ai_summary, status)
    VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8::jsonb,$9,'draft') RETURNING *
  `, [
    employeeId, req.user.email ?? 'system', period, rating,
    JSON.stringify(parsed['kpis'] ?? []),
    String(parsed['strengths'] ?? ''),
    String(parsed['improvements'] ?? ''),
    JSON.stringify(parsed['goals'] ?? []),
    String(parsed['summary'] ?? ''),
  ])

  return { review: saved.data[0], content: parsed }
}
