import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Download } from 'lucide-react'
import PortalWorkspace from './PortalWorkspace.tsx'
import PortalSidebar from '../../components/PortalSidebar.tsx'
import PortalHeader from '../../components/PortalHeader.tsx'

const institutions = [
    {name: 'University of Lagos', type: 'Federal University', state: 'Lagos', students: '48,260', status: 'Connected'},
    {
        name: 'Ahmadu Bello University',
        type: 'Federal University',
        state: 'Kaduna',
        students: '42,810',
        status: 'Connected'
    },
    {
        name: 'Federal Polytechnic, Ilaro',
        type: 'Federal Polytechnic',
        state: 'Ogun',
        students: '18,420',
        status: 'Review needed'
    },
    {
        name: 'University of Nigeria, Nsukka',
        type: 'Federal University',
        state: 'Enugu',
        students: '39,120',
        status: 'Connected'
    },
    {
        name: 'Yaba College of Technology',
        type: 'Federal Polytechnic',
        state: 'Lagos',
        students: '16,740',
        status: 'Connected'
    },
]

function DashboardPage() {
    const [search, setSearch] = useState('')
    const [mobileOpen, setMobileOpen] = useState(false)
    const location = useLocation()
    const active = location.pathname === '/institutions' ? 'Institutions' : location.pathname === '/kpis' ? 'KPI Management' : location.pathname === '/policies' ? 'Policy management' : location.pathname === '/reports' ? 'Reports' : 'Overview'
    const filtered = institutions.filter(i => `${i.name} ${i.type} ${i.state}`.toLowerCase().includes(search.toLowerCase()))
    return <div className="app-shell">
        <PortalSidebar open={mobileOpen} onClose={() => setMobileOpen(false)}/>
        <main className="dashboard-main">
            <PortalHeader title={active} onMobileMenu={()=>setMobileOpen(true)} search={search} onSearchChange={setSearch} showShortcut/>
            <div className="dashboard-content">
                <div className="dashboard-heading">
                    <div>
                        <div className="welcome-line"><span className="status-dot"/> NATIONAL TERTIARY EDUCATION
                            OVERVIEW
                        </div>
                        <h1>Good morning, Admin <span>✦</span></h1>
                        <p>Here is what's happening across the tertiary education sector.</p>
                    </div>
                    <div className="heading-actions">
                        <button className="button button-outline" onClick={() => window.print()}><Download
                            size={16}/> Export overview
                        </button>
                        </div>
                </div>
                {<PortalWorkspace title={active} search={search}/> }
            </div>
        </main>
    </div>
}

export default DashboardPage



