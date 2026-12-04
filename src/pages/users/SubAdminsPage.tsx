import {FormEvent, useEffect, useState} from 'react'
import {AlertCircle, CheckCircle2, Pencil, Plus, UserPlus, Users, X} from 'lucide-react'
import PortalSidebar from '../../components/PortalSidebar'
import PortalHeader from '../../components/PortalHeader'
import {api} from '../../lib/api'
import {PortalAccount} from '../../components/RequireAuth'
import './admin-pages.css'

type SubAdmin={id:string;name:string;email:string;role:string;institution:string;status:string;permissions:string[]}
type Notice={title:string;message:string;kind:'success'|'error'|'info'}
const privilegeOptions:[string,string][]=[['students:read','View student records'],['students:write','Manage student profiles'],['admissions:write','Manage admissions and programmes'],['academics:write','Manage academic records'],['loans:write','Manage student loans'],['scholarships:write','Manage scholarships'],['support:write','Manage student support']]

export default function SubAdminsPage(){
    const [mobile,setMobile]=useState(false),[search,setSearch]=useState(''),[current,setCurrent]=useState<PortalAccount|null>(null),[rows,setRows]=useState<SubAdmin[]>([])
    const [name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[permissions,setPermissions]=useState<string[]>(['students:read'])
    const [editDraft,setEditDraft]=useState({name:'',email:''}),[editing,setEditing]=useState<SubAdmin|null>(null)
    const [localPassword,setLocalPassword]=useState(false),[notice,setNotice]=useState<Notice|null>(null),[loading,setLoading]=useState(false),[busyId,setBusyId]=useState<string|null>(null),[modal,setModal]=useState(false)
    const announce=(message:string,kind:Notice['kind']='success',title?:string)=>setNotice({title:title||(kind==='error'?'Something went wrong':kind==='info'?'Sub-admin already created':'Sub-admin updated'),message,kind})
    const filteredRows=rows.filter(user=>`${user.name} ${user.email} ${user.role} ${user.status} ${(user.permissions||[]).join(' ')}`.toLowerCase().includes(search.trim().toLowerCase()))

    useEffect(()=>{if(!notice)return;const timeout=window.setTimeout(()=>setNotice(null),3600);return()=>window.clearTimeout(timeout)},[notice])
    useEffect(()=>{
        let active=true
        Promise.all([api<{user:PortalAccount}>('/auth/me'),api<{users:SubAdmin[]}>('/users'),api<{localPassword:boolean}>('/auth/config')])
            .then(([session,result,config])=>{if(!active)return;setCurrent(session.user);setRows(result.users.filter(user=>user.role==='Institution staff'));setLocalPassword(config.localPassword)})
            .catch(error=>{if(active)announce(error instanceof Error?error.message:'Sub-admin accounts could not be loaded.','error','Sub-admins could not be loaded')})
        return()=>{active=false}
    },[])

    function togglePermission(permission:string){setPermissions(current=>current.includes(permission)?current.filter(item=>item!==permission):[...current,permission])}
    function openEdit(user:SubAdmin){setEditing(user);setEditDraft({name:user.name,email:user.email})}

    async function create(event:FormEvent){
        event.preventDefault();setLoading(true)
        try{
            const result=await api<{user:SubAdmin}>('/users',{method:'POST',body:JSON.stringify({name,email,role:'Institution staff',institutionId:current?.institutionId,permissions,...(localPassword?{password}:{})})})
            setRows(existing=>[result.user,...existing]);setName('');setEmail('');setPassword('');setPermissions(['students:read']);setModal(false)
            announce(`${result.user.name} has been added to the sub-admin list.`,'success','Sub-admin created')
        }catch(error){
            const message=error instanceof Error?error.message:'Sub-admin account could not be created.'
            if(/already.*(created|exist)|duplicate|unique/i.test(message)){
                try{
                    const result=await api<{users:SubAdmin[]}>('/users'),subAdmins=result.users.filter(user=>user.role==='Institution staff')
                    setRows(subAdmins)
                    const existing=subAdmins.find(user=>user.email.trim().toLowerCase()===email.trim().toLowerCase())
                    if(existing){setModal(false);announce(`An account for ${existing.email} is already in your institution's sub-admin list.`,'info','Sub-admin already created')}
                    else announce(message,'error','Sub-admin could not be created')
                }catch{announce('The account may already exist, but its current status could not be confirmed. Refresh the list and try again.','error','Could not confirm sub-admin')}
            }else announce(message,'error','Sub-admin could not be created')
        }finally{setLoading(false)}
    }

    async function saveEdit(event:FormEvent){
        event.preventDefault();if(!editing)return;setBusyId(editing.id)
        try{
            const result=await api<{user:SubAdmin}>(`/users/${editing.id}`,{method:'PATCH',body:JSON.stringify({name:editDraft.name,email:editDraft.email})})
            setRows(existing=>existing.map(user=>user.id===editing.id?result.user:user));setEditing(null)
            announce(`${result.user.name}'s name and email have been updated.`,'success','Sub-admin updated')
        }catch(error){announce(error instanceof Error?error.message:'Sub-admin details could not be saved.','error','Update failed')}
        finally{setBusyId(null)}
    }

    return <div className="app-shell admin-shell"><PortalSidebar open={mobile} onClose={()=>setMobile(false)}/><main className="dashboard-main">
        <PortalHeader title="Institution Sub-admins" onMobileMenu={()=>setMobile(true)} search={search} onSearchChange={setSearch} searchPlaceholder="Search sub-admins..."/>
        <div className="dashboard-content">
            <div className="dashboard-heading"><div><div className="welcome-line"><span className="status-dot"/> INSTITUTION ACCESS</div><h1>Institution Sub-admins</h1><p>Manage staff access for {current?.institution||'your approved institution'}.</p></div><div className="heading-actions"><button className="button button-primary" onClick={()=>setModal(true)}><Plus size={16}/> Create sub-admin</button></div></div>
            {notice&&<div className={`student-toast ${notice.kind==='error'?'student-error':''}`} role={notice.kind==='error'?'alert':'status'} aria-live={notice.kind==='error'?'assertive':'polite'}>{notice.kind==='error'?<AlertCircle size={19}/>:<CheckCircle2 size={19}/>}<span><strong>{notice.title}.</strong> {notice.message}</span><button type="button" onClick={()=>setNotice(null)} aria-label="Dismiss notification"><X size={15}/></button></div>}
            <section className="panel admin-panel"><div className="admin-panel-head"><div><h2>Sub-admin accounts</h2><p>{filteredRows.length} of {rows.length} accounts at this institution</p></div><Users size={20}/></div>
                <div className="admin-table-scroll subadmin-table-scroll"><table><thead><tr><th>NAME</th><th>EMAIL</th><th>STATUS</th><th>PRIVILEGES</th><th>ACTIONS</th></tr></thead><tbody>{filteredRows.map(user=><tr key={user.id}>
                    <td><strong>{user.name}</strong></td><td>{user.email}</td><td><span className={`admin-status ${user.status.toLowerCase()}`}>{user.status}</span></td>
                    <td>{(user.permissions||[]).map(permission=>privilegeOptions.find(([key])=>key===permission)?.[1]).filter(Boolean).join(', ')||'None assigned'}</td>
                    <td><div className="school-actions"><button type="button" className="admin-inline" onClick={()=>openEdit(user)} disabled={busyId===user.id}><Pencil size={14}/> Edit name / email</button></div></td>
                </tr>)}</tbody></table>{filteredRows.length===0&&<p className="admin-note">{rows.length===0?'No sub-admin accounts yet.':'No accounts match your search.'}</p>}</div>
            </section>
        </div>
    </main>
    {modal&&<div className="admin-modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&!loading)setModal(false)}}><section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="subadmin-modal-title"><button className="admin-modal-close" type="button" onClick={()=>setModal(false)} aria-label="Close"><X size={18}/></button><span className="welcome-line">INSTITUTION ACCESS</span><h2 id="subadmin-modal-title">Create sub-admin</h2><p>This account will only access {current?.institution||'your approved institution'} and the privileges selected below.</p><form className="admin-form" onSubmit={create}><label>Full name<input required minLength={2} value={name} onChange={event=>setName(event.target.value)} autoComplete="name"/></label><label>Work email<input required type="email" value={email} onChange={event=>setEmail(event.target.value)} autoComplete="email"/></label>{localPassword&&<label>Temporary password<input required type="password" minLength={12} value={password} onChange={event=>setPassword(event.target.value)} autoComplete="new-password"/><small>At least 12 characters.</small></label>}<fieldset className="subadmin-permissions"><legend>Privileges</legend>{privilegeOptions.map(([key,label])=><label key={key}><input type="checkbox" checked={permissions.includes(key)} onChange={()=>togglePermission(key)}/>{label}</label>)}</fieldset><button className="button button-primary" disabled={loading}><UserPlus size={16}/>{loading?'Creating…':'Create sub-admin'}</button></form></section></div>}
    {editing&&<div className="admin-modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&!busyId)setEditing(null)}}><section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="subadmin-edit-title"><button className="admin-modal-close" type="button" onClick={()=>setEditing(null)} aria-label="Close" disabled={Boolean(busyId)}><X size={18}/></button><span className="welcome-line">INSTITUTION ACCESS</span><h2 id="subadmin-edit-title">Edit sub-admin details</h2><p>Update this staff member's name and email address.</p><form className="admin-form" onSubmit={saveEdit}><label>Full name<input required minLength={2} value={editDraft.name} onChange={event=>setEditDraft({...editDraft,name:event.target.value})} autoComplete="name"/></label><label>Work email<input required type="email" value={editDraft.email} onChange={event=>setEditDraft({...editDraft,email:event.target.value})} autoComplete="email"/></label><div className="school-actions"><button type="button" className="tor-button secondary" onClick={()=>setEditing(null)} disabled={Boolean(busyId)}>Cancel</button><button className="button button-primary" disabled={Boolean(busyId)}><Pencil size={15}/>{busyId?'Saving…':'Save changes'}</button></div></form></section></div>}
    </div>
}
