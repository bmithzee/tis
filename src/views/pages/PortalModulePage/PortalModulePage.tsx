import {useState} from 'react'
import {Download} from 'lucide-react'
import PortalSidebar from '../../../components/PortalSidebar.tsx'
import PortalHeader from '../../../components/PortalHeader.tsx'
import PortalWorkspace from '../../../pages/dashboard/PortalWorkspace.tsx'

export default function PortalModulePage({title}:{title:string}){
    const[search,setSearch]=useState(''),[mobileOpen,setMobileOpen]=useState(false)
    const overview=title==='Overview'
    return <div className="app-shell"><PortalSidebar open={mobileOpen} onClose={()=>setMobileOpen(false)}/><main className="dashboard-main"><PortalHeader title={title} onMobileMenu={()=>setMobileOpen(true)} search={search} onSearchChange={setSearch} showShortcut/><div className="dashboard-content"><div className="dashboard-heading"><div><div className="welcome-line"><span className="status-dot"/> {overview?'NATIONAL TERTIARY EDUCATION OVERVIEW':'WORKSPACE · '+title.toUpperCase()}</div><h1>{overview?'Good morning, Admin':title}</h1><p>{overview?"Here is what's happening across the tertiary education sector.":`Manage ${title.toLowerCase()} across the tertiary management workspace.`}</p></div>{overview&&<div className="heading-actions"><button className="button button-outline" onClick={()=>window.print()}><Download size={16}/> Export overview</button></div>}</div><PortalWorkspace title={title} search={search}/></div></main></div>
}
