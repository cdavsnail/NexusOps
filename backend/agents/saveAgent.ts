
type Params = {
  id?: number
  name: string
  role: string
  department: string
  personality: string
  system_prompt: string
  capabilities: string[]
  model: string
  temperature: number
  status: string
  knowledge_access: string[]
  operating_rules: Array<{ rule: string; priority: string }>
  workflow_patterns: Array<{ pattern: string; trigger: string; action: string }>
}

export default async function saveAgent(req: { params: Params; user: User }) {
  const {
    id, name, role, department, personality, system_prompt,
    capabilities, model, temperature, status, knowledge_access,
    operating_rules, workflow_patterns
  } = req.params

  if (id) {
    const result = await retoolDb.query(`
      UPDATE ai_agents SET name=$1, role=$2, department=$3, personality=$4, system_prompt=$5,
      capabilities=$6::jsonb, model=$7, temperature=$8, status=$9, knowledge_access=$10::jsonb,
      operating_rules=$11::jsonb, workflow_patterns=$12::jsonb, updated_at=NOW()
      WHERE id=$13 RETURNING *
    `, [
      name, role, department, personality, system_prompt,
      JSON.stringify(capabilities), model, temperature, status, JSON.stringify(knowledge_access),
      JSON.stringify(operating_rules), JSON.stringify(workflow_patterns), id
    ])
    return result.data[0]
  } else {
    const result = await retoolDb.query(`
      INSERT INTO ai_agents (name, role, department, personality, system_prompt, capabilities, model, temperature, status, knowledge_access, operating_rules, workflow_patterns)
      VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10::jsonb,$11::jsonb,$12::jsonb) RETURNING *
    `, [
      name, role, department, personality, system_prompt,
      JSON.stringify(capabilities), model, temperature, status, JSON.stringify(knowledge_access),
      JSON.stringify(operating_rules), JSON.stringify(workflow_patterns)
    ])
    return result.data[0]
  }
}
