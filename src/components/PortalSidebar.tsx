import {useState} from 'react'
import {Link, NavLink} from 'react-router-dom'
import {Activity, ArrowRight, BookOpen, Building2, ChevronDown, CircleHelp, FileBarChart, GraduationCap, Landmark, LayoutDashboard, LogOut, Settings2, Users, X} from 'lucide-react'
import logo from '../assets/img/coat-of-arms-png.png'
import LogoutConfirmationModal from './LogoutConfirmationModal'

export default function PortalSidebar({open,onClose}:{open:boolean;onClose:()=>void}){
    const [logoutOpen,setLogoutOpen]=useState(false)
    const items=[
        {label:'Overview',to:'/dashboard',icon:LayoutDashboard},
        {label:'Institutions',to:'/institutions',icon:Building2},
        {label:'Students',to:'/students',icon:GraduationCap},
        {label:'KPI Management',to:'/kpis',icon:Activity},
        {label:'Policy Management',to:'/policies',icon:BookOpen},
        {label:'Reports',to:'/reports',icon:FileBarChart},
    ]
    let account={name:'Admin Officer',role:'Portal administrator'}
    try{account={...account,...JSON.parse(localStorage.getItem('tms-current-user')||'{}')}}catch{/* Use the default demo identity until the account API is configured. */}
    const initials=account.name.split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase()
    let productLabel='TERTIARY MANAGEMENT'
    try{productLabel=JSON.parse(localStorage.getItem('tms-app-settings')||'{}').shortName||productLabel}catch{/* Keep the standard product label if cached settings are invalid. */}
    return <>
        {open&&<button className="mobile-overlay" onClick={onClose} aria-label="Close menu"/>}
        <aside className={`sidebar ${open?'sidebar-open':''}`}>
            <div className="sidebar-brand"><Link to="/" className="brand"><span className="brand-mark"><img src={logo} style={{height:50,width:60,borderRadius:50}} alt="TMS logo"/></span><span className="brand-copy"><b>{productLabel}</b></span></Link><button className="sidebar-close" onClick={onClose} aria-label="Close navigation"><X size={18}/></button></div>
            <div className="workspace-label">WORKSPACE</div>
            <div className="workspace-select"><span className="workspace-icon"><Landmark size={17}/></span><span><strong>National overview</strong><small>Federal workspace</small></span><ChevronDown size={15}/></div>
            <div className="side-section-label">ANALYTICS</div>
            <nav className="side-nav">{items.map(item=><NavLink key={item.to} to={item.to} end={item.to==='/dashboard'} onClick={onClose} className={({isActive})=>`side-link ${isActive?'side-link-active':''}`}><item.icon size={18}/><span>{item.label}</span>{item.label==='Reports'&&<span className="side-new">NEW</span>}</NavLink>)}</nav>
            <div className="side-section-label manage-label">MANAGE</div>
            {account.role==='Institution administrator'&&<NavLink to="/sub-admins" onClick={onClose} className={({isActive})=>`side-link ${isActive?'side-link-active':''}`}><Users size={18}/><span>Institution Sub-admins</span></NavLink>}
            {['Super admin','Ministry administrator','Administrator'].includes(account.role)&&<NavLink to="/users" onClick={onClose} className={({isActive})=>`side-link ${isActive?'side-link-active':''}`}><Users size={18}/><span>User Administration</span></NavLink>}
            {['Super admin','Ministry administrator','Administrator'].includes(account.role)&&<NavLink to="/settings" onClick={onClose} className={({isActive})=>`side-link ${isActive?'side-link-active':''}`}><Settings2 size={18}/><span>System Settings</span></NavLink>}
            <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><strong>Need a hand?</strong><p>Find your way around the TMS workspace.</p><a href="mailto:tms-support@example.gov.ng">Visit help centre <ArrowRight size={13}/></a></div><div className="profile-row"><div className="profile-avatar">{initials}</div><div className="profile-text"><strong>{account.name}</strong><small>{account.role}</small></div><button type="button" title="Sign out" aria-label="Sign out" onClick={()=>setLogoutOpen(true)}><LogOut size={17}/></button></div></div>
        </aside>
        <LogoutConfirmationModal open={logoutOpen} onClose={()=>setLogoutOpen(false)}/>
    </>
}
