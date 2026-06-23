
type Params = {
  id?: number
  source_id?: number
  category: string
  title: string
  content: string
  visibility: string
  importance_score: number
  tags: string[]
}

export default async function saveKnowledgeItem(req: { params: Params; user: User }) {
  const { id, source_id, category, title, content, visibility, importance_score, tags } = req.params

  if (id) {
    const result = await retoolDb.query(`
      UPDATE knowledge_items SET category=$1, title=$2, content=$3, visibility=$4, 
      importance_score=$5, tags=$6::jsonb, updated_at=NOW()
      WHERE id=$7 RETURNING *
    `, [category, title, content, visibility, importance_score, JSON.stringify(tags), id])
    return result.data[0]
  } else {
    const result = await retoolDb.query(`
      INSERT INTO knowledge_items (source_id, category, title, content, visibility, importance_score, tags)
      VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb) RETURNING *
    `, [source_id ?? null, category, title, content, visibility, importance_score, JSON.stringify(tags)])
    return result.data[0]
  }
}
