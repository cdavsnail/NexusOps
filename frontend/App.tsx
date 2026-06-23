
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import KnowledgeBase from './pages/KnowledgeBase'
import KernelRuntime from './pages/KernelRuntime'
import Tasks from './pages/Tasks'
import Appointments from './pages/Appointments'
import TimeAttendance from './pages/TimeAttendance'
import CRM from './pages/CRM'
import CallLogs from './pages/CallLogs'
import Communications from './pages/Communications'
import AgentStudio from './pages/AgentStudio'
import Settings from './pages/Settings'
import Finance from './pages/Finance'
import SalesHub from './pages/SalesHub'
import People from './pages/People'
import MarketIntel from './pages/MarketIntel'
import ServicesProducts from './pages/ServicesProducts'
import SystemAdmin from './pages/SystemAdmin'
import AIReceptionist from './pages/AIReceptionist'
import EmailHub from './pages/EmailHub'

export default function App() {
  return (
    <Layout>
      <Routes>
        {/* Command */}
        <Route path="/" element={<Dashboard />} />

        {/* Sales & Revenue */}
        <Route path="/sales" element={<SalesHub />} />
        <Route path="/crm" element={<CRM />} />
        <Route path="/calls" element={<CallLogs />} />
        <Route path="/receptionist" element={<AIReceptionist />} />

        {/* Finance */}
        <Route path="/finance" element={<Finance />} />
        <Route path="/products" element={<ServicesProducts />} />

        {/* Operations */}
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/appointments" element={<Appointments />} />
        <Route path="/time" element={<TimeAttendance />} />

        {/* People */}
        <Route path="/people" element={<People />} />

        {/* Intelligence */}
        <Route path="/knowledge" element={<KnowledgeBase />} />
        <Route path="/market" element={<MarketIntel />} />

        {/* AI Workforce */}
        <Route path="/agents" element={<AgentStudio />} />
        <Route path="/kernel" element={<KernelRuntime />} />

        {/* Communications */}
        <Route path="/email" element={<EmailHub />} />
        <Route path="/comms" element={<Communications />} />

        {/* System */}
        <Route path="/system" element={<SystemAdmin />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Layout>
  )
}
