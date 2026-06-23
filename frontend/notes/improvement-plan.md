# NexusOps — Master Improvement & Enhancement Plan
*Full codebase audit across all 18 functional domains · Version 2.0*
*Baseline: 41 backend functions · 19 pages · 38 DB tables · 114+ gaps identified*

---

## EXECUTIVE SUMMARY

The current build establishes a strong structural foundation but operates at roughly **30% of its potential capability**. The dominant gap themes across the second-pass audit:

1. **AI is reactive, not proactive** — every AI call today is user-triggered. Zero AI runs autonomously on schedule, no AI monitors for anomalies in real time, no AI surfaces insights unprompted. The system waits to be asked rather than operating as an intelligent participant.

2. **Write paths are incomplete across every domain** — most modules can read data but lack the full lifecycle. No payment recording, no deal editing from the kanban, no PTO submission, no timesheet approval, no support ticket creation, no expense logging. Read without write is read-only software, not an operations system.

3. **Entire domains are missing** — Contracts, Support Tickets, Projects, Expenses, PTO Management, Calendar Grid View, Vendor Management UI, Document Library, NPS/Customer Satisfaction, Business Health Score, Audit Trail, and CSV Import/Export are entirely absent. These are not optional features — they represent fundamental business operations.

4. **Automation layer is orphaned** — the `automations`, `campaigns`, and `messages` tables exist with 0 rows and no write path anywhere in the codebase. The infrastructure was seeded but never activated. This is the highest-leverage gap in the system.

5. **Analytics depth is shallow** — KPIs without trend lines, charts without period comparisons, no forecasting, no cohort analysis, no funnel visualization, no business health composite scoring.

6. **Cross-module intelligence is disconnected** — A call log doesn't auto-create a follow-up task. A new contact doesn't trigger onboarding. An overdue invoice doesn't alert the right agent. Agents don't collaborate with each other. Every module operates as an island.

7. **UX has critical missing primitives** — No global search results, no command palette, no notification center, no drag-and-drop, no bulk operations, no confirmation dialogs for destructive actions, no calendar grid view for appointments, no inline editing.

---

## PHASE 1 — COMPLETE THE WRITE PATHS
*Every module needs full CRUD before higher-order features can be built on top*

### 1.1 CRM — Full Lifecycle
**Backend functions needed:**
- `saveDeal` — create/update deals with stage, value, close date, probability, description, assigned_to
- `getContactTimeline` — chronological activity log per contact: calls, emails, notes, deals, tasks, all in one feed
- `addContactActivity` — log a note, call, email, or task against a contact record
- `aiLeadScore` — AI scores a contact 1–100 based on engagement signals, company size, source, deal history; returns score + 3-sentence explanation
- `aiEnrichContact` — AI enriches a contact record from email domain/company using knowledge base + competitive intel + web context
- `mergeDuplicateContacts` — merge two contact records, preserving all associated activities
- `deleteContact` / `deleteDeal` — soft-delete with audit trail entry

**UI improvements:**
- Contact detail page `/crm/:id` — full activity timeline, all associated deals, all calls/emails/tasks in one scrollable feed, AI health score badge
- Deal edit modal directly on kanban cards (edit icon per card → dialog)
- Lead score badge visible on every contact card (0–100 with color gradient: red → yellow → green)
- "Enrich Contact" button that calls AI enrichment and auto-fills missing fields with one-click accept/reject per field
- Bulk select contacts → bulk tag, bulk reassign owner, bulk export CSV, bulk add to sequence
- Deal probability visual indicator on pipeline cards

### 1.2 Finance — Full Transaction Lifecycle
**Backend functions needed:**
- `markInvoicePaid` — record payment amount, date, method (cash/check/ACH/card); handles partial payments; updates amount_paid
- `sendInvoice` — marks invoice as sent, records sent_at, schedules automatic collection reminders at 7/14/30 days
- `createRecurringInvoice` — define template + schedule (monthly/quarterly/annual); auto-generates instances on due dates
- `getCashFlowForecast` — AI + DB: projects 90-day cash flow from outstanding invoices, known recurring revenue, scheduled AP obligations; returns weekly waterfall
- `getArAgingReport` — buckets outstanding receivables: current, 1–30 days, 31–60, 61–90, 90+ days; per-customer breakdown
- `saveExpense` — log business expense: category, amount, vendor, description, receipt_url, employee_id, approval_status
- `getExpenses` — list + filter expenses by category, date, department, status, employee
- `approveBill` — AP approval: records approver, approved_date, payment_method
- `approvePayroll` — marks payroll run approved; records approver + notes

**New DB tables:**
- `expenses` — id, employee_id, vendor, amount, category, description, receipt_url, status, approved_by, expense_date, created_at
- `recurring_invoice_templates` — id, contact_id, items_json, frequency, next_issue_date, status, created_at

**UI improvements:**
- Invoice detail: PDF-style formatted preview with business logo, line items table, tax breakdown, payment history
- "Mark Paid" button inline on invoice list with payment method selector and partial payment option
- Cash flow forecast: waterfall chart (starting balance → invoices due → AP obligations → projected ending balance per week)
- AR Aging Report as dedicated Finance tab with heat-map coloring and drill-down per client
- Expense submission form accessible from Time & Attendance page
- Expense approval queue for managers with bulk approve
- Budget vs Actual grouped bar chart per department (current vs budgeted)
- Payroll approval modal with per-employee deduction breakdown preview

### 1.3 Sales — Deal Management & Forecasting
**Backend functions needed:**
- `saveDeal` — (shared with CRM 1.1)
- `updateProposalStatus` — accept, decline, send, view-track, archive; records timestamps per status change
- `getSalesForecast` — AI-weighted pipeline: probability × value × time-decay factor by close month; returns 30/60/90-day projections with best/likely/worst scenarios
- `getWinLossAnalysis` — AI analysis of closed deals: win rate by stage, avg deal size by source, top win patterns, top loss reasons (extracted from deal notes + call summaries)
- `saveAdCampaign` — create/update ad campaign records with all metrics fields
- `getCommissionReport` — calculate rep commissions from closed deals against configurable commission rate rules

**UI improvements:**
- Sales forecast chart: stacked bar by close month, weighted vs unweighted scenario bands
- Win/Loss donut chart + AI narrative paragraph with specific recommendations
- Deal edit modal with stage change history timeline
- Commission tracker per rep with month/quarter/YTD totals
- Proposal accept/decline buttons directly on proposal cards

### 1.4 Tasks — Complete Operations
**Backend functions needed:**
- `deleteTask` — soft delete with audit entry
- `bulkUpdateTasks` — update status/assignee/priority for multiple tasks simultaneously
- `getTaskMetrics` — completion rate, avg days-to-close, overdue rate per assignee/department, velocity trend
- `createSubtask` — nested tasks under a parent task_id
- `aiPrioritizeTasks` — AI re-orders open task list by urgency + business impact + deadlines + dependencies; returns sorted list with brief rationale per reorder

**UI improvements:**
- Drag-and-drop kanban columns (mouse event handlers, no library needed)
- "AI Prioritize" button: AI re-orders visible task list and explains each reorder decision
- Task metrics dashboard tab: completion rate chart, on-time rate, workload bar chart per person
- Bulk select bar with mass status/priority/assignee actions
- Subtask support: expandable nested tasks within parent card, progress roll-up indicator
- "Blocked by" / "Blocks" dependency badges on cards

### 1.5 Time & Attendance — Full HR Operations
**Backend functions needed:**
- `approveTimesheet` — manager approves a time entry or range; records approver + timestamp
- `submitPtoRequest` — employee submits PTO with start_date, end_date, type, hours, notes
- `getPtoRequests` — list with status filter; calculates days requested, days available per employee
- `approvePtoRequest` — manager approves/declines with notes; updates employee PTO balance
- `getPtoBalance` — calculates accrued (hire date × accrual rate) minus used minus pending per employee
- `getPayPeriodSummary` — total regular hours, OT hours, PTO hours, total pay per employee for a period
- `exportTimesheets` — generates structured time data for payroll processor export

**New DB table:** `pto_requests` — id, employee_id, start_date, end_date, type (vacation/sick/personal/bereavement), hours, status, approved_by, notes, created_at

**UI improvements:**
- PTO request form accessible from Time & Attendance → PTO tab
- PTO balance gauge per employee (accrued vs used vs pending pie chart)
- Timesheet approval queue: manager view with bulk approve capability
- Pay period summary card with export button
- Bi-weekly vs weekly toggle on timesheet view

### 1.6 People — Employee Lifecycle Management
**Backend functions needed:**
- `saveEmployee` — full create/update: name, email, role, department, salary/rate, start_date, manager_id, status
- `offboardEmployee` — marks inactive, auto-creates offboarding checklist, revokes system_user access, logs to audit trail
- `updateOnboardingStep` — toggle individual checklist item complete/incomplete; updates progress percentage
- `saveSkill` — add/update skill assessment: employee_id, skill_name, proficiency (1–5), assessed_date, notes
- `getSkillsMatrix` — returns employees × skills table with proficiency ratings, gaps flagged
- `saveGoal` / `updateGoal` — OKR-style quarterly goals: title, description, key results, progress (0–100), status
- `getOrgData` — hierarchical employee structure for org chart rendering (manager_id relationships)

**New DB tables:**
- `employee_skills` — id, employee_id, skill_name, proficiency (1–5), assessed_date, notes
- `employee_goals` — id, employee_id, title, description, key_results_json, progress, status, quarter, year, created_at

**UI improvements:**
- Org chart visualization: tree layout using CSS flex, nodes show name/role/avatar, click to expand branches
- Skills matrix grid: employees as rows, skills as columns, color-coded proficiency cells
- OKR goals tracker: progress bars per goal, key results checklist, quarter grouping
- Employee detail page with full work history, goals, skills, reviews, time entries, PTO history
- Offboarding wizard: structured checklist (IT access revoke, equipment return, knowledge transfer, exit interview)

---

## PHASE 2 — AUTOMATION & INTELLIGENCE ENGINE
*The system should work for the owner, not wait for them*

### 2.1 AI Daily Briefing
**Backend function: `getAIDailyBriefing`**

Every morning (or on demand), the AI orchestrator generates a personalized executive briefing synthesized across all modules:
- Cash position and week-over-week change
- Tasks due today and overdue items with recommended prioritization
- Deals requiring attention (no activity in 7+ days, expiring proposals, follow-ups triggered)
- Upcoming appointments with AI-generated prep notes per meeting
- Market events and competitor alerts from the past 24 hours
- Agent activity summary (what each AI agent did — actions taken, inquiries resolved)
- Recommended top 3 actions for the day with explicit rationale

Dashboard hero card: "Good morning — here's your briefing." Generated fresh on each session load, cached for 4 hours.

### 2.2 Proactive AI Alerts System
**Backend function: `generateAIAlerts`**

Continuously scans all domains and surfaces structured alerts:
- Invoice 7 days from due with no payment activity → trigger reminder
- Deal in same stage 14+ days with no activity → "Needs follow-up — MAX suggests: [specific action]"
- Employee clocked in 10+ hours with no break recorded → "Check in with [name]"
- Knowledge item not updated in 90+ days → "May be outdated — FELIX flags this as high-importance"
- Ad campaign ROAS dropping 20%+ week-over-week → "Performance degradation alert"
- Competitor raised funding / launched product → "Strategic alert from market scan"
- API error rate above threshold → "Integration health warning"
- Contract expiring within 60 days → "Renewal opportunity — AI is drafting renewal package"
- Support ticket SLA breach imminent → "CLARA escalating — 2 hours to SLA deadline"

**New DB table: `ai_alerts`** — id, type, severity (info/warning/critical), title, description, entity_type, entity_id, action_url, dismissed, dismissed_by, created_at

**UI improvements:**
- Notification bell becomes a full notification center panel (slide-out from header)
- Dashboard gains "Intelligence Feed" section: alert cards with "Take Action" and "Dismiss" buttons
- Alert badges on sidebar nav items showing unresolved count per module
- Alert history with resolved/dismissed log

### 2.3 Cross-Module Automation Triggers
**Backend functions: `saveAutomationRule`, `getAutomationRules`, `executeAutomation`**

Event-driven automation framework:

**Built-in trigger events:**
- New contact created / contact status changed
- Deal stage changed / deal created / deal closed
- Invoice sent / invoice overdue / invoice paid
- Task completed / task assigned / task overdue
- Agent conversation completed
- Call log added (with sentiment)
- Proposal sent / accepted / declined
- Employee clock-in / clock-out
- Receptionist session completed
- Market event with action_required=true
- Support ticket created / SLA breach
- Contract signed / contract expiring

**Built-in action types:**
- Create task (assignee: human or named AI agent)
- Send email (from template or AI-drafted)
- Update record field value
- Send in-app notification (creates ai_alerts entry)
- Trigger AI agent with instruction
- Route inquiry through kernel
- Log activity to contact timeline
- Create appointment (draft)
- Create support ticket
- Create invoice draft
- Start onboarding workflow

**Pre-built automation templates:**
- "New Lead Nurture" — contact created → MAX qualifies → welcome email → follow-up task in 2 days
- "Overdue Invoice Collection" — invoice 7d past due → FELIX flags → collection email → collection task for Sarah
- "Proposal Follow-Up" — proposal sent + 5d no response → MAX drafts follow-up → rep notified
- "Post-Call Actions" — call completed → CLARA logs summary → follow-up task created → AI scores sentiment
- "Deal Won Pipeline" — deal → closed_won → client onboarding workflow → invoice draft → team notification
- "Contract Renewal Alert" — contract 60d from expiry → ARIA drafts renewal → task created → MAX notified
- "Support Ticket Triage" — ticket created → CLARA triages → response drafted → SLA clock starts

**UI (Communications → Automations tab, also `/automation` page):**
- Visual flow builder: Trigger card → Condition filter chips → Action cards (horizontal connected flow using CSS)
- Pre-built template library with one-click install
- Automation run history per rule with success/failure log
- Enable/disable toggle per rule
- Test trigger button: simulate firing the automation without real side effects

### 2.4 AI Scheduling Assistant
**Backend function: `aiScheduleOptimizer`**

Given meeting request (attendees, duration, purpose, preferred time frame):
- Analyzes existing appointment density patterns
- Suggests 3 optimal time slots respecting buffers between meetings
- Drafts meeting invite with AI-generated agenda based on the contact/deal context
- Detects back-to-back conflicts and proposes alternatives
- Returns formatted "find a time" message for sharing with external attendees

### 2.5 Automated Call Follow-Up Chain
**Backend function: `processCallFollowUp`**

When a call log is created:
1. AI analyzes summary and sentiment
2. Determines required follow-up actions (call again, send proposal, answer question, escalate)
3. Auto-creates tasks assigned to appropriate agent or human rep
4. Drafts follow-up email if warranted (queued for rep approval before send)
5. Updates deal stage if call outcome implies progression
6. Logs all actions to contact activity timeline
7. AI Sales Coach feedback generated (Phase 16.5)

### 2.6 Kernel Agent-to-Agent Routing
**Backend function: `routeAgentTask`**

Extends the kernel beyond single inquiry-response into delegated multi-agent task pipelines:

Example: Owner asks ARIA: "Prepare a renewal package for TechCorp" →
- ARIA routes financial summary request to FELIX
- ARIA routes deal history + proposal draft to MAX  
- ARIA routes personalized messaging to NOVA
- ARIA compiles all responses into final package
- ARIA presents assembled package to owner with "Ready for your review"

Each routing hop logged to kernel_logs with parent_session_id for chain traceability.

**New DB column: `kernel_logs.parent_session_id`** — enables threading multi-agent chains

**UI (Kernel Runtime page):** Agent collaboration chain visualizer — shows hop-by-hop flow with agent avatars connected by arrows, timestamps per hop, final assembled output.

---

## PHASE 3 — ANALYTICS & INTELLIGENCE DASHBOARDS
*Data without insight is just noise*

### 3.1 Dashboard Overhaul
**Backend function: `getDashboardTrends`** — 7-day sparkline data for every KPI

Current dashboard shows point-in-time numbers. Additions:
- **Sparkline trend charts** inside every KPI card (7-day mini area chart)
- **Delta comparison** vs prior period: ↑ 12% vs last week (with color coding)
- **Business Health Score** hero card — composite 0–100 score (Phase 16.7)
- **Revenue velocity indicator** — dollars closed per day this month vs run rate needed to hit monthly target
- **AI Daily Briefing** card at top of page (Phase 2.1)
- **Action Required** section: all ai_alerts items requiring owner attention, grouped by severity
- **Agent Activity Feed** — real-time rolling log of AI agent actions in last 24 hours

### 3.2 Analytics Center — New Page `/analytics`
**Backend function: `getAnalyticsData`**

Five tabs:

1. **Revenue** — MRR/ARR area trend, revenue breakdown by service type (pie), new vs expansion vs churned waterfall, top 10 customers by revenue, revenue concentration risk (single client >20% flagged)

2. **Sales Performance** — Pipeline velocity (days per stage), win rate trend (line chart), avg deal size trend, sales cycle length histogram, rep performance leaderboard (deals won, pipeline generated, forecast accuracy)

3. **Marketing ROI** — Blended ROAS by channel (bar), cost per lead by source, cost per acquisition trend, campaign performance matrix (heatmap: campaign × metric), attribution waterfall (first-touch vs last-touch vs multi-touch)

4. **Operations Efficiency** — Task completion rate trend, avg resolution time, team utilization chart (hours logged vs capacity per person), SLA adherence rate, escalation rate (CLARA handoffs to humans)

5. **Customer Health** — Health score distribution (histogram), churn risk heatmap (contacts by risk tier), engagement score trend, NPS trend, CLV distribution

### 3.3 Sales Forecast Engine
**Backend function: `getSalesForecast`**

AI-weighted 90-day rolling forecast:
- Three scenario bands: optimistic (100% of probability), weighted (probability × value), conservative (50% of probability with time decay)
- Seasonal pattern detection from 6-month historical close data
- Recurring revenue projections from active contracts and MRR
- Deals at risk flagged (no activity in 10+ days, close date passed, stage regression)
- Confidence interval on each band based on historical forecast accuracy

**UI:** Scenario band area chart, month-by-month breakdown table with contributing deals, risk flags section.

### 3.4 Customer Health Scoring
**Backend function: `getCustomerHealthScores`**

Per-customer composite score updated daily across 5 signals:
- Engagement (call frequency, email response rate, meeting attendance rate)
- Payment health (on-time %, outstanding balance, days overdue)
- Expansion signals (open proposals, upsell conversations, product usage growth)
- Support health (ticket volume trend, resolution satisfaction, escalation rate)
- Relationship age and interaction recency

Score displayed as colored badge on CRM contact cards. Customers below threshold trigger ai_alerts entry.

---

## PHASE 4 — KNOWLEDGE SYSTEM DEEPENING
*The kernel is only as good as what it knows*

### 4.1 Knowledge Search & Discovery
**Backend function: `searchKnowledge`**

Full-text semantic search across all knowledge items, SOPs, business profile, agent rules, and market intelligence. AI ranks results by relevance and returns highlighted excerpts.

**UI:** Global search results page `/search` activated by header search bar. Results grouped by type (Knowledge / SOPs / Contacts / Deals / Tasks / Invoices / Agents) with keyboard navigation (↑↓ to navigate, Enter to open). AI summary of top result shown inline.

### 4.2 Knowledge Gap Analysis
**Backend function: `analyzeKnowledgeGaps`**

AI reviews the last 30 days of kernel inquiry logs and identifies:
- Questions agents asked that produced low-confidence or incomplete responses
- Topics frequently inquired about with no matching knowledge items
- SOPs referenced in responses that don't yet exist as formal SOPs
- Knowledge items that contradict each other (conflict detection)
- Items that haven't been retrieved in 90+ days (potentially orphaned)

Returns a prioritized gap report. Auto-drafts suggested knowledge items for human review before saving.

### 4.3 AI SOP Generator
**Backend function: `generateSopFromDescription`**

Natural language → structured SOP:
- Owner describes a workflow in 2–3 sentences
- AI generates: title, category, department, owner, frequency, estimated duration, full step-by-step with sub-steps, decision branches (if/then), responsible parties (AI agent or human), KPIs/success criteria, exception handling procedures
- One-click save as draft SOP pending review

### 4.4 Knowledge Version History
**New DB table: `knowledge_item_versions`** — id, item_id, content, changed_by, change_summary, created_at

**UI:** Version history drawer on each knowledge item. Timeline of all edits with author, date, and change summary. "Restore this version" button. Diff view showing added/removed text.

### 4.5 Knowledge Source Auto-Sync
**Backend function: `syncKnowledgeSource`**

For each active knowledge source:
- AI re-analyzes source content description for new information
- Flags existing knowledge items that may have become stale
- Auto-creates draft knowledge items from new source content (pending human approval)
- Updates source `last_synced` timestamp and health status

**UI:** "Sync All Sources" button on Knowledge Base page. Per-source sync status with last-synced timestamp and "New drafts pending" count badge.

---

## PHASE 5 — COMMUNICATIONS & MARKETING DEEPENING

### 5.1 Activate Campaigns Write Path
**Backend functions: `saveCampaign`, `getCampaignAnalytics`**

Currently the `campaigns` table has 0 rows and no way to create one. This must be fixed first:
- `saveCampaign` — create/update campaigns with type (email/sms/social), status, audience_filters, schedule, content
- `getCampaignAnalytics` — per-campaign: delivery rate, open rate, click rate, reply rate, unsubscribe rate, revenue attributed

### 5.2 Contact Segmentation Engine
**Backend functions: `getSegments`, `saveSegment`**

Dynamic contact segments based on filter combinations:
- Status (lead/prospect/customer/churned)
- Tags, source, industry, company size
- Last contacted range (e.g., not contacted in 30+ days)
- Deal stage, deal value range
- Lead score range
- NPS score range
- Custom field values

Segments auto-update as contacts change. Campaigns and automations target segments directly.

### 5.3 Email Template Library
**Backend function: `getEmailTemplates`, `saveEmailTemplate`**

**New DB table: `email_templates`** — id, name, category, subject, body, variables_json, usage_count, created_at

Pre-loaded AI-generated templates:
- Welcome new lead (with personalization variables)
- Proposal follow-up (soft, value-add approach)
- Meeting confirmation with agenda preview
- Invoice reminder (friendly / firm / final notice variants)
- Thank you for payment / onboarding confirmation
- Check-in / nurture (30/60/90-day cadence)
- Win-back lapsed customer
- NPS survey invitation

**UI:** Template picker in email composer. Browse by category, preview rendered, one-click insert with variable substitution.

### 5.4 Visual Sequence Builder
**UI (Communications → Sequences tab):**
- Timeline-based sequence editor: Step cards (Email / Task / Delay / Condition)
- Drag to reorder steps
- Per-step delay configuration (send X days after previous step)
- Condition branching: "if opened → send follow-up A; if not opened → send follow-up B"
- Per-step performance metrics (once sequences are active)
- Enroll/unenroll contacts or segments

### 5.5 SMS & Multi-Channel Activation
**Backend function: `sendSms`** (via Twilio integration when connected)

When Twilio is connected, unlock SMS channel across all send surfaces:
- Direct SMS from contact detail
- SMS steps in sequences
- SMS automations (appointment reminders, invoice payment reminders)
- AI-drafted SMS from Communications → AI Composer

---

## PHASE 6 — AI AGENT SYSTEM DEEPENING

### 6.1 Agent Performance Analytics
**Backend function: `getAgentAnalytics`**

Per-agent time-series metrics:
- Conversation volume by day/week
- Avg response time trend
- Resolution rate (conversations without escalation to human)
- Knowledge retrieval hit rate (% of inquiries matched relevant knowledge)
- Most frequent inquiry topic clusters (AI-extracted from conversation logs)
- Kernel routing latency trend
- Busiest hours heat map (day × hour grid)

**UI:** Agent detail page accessible by clicking an agent card. Three tabs: Overview (metric cards), Performance (trend charts), Conversations (searchable conversation history).

### 6.2 Agent Generation from Role Description
**Backend function: `generateAgentFromRole`**

Owner types: "I need an agent that handles billing questions, knows our pricing, can check invoice status, and escalates disputes to a human" →

AI generates:
- Suggested agent name and avatar letter
- Complete, optimized system prompt
- Recommended capabilities list
- Knowledge access domains (which KB categories to expose)
- Operating rules set (specific do/don't instructions)
- Suggested workflow patterns for this role
- Recommended AI model (Haiku for speed vs Sonnet for complexity)

One-click save. Agent immediately available in kernel and Agent Studio.

### 6.3 Prompt Version Control & A/B Testing
**New DB table: `agent_prompt_versions`** — id, agent_id, system_prompt, version_number, is_active, created_by, test_metrics_json, created_at

**UI (Agent config → Versions tab):**
- Full version history with diff highlighting between versions
- A/B test mode: route X% of conversations to Version A vs Version B
- Live metrics comparison: response quality, resolution rate, avg length
- "Promote" button to make a tested version the active prompt

### 6.4 Agent Collaboration Chains
**Backend function: `executeAgentChain`**

Pre-configured multi-agent pipelines:
- **Deal Package Chain**: MAX (deal analysis) → FELIX (financial summary) → NOVA (personalized messaging) → ARIA (compile + schedule delivery)
- **Client Health Check**: CLARA (support review) → FELIX (payment history) → ARIA (executive summary)
- **Weekly Business Review**: FELIX + MAX + NOVA + CLARA → ARIA (compile comprehensive report)
- **New Lead Processing**: ALEX (receptionist) → MAX (score + categorize) → ARIA (schedule follow-up) → CRM auto-update

**UI (Kernel Runtime page → Chains tab):**
- Chain builder: drag agents into sequence, configure handoff instruction per step
- Live chain execution: animated flow showing active step, elapsed time per hop
- Chain run history with full hop-by-hop output log

### 6.5 Agent Watchdog Monitor
**Backend function: `getAgentHealth`**

Real-time health monitoring per agent:
- Last activity timestamp (alert if >24h for always-on agents)
- Error rate in last 100 conversations
- Kernel response time trend (rolling average)
- Knowledge retrieval failure rate
- Whether agent is responding within configured SLA threshold

**UI:** Agent card health indicator dot: green (healthy) → yellow (degraded) → red (offline/failing). Alert automatically created in ai_alerts when agent health drops below threshold.

---

## PHASE 7 — RECEPTIONIST & INBOUND DEEPENING

### 7.1 Receptionist → CRM Auto-Pipeline
**Backend function: `processReceptionistOutcome`**

After session concludes, AI automatically:
- Determines if contact should be created → auto-creates in CRM if new lead
- Estimates deal potential → creates draft deal with AI-estimated value and stage
- Determines if appointment warranted → creates draft appointment request
- Routes to MAX for immediate follow-up email draft (queued for rep review)
- Logs complete session transcript to contact activity timeline
- Sets next_action and next_action_date on contact record
- All actions display in activity feed as "Completed by ALEX"

### 7.2 BANT Qualification Scoring
**Backend function: `scoreReceptionistLead`**

Post-session AI qualification report:
- BANT scores (Budget 0–25, Authority 0–25, Need 0–25, Timeline 0–25) → total 0–100
- Decision maker status (confirmed/unclear/not DM)
- Estimated deal value range (< $5K / $5–25K / $25–100K / $100K+)
- Urgency level (immediate / 30 days / 90 days / exploratory)
- Competitive situation (any competitor mentioned)
- Recommended next step with specific action and owner

**UI:** BANT score card shown on each session log. Color-coded per dimension. "Create Deal from Score" one-click action.

### 7.3 Receptionist Configuration
**UI (AIReceptionist → Configuration tab):**
- Greeting message and opening question customizer with live preview
- Qualification question sequencer (drag to reorder, toggle required/optional)
- Routing rules: if intent = 'pricing' → route to MAX; if intent = 'support' → open ticket
- Business hours config: response behavior outside hours
- Escalation triggers: keywords that immediately create human alert (urgent/legal/cancel/complaint)
- Appointment booking: which calendar, default duration, buffer, advance notice required

---

## PHASE 8 — MARKET INTELLIGENCE DEEPENING

### 8.1 Full Competitor CRUD
**Backend functions: `saveCompetitor`, `deleteCompetitor`, `saveMarketEvent`**

Currently competitors and market events are read-only (seeded only). Add full write paths with edit/delete for competitors and manual event entry.

### 8.2 Competitive Intelligence Matrix
**Backend function: `getCompetitorMatrix`**

Structured comparison across all tracked competitors:
- Pricing comparison (our price vs each competitor per service category)
- Feature comparison (capability matrix: us vs each competitor)
- Market position scores (1–10 per dimension: speed, price, quality, AI, support)
- Threat level trend (is each competitor becoming more or less of a threat over time?)

**UI:** Interactive comparison table on MarketIntel page. Toggleable columns. Color-coded cells (green = we win, red = we lose, yellow = parity).

### 8.3 Market Score History & Daily Scan
**Backend function: `runMarketScan`, `getMarketScoreHistory`**

**New DB table: `market_score_history`** — id, score (0–100), threats_count, opportunities_count, ai_summary, created_at

Each `analyzeMarket` call saves score to history. Line chart shows competitive position trend: "Is our market position improving?"

Scheduled daily scan (when automation engine is live):
- Checks for new market_events requiring action
- Re-scores competitive threats based on latest data
- Generates daily market briefing paragraph for the AI Daily Briefing
- Fires ai_alerts for critical market events

---

## PHASE 9 — SYSTEM ADMINISTRATION & SECURITY

### 9.1 Audit Trail
**Backend function: `getAuditLog`, `logAuditEvent`**

**New DB table: `audit_log`** — id, user_email, user_role, action (create/update/delete/view/export), entity_type, entity_id, changes_json (before/after diff), ip_address, session_id, created_at

Every write operation across all backend functions should call `logAuditEvent`. The audit trail is immutable — no deletes.

**UI (System Admin → Audit Trail tab):** Timeline view filterable by user, entity type, action type, date range. Expandable rows show full before/after diff. Export to CSV.

### 9.2 Scheduled Jobs Manager
**Backend functions: `getScheduledJobs`, `saveScheduledJob`, `runScheduledJob`**

**New DB table: `scheduled_jobs`** — id, name, description, function_name, params_json, schedule_cron, status (active/paused), last_run, last_result, next_run, run_count, error_count, created_at

Pre-configured jobs:
- Daily AI briefing generation (6am)
- Daily integrity check (midnight)
- Daily ai_alerts generation (7am)
- Weekly market scan (Monday 8am)
- Monthly payroll run notification (1st of month)
- Quarterly performance review prompts (Jan/Apr/Jul/Oct)
- Invoice reminder dispatch (daily 9am)

**UI:** Job list with last run status, next run countdown, manual "Run Now" button, enable/disable toggle, run history log.

### 9.3 Webhook Manager
**Backend functions: `saveWebhook`, `getWebhooks`, `testWebhook`**

**New DB table: `webhooks`** — id, name, trigger_event, target_url, secret_hash, status, last_triggered, success_count, error_count, created_at

Configure outbound webhooks that fire on system events:
- Deal closed → POST to external URL
- Invoice paid → POST to accounting system
- New contact → POST to mailing list
- Support ticket resolved → POST to customer portal

**UI (System Admin → Webhooks tab):** Webhook list. "Test" button sends sample payload. Recent delivery log with response codes.

### 9.4 Security Event Resolution
**Backend function: `resolveSecurityEvent`** — marks resolved, records resolver_email and resolution_notes

**UI:** Inline "Resolve" button per security event in System Admin. Adds resolution note before closing.

### 9.5 System Export & White-Labeling
**Backend function: `exportSystemConfig`** — JSON/ZIP of all settings, agent configs, knowledge items, SOPs, automation rules, scheduled jobs, product catalog (no PII)

**UI (Settings → White-Label tab):**
- Business name, logo URL, primary color hex
- "Powered by NexusOps" attribution toggle
- Custom domain display name
- Industry template selector: Law Firm / Medical Practice / Retail / Construction / Consulting / Real Estate
- "Export System Template" button for replication

---

## PHASE 10 — UX EXCELLENCE
*The interface should be as intelligent as the backend*

### 10.1 Command Palette (⌘K / Ctrl+K)
Global keyboard-activated overlay:
- Navigate to any page instantly (type "crm", "tasks", "agents")
- Create new item (type "new contact", "new task", "new invoice")
- Search all data (contacts, deals, tasks, knowledge)
- Run AI actions ("brief me", "analyze market", "generate proposal for [name]")
- Recent items history (last 10 accessed records)

### 10.2 Global Search Results Page `/search`
Full results page when header search is used:
- Grouped sections: Contacts, Deals, Tasks, Invoices, Knowledge, Agents, SOPs
- Keyboard navigation (↑↓ arrows + Enter)
- Preview panel on the right (hover/focus shows entity details)
- Direct action buttons per result type (Edit, Open, Chat with agent)
- AI summary of top result shown at the top

### 10.3 Notification Center
Slide-out panel from the bell icon:
- All `ai_alerts` with type-specific icons, severity color coding
- "Take Action" routes to relevant page and entity
- "Dismiss" removes from count; dismissed items accessible in "History" tab
- Mark all read button
- Filter by severity (critical / warning / info)
- Count badge on bell polls every 60 seconds
- Pulsing dot on bell when new critical alerts exist

### 10.4 Inline Editing
Remove the need to open a dialog for simple field changes:
- Task status: click → inline select dropdown
- Contact status: click → inline status pills
- Deal stage on pipeline: click → inline stage selector
- Invoice status: click → inline state machine (draft → sent → paid)
- Time entry notes: click → inline text edit
- Appointment status: click → inline status picker

### 10.5 Smart Empty States
Every empty state becomes an AI invitation:
- No contacts: "Want MAX to draft your first outreach sequence? Or import from CSV?"
- No invoices: "Let FELIX generate your first invoice from an existing deal."
- No market events: "Run a market scan to populate competitive intelligence."
- No kernel logs: "Submit a query above — I'll route it through the knowledge base."
- No tasks: "AI can generate a task breakdown from any project description."

### 10.6 Destructive Action Safeguards
All delete/archive/deactivate/send-irreversible operations:
- Confirmation dialog showing entity name and count
- For bulk operations: "This will delete 5 contacts — type CONFIRM to proceed"
- Undo toast notification (5-second window) for reversible actions

### 10.7 Keyboard Shortcut Layer
- `N` — New item (context-aware per active page)
- `R` — Refresh current page data
- `A` — Open AI assistant sidebar for current page
- `F` — Focus search/filter input
- `E` — Edit selected/focused item
- `/` — Focus command palette input
- `ESC` — Close any open panel, dialog, or sheet

### 10.8 Responsive Mobile Layout
- Sidebar collapses to bottom tab bar on screens < 768px
- Cards and tables stack properly on small screens
- Dialogs become full-screen sheets on mobile
- Touch targets minimum 44px
- Horizontal scrollable tables replace fixed-width layouts

---

## PHASE 11 — NEW PAGES

### 11.1 `/analytics` — Analytics Center
Five-tab business intelligence hub (Phase 3.2)

### 11.2 `/automation` — Automation Builder
Visual flow builder for creating and managing automation rules (Phase 2.3)

### 11.3 `/briefing` — AI Command Center
Dedicated briefing page:
- Full AI briefing narrative with expand/collapse sections
- Action items with one-click execution (create task, schedule meeting, send email)
- Agent activity feed (rolling 24h log)
- Business Health Score gauge with dimension breakdown
- Market intelligence digest
- Quick access to all pending approvals (timesheets, expenses, PTO, payroll)

### 11.4 `/crm/:id` — Contact Detail
Full contact page:
- Header: name, company, status, health score, lead score, last contacted
- Activity timeline (all calls, emails, notes, deals, tasks chronologically)
- Deals panel (all associated deals in mini-pipeline view)
- Communications panel (all emails, calls, messages)
- Tasks panel (all tasks where this contact is linked)
- AI Panel: enrichment, next best action suggestion, health score explanation

### 11.5 `/projects` — Project Management
Project portfolio with milestone tracking (Phase 15)

### 11.6 `/support` — Support Queue
Support ticket management with SLA tracking (Phase 13)

### 11.7 `/documents` — Document Library
Central repository for all generated and uploaded documents (Phase 16.1)

### 11.8 `/reports` — Report Builder
Custom report generation:
- Metric selector (from any DB table/view)
- Dimension grouping (by date, department, agent, contact, stage)
- Visualization picker (bar, line, area, pie, table)
- Date range selector with comparison period
- Save as named report
- Schedule recurring email delivery
- AI narrative: "Generate a 3-sentence summary of this report"

---

## PHASE 12 — CONTRACT MANAGEMENT
*Proposals convert to contracts — this lifecycle handoff is currently broken*

**Backend functions needed:**
- `generateContract` — AI converts accepted proposal into formal contract with legal language, terms, SLAs, payment schedule, deliverables, and termination clauses
- `saveContract` — create/update contract records linked to proposal + contact + deal
- `updateContractStatus` — drive status machine: draft → review → sent → negotiating → signed → active → expired → terminated
- `getContracts` — list with filter by status, client, value, expiry date

**New DB table: `contracts`** — id, proposal_id, contact_id, deal_id, contract_number, title, body, status, value, start_date, end_date, signed_at, signed_by, sla_terms, payment_schedule_json, created_at

**UI improvements:**
- Contracts tab on SalesHub page
- Contract viewer: formatted document display with section navigation
- "Convert Proposal → Contract" button on accepted proposals
- Status timeline with date stamps per transition
- Expiry warning alerts at 90/60/30 days (ai_alerts entry)
- Contract renewal: AI drafts renewal with updated terms and inflation adjustments

---

## PHASE 13 — SUPPORT TICKET SYSTEM
*CLARA handles conversations but there is no formal ticket queue, SLA clock, or escalation management*

**Backend functions needed:**
- `createTicket` — structured ticket from conversation, email, or manual entry
- `getTickets` — list with filters: status, priority, assigned_to, SLA breach risk
- `updateTicket` — status changes, reassignment, resolution notes, close
- `getTicketMetrics` — avg resolution time, SLA compliance rate, volume by category, CLARA resolution rate, escalation rate
- `aiTriageTicket` — CLARA classifies ticket: category, urgency, recommended path, similar past tickets with resolutions
- `generateTicketResponse` — AI drafts response from knowledge base + similar resolved tickets

**New DB table: `support_tickets`** — id, contact_id, title, description, category, priority, status (open/in_progress/waiting/resolved/closed), assigned_to, sla_deadline, resolved_at, resolution_notes, ai_triage_json, ai_response_draft, source, created_at

**UI improvements:**
- New page `/support` with SLA countdown timer per ticket
- Ticket detail: CLARA triage panel, AI-drafted response, knowledge base matches, resolution history
- SLA indicator (green → yellow → red based on time remaining)
- One-click: "Let CLARA handle it" / "Escalate to [human]"
- Ticket metrics dashboard tab
- Add to sidebar under Communications

---

## PHASE 14 — CALENDAR GRID VIEW
*The appointments page shows a date list — every scheduling tool needs a calendar grid*

**Backend function: `getAvailableSlots`** — given duration + attendees, returns open time slots with no conflicts

**UI (Appointments page):**
- Toggle: List view (current) ↔ Calendar view (new)
- **Monthly grid**: standard calendar layout with appointment indicator dots, click day to expand
- **Weekly grid**: 7-column × time-slot rows (7am–9pm), appointment blocks sized by duration, overlapping events shown side-by-side
- **Daily view**: single-column detailed schedule, 15-minute slot resolution
- Color-coded by meeting_type: internal (blue) / client (green) / external (purple)
- Drag appointments to reschedule (fires `saveAppointment` update)
- Click empty slot to open new appointment dialog with pre-filled time
- Mini calendar widget for quick date navigation
- "Today" button
- "Find Time" button: AI suggests best slots based on attendees and preferences

---

## PHASE 15 — PROJECT MANAGEMENT LAYER
*Tasks are atomic — no concept of Projects with milestones, timelines, and progress rollup*

**Backend functions needed:**
- `getProjects` — list with rolled-up task counts, % complete, health status, budget
- `saveProject` — create/update: title, description, client (contact_id), deal_id, start_date, due_date, budget_hours, budget_cost, owner, status, milestones_json
- `getProjectTasks` — all tasks for a project, grouped by milestone
- `generateProjectPlan` — AI takes project description → generates full task breakdown with milestones, time estimates, assigned agents/humans, task dependencies

**New DB table: `projects`** — id, title, description, contact_id, deal_id, status (planning/active/on_hold/complete), start_date, due_date, budget_hours, budget_cost, owner, health (on_track/at_risk/off_track), milestones_json, created_at

**New DB column: `tasks.project_id`** — links individual tasks to projects

**UI improvements:**
- New page `/projects` with project card portfolio view
- Project detail: milestone timeline + task board + budget burn chart
- "AI Generate Plan" button: describe project → AI creates full task breakdown
- Health indicator auto-calculated (% complete vs % time elapsed)
- Progress bar rollup from completed/total tasks

---

## PHASE 16 — EIGHT ADDITIONAL CRITICAL GAPS

### 16.1 Document Library
**Backend function: `getDocuments`** (aggregates across invoices, proposals, contracts, SOPs, reviews, payroll)

**New DB table: `documents`** — id, type, title, entity_type, entity_id, content, format, status, generated_by (human/AI agent name), created_at

**UI:** `/documents` page. Browse by type (Invoice/Proposal/Contract/SOP/Review). Search by title/client. Preview in modal. Download formatted view.

### 16.2 CSV Import & Data Export
**Backend functions: `importContacts`, `exportData`**

- **Import**: drag-drop CSV → field mapping UI → preview 10 rows → confirm → import with result summary (created/updated/skipped/errors)
- **Export**: "Export CSV" button on every list page. Column selector dialog. Date range filter. Generates download.

### 16.3 Custom Fields Management
**Backend functions: `getCustomFieldDefinitions`, `saveCustomFieldDefinition`**

**New DB table: `custom_field_definitions`** — id, entity_type (contact/deal/product), field_name, field_label, field_type (text/number/date/select/boolean), options_json, required, active, sort_order, created_at

**UI (Settings → Custom Fields tab):** Field builder per entity type. Custom fields render dynamically on edit forms. Filterable in list views.

### 16.4 Vendor Management UI
**Backend functions: `saveVendor`, `getVendorDetails`**

**UI:** Vendors tab on Finance page. Vendor cards with total spend trend, open bills count, category. Vendor detail: complete bill history, spend over time (line chart), payment terms, contact info. "Add Bill" from vendor detail.

### 16.5 AI Sales Coach
**Backend function: `generateSalesCoaching`**

Post-call AI coaching feedback:
- What went well (discovery, rapport, objection handling specifics)
- Improvement areas with concrete examples
- Missed signals or opportunities in the conversation
- Prep guide for the next interaction with this contact
- Training recommendations from knowledge base

**UI:** "Coach" tab on call log detail. Weekly coaching digest per rep aggregated across all their calls.

### 16.6 Customer Satisfaction & NPS
**Backend functions: `saveNpsResponse`, `getNpsSummary`, `generateNpsSurvey`**

**New DB table: `nps_responses`** — id, contact_id, score (0–10), verbatim, themes_ai, survey_id, sent_at, responded_at

**UI:** NPS score gauge on Dashboard. NPS tab on CRM contact detail. Automated trigger: 30 days after deal closes → generate + send NPS survey. Trend chart on Analytics page.

### 16.7 AI Business Health Score
**Backend function: `calculateHealthScore`**

Composite 0–100 score across 8 weighted dimensions:
1. Revenue Health (25%) — MRR trend, collection rate, AR aging
2. Pipeline Health (20%) — coverage ratio, win rate trend, deal age
3. Operations Health (15%) — task completion, overdue rate, SLA adherence
4. Team Health (10%) — utilization, review scores, PTO usage
5. Customer Health (15%) — NPS trend, churn risk, engagement rate
6. AI Workforce Health (5%) — agent uptime, resolution rate, kernel latency
7. Financial Health (5%) — cash runway, budget adherence, AP aging
8. Market Position (5%) — competitive threat level, market score trend

Returns score + dimension breakdown + AI narrative + top 3 improvement recommendations.

**UI:** Hero card on Dashboard with animated gauge. 8-dimension radar/spider chart. AI narrative. Drill-down links per dimension. Score trend (7-day sparkline).

### 16.8 Dashboard Widget Customization
**Backend functions: `getDashboardConfig`, `saveDashboardConfig`**

Per-user widget preferences stored in system_settings:
- Choose which panels appear
- Reorder by drag-and-drop
- Date range for KPI comparisons (7d / 30d / 90d)
- Pin specific contacts/deals/tasks as "watched items"
- Compact vs detailed view mode

---

## CROSS-CUTTING IMPROVEMENTS

### Database Additions (Complete List)
```sql
expenses                    -- employee expense tracking
recurring_invoice_templates -- recurring billing automation
pto_requests                -- leave request management
employee_skills             -- competency matrix
employee_goals              -- OKR/goal tracking
knowledge_item_versions     -- KB version history
agent_prompt_versions       -- prompt A/B testing
email_templates             -- reusable message templates
ai_alerts                   -- proactive alert queue
audit_log                   -- immutable system audit trail
scheduled_jobs              -- cron-style automation jobs
webhooks                    -- outbound webhook registry
market_score_history        -- competitive position trend
segments                    -- dynamic contact groups
contact_activities          -- unified per-contact activity timeline
agent_chains                -- multi-agent pipeline definitions
support_tickets             -- formal support queue
contracts                   -- contract lifecycle management
projects                    -- project management container
documents                   -- generated document library
nps_responses               -- customer satisfaction tracking
custom_field_definitions    -- extensible entity fields
```
*Total new tables: 22 → bringing total to 60 tables*

### Param Type Safety (Systematic Hardening — Required)
The HTTP 403 production errors on `getTimeData` and `getCallLogs` revealed a systemic issue: all-optional Params types fail Retool's runtime validation. Every existing function must be audited:
- Each optional field typed as `T | string | null`
- Explicit normalization at function entry point
- Default values established before first DB operation
This is not enhancement work — it is correctness work. Must be done before each function is considered production-stable.

### The Three Orphaned Tables
`automations` (0 rows), `campaigns` (0 rows), `messages` (0 rows) represent the most revenue-generating surfaces in the system. These tables have infrastructure but no write path, no read path with real data, and no automation triggers. Phase 2 (Automation Engine) and Phase 5 (Communications) must treat these as P0 — they are the most consequential gap in the current build.

### Missing Sidebar Routes (To Add to Layout.tsx)
```
/support      — Support Queue        → Communications section
/projects     — Projects             → Operations section
/analytics    — Analytics Center     → Command section  
/briefing     — AI Briefing          → Command section
/automation   — Automation Builder   → AI Workforce section
/documents    — Document Library     → new Documents section
/reports      — Report Builder       → Command section
/search       — Search Results       → (activated by header bar)
/crm/:id      — Contact Detail       → (linked from CRM cards)
```

### Performance Strategy
- `getDashboardData` (10 parallel queries) → materialize KPI view refreshed every 5 minutes
- `synthesizeBlueprint` → cache 24h, invalidate on knowledge_items change
- `analyzeMarket` → cache 6h
- `getCrmData` pipeline stats → cache 1h
- `getAgentAnalytics` → pre-aggregate hourly, serve from materialized stats table

---

## IMPLEMENTATION PRIORITY MATRIX

| Phase | Description | Impact | Effort | Priority |
|-------|-------------|--------|--------|----------|
| 1 | Complete Write Paths | Critical | Medium | **P0** |
| 2 | Automation Engine | Transformational | High | **P0** |
| 16.7 | Business Health Score | Flagship | Medium | **P0** |
| 12 | Contract Management | Critical Gap | Medium | **P1** |
| 13 | Support Ticket System | Critical Gap | Medium | **P1** |
| 14 | Calendar Grid View | UX Critical | Low | **P1** |
| 16.2 | CSV Import/Export | Table Stakes | Low | **P1** |
| 16.4 | Vendor Management | Finance Gap | Low | **P1** |
| 10 | UX Excellence | High | Medium | **P1** |
| 3 | Analytics Dashboards | High | Medium | **P1** |
| 6 | Agent System Deepening | Differentiating | Medium | **P1** |
| 4 | Knowledge Deepening | Foundation | Medium | **P2** |
| 5 | Communications Deepening | Revenue | Medium | **P2** |
| 7 | Receptionist Deepening | Conversion | Low | **P2** |
| 9 | System Administration | Stability | Medium | **P2** |
| 15 | Project Management | High Value | Medium | **P2** |
| 16.1 | Document Library | Foundation | Low | **P2** |
| 16.3 | Custom Fields | Flexibility | Medium | **P2** |
| 16.5 | AI Sales Coach | Differentiating | Medium | **P2** |
| 16.6 | NPS Tracking | Customer Intel | Low | **P2** |
| 11 | New Pages | Completeness | Medium | **P3** |
| 8 | Market Intel Deepening | Strategic | Low | **P3** |
| 16.8 | Dashboard Customization | Premium UX | Low | **P3** |

---

## FINAL DOMAIN COVERAGE CHECKLIST

| Domain | Read | Write | AI | Auto | Analytics | Status |
|--------|------|-------|----|------|-----------|--------|
| Dashboard | ✅ | N/A | 🔲 Briefing | 🔲 Alerts | 🔲 Trends | **Partial** |
| CRM / Contacts | ✅ | 🔲 Deal CRUD | 🔲 Lead Score | 🔲 Timeline | 🔲 Cohorts | **Partial** |
| Sales / Pipeline | ✅ | 🔲 saveDeal | 🔲 Forecast | 🔲 Follow-up | 🔲 Win/Loss | **Partial** |
| Proposals | ✅ | 🔲 Status update | ✅ Generate | 🔲 Auto follow-up | 🔲 Accept rate | **Partial** |
| Contracts | 🔲 | 🔲 | 🔲 Generate | 🔲 Renewal alert | 🔲 | **Missing** |
| Finance / Invoicing | ✅ | 🔲 Mark paid | ✅ Generate | 🔲 Reminders | 🔲 Cash flow | **Partial** |
| Expenses | 🔲 | 🔲 | 🔲 Categorize | 🔲 | 🔲 | **Missing** |
| Accounts Payable | ✅ | 🔲 Approve | 🔲 | 🔲 | 🔲 Aging | **Partial** |
| Payroll | ✅ | 🔲 Approve run | 🔲 | 🔲 | 🔲 | **Partial** |
| Revenue Analytics | 🔲 | N/A | 🔲 Forecast | 🔲 | 🔲 Charts | **Missing** |
| Products/Services | ✅ | ✅ | 🔲 Pricing AI | 🔲 | 🔲 | **Good** |
| Tasks | ✅ | 🔲 Delete/Bulk | 🔲 Prioritize | 🔲 | 🔲 Metrics | **Partial** |
| Projects | 🔲 | 🔲 | 🔲 Plan gen | 🔲 | 🔲 | **Missing** |
| Appointments | ✅ | ✅ | 🔲 Scheduler | 🔲 Reminders | 🔲 | **Partial** |
| Calendar Grid | 🔲 | 🔲 | N/A | N/A | N/A | **Missing** |
| Time & Attendance | ✅ | ✅ Clock | 🔲 | 🔲 | 🔲 Pay period | **Partial** |
| PTO Management | 🔲 | 🔲 | 🔲 | 🔲 | 🔲 | **Missing** |
| People / HR | ✅ | 🔲 Employee CRUD | ✅ Reviews | 🔲 Onboarding | 🔲 Org chart | **Partial** |
| Onboarding | ✅ | 🔲 Step update | 🔲 | 🔲 Task trigger | 🔲 | **Partial** |
| Performance | ✅ | 🔲 | ✅ Generate | 🔲 | 🔲 Trends | **Partial** |
| Support Tickets | 🔲 | 🔲 | 🔲 Triage | 🔲 SLA alerts | 🔲 | **Missing** |
| Knowledge Base | ✅ | ✅ | ✅ Blueprint | 🔲 Auto-sync | 🔲 Gap analysis | **Good** |
| AI Agents | ✅ | ✅ | ✅ Chat | 🔲 Chains | 🔲 Analytics | **Good** |
| Kernel Runtime | ✅ | N/A | ✅ Route | 🔲 Agent-to-agent | 🔲 | **Partial** |
| AI Receptionist | ✅ | 🔲 Config | ✅ Chat | 🔲 CRM pipeline | 🔲 | **Partial** |
| Email Hub | ✅ | 🔲 Send/Rules | ✅ Compose | 🔲 Auto-reply | 🔲 Open rates | **Partial** |
| Communications | ✅ | 🔲 Campaigns | ✅ Content | 🔲 Sequences | 🔲 | **Partial** |
| Call Logs | ✅ | 🔲 Save new call | 🔲 Coaching | 🔲 Follow-up | 🔲 Sentiment trend | **Partial** |
| Market Intel | ✅ | 🔲 CRUD | ✅ Analyze | 🔲 Daily scan | 🔲 Score trend | **Partial** |
| Ad Campaigns | ✅ | 🔲 Save/update | 🔲 Optimize | 🔲 | ✅ ROAS metrics | **Partial** |
| System Admin | ✅ | 🔲 Resolve events | ✅ Integrity check | 🔲 Scheduled jobs | 🔲 | **Partial** |
| API/MCP | ✅ | 🔲 Test/connect | 🔲 | 🔲 | 🔲 | **Partial** |
| Audit Trail | 🔲 | N/A | N/A | N/A | 🔲 | **Missing** |
| Settings | ✅ | ✅ | 🔲 | 🔲 | N/A | **Good** |
| Vendor Management | 🔲 | 🔲 | 🔲 | 🔲 | 🔲 | **Missing** |
| Document Library | 🔲 | 🔲 | N/A | N/A | N/A | **Missing** |
| NPS / Satisfaction | 🔲 | 🔲 | 🔲 | 🔲 | 🔲 | **Missing** |
| Business Health Score | 🔲 | N/A | 🔲 | N/A | 🔲 | **Missing** |
| CSV Import/Export | 🔲 | N/A | N/A | N/A | N/A | **Missing** |
| Contract Management | 🔲 | 🔲 | 🔲 Generate | 🔲 Renewal | 🔲 | **Missing** |

**Legend:** ✅ Implemented · 🔲 Not yet implemented

**Summary:** 4 domains "Good" · 22 domains "Partial" · 12 domains "Missing entirely"

---

## METRICS FOR SUCCESS
*When this plan is fully implemented, the system achieves:*

- **Zero orphaned tables** — every DB table has a full read + write + AI + automation path
- **AI is proactive in all 34 domains** — surfaces insights, drafts actions, alerts anomalies without being asked
- **Every domain has full CRUD** — nothing is read-only that should be writable
- **Agent collaboration is multi-hop** with observable reasoning chains per session
- **Every KPI has a trend comparison** vs prior period (no isolated point-in-time numbers)
- **Contracts, support tickets, and projects** exist as first-class business objects
- **Business Health Score** — the single number an owner looks at to know how things are going
- **New SMB deployment** from template in under 30 minutes
- **Zero manual processes** that could be automated remain as manual
- **Every form has "AI Fill"** — data entry is optional, not required

---
*Plan version 2.0 — Second-pass domain audit completed*
*41 existing functions → 120+ target functions (+79 new)*
*19 existing pages → 28+ target pages (+9 new)*
*38 existing tables → 60+ target tables (+22 new)*
*Domains with full implementation: 4 → target: 34 (100%)*
