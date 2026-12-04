import {FormEvent, useEffect, useMemo, useState} from 'react'
import {BookOpen, Check, ChevronRight, CircleAlert, Clock3, FilePlus2, Filter, Landmark, Plus, Search, ShieldCheck, Target, X} from 'lucide-react'
import PortalHeader from '../../../components/PortalHeader.tsx'
import PortalSidebar from '../../../components/PortalSidebar.tsx'
import {api, loadResource, saveResource} from '../../../lib/api'
import './PolicyManagementPage.css'

type PolicyStatus = 'Draft' | 'Under review' | 'Approved'
type PolicyFocus = 'Admissions & access' | 'Academic performance' | 'Student loans' | 'Scholarships & finance' | 'Institutional capacity'
type Policy = {name: string; objective: string; owner: string; status: PolicyStatus; updated: string; focus?: PolicyFocus}
type Account = {role: string; permissions?: string[]}
const focusAreas: PolicyFocus[] = ['Admissions & access', 'Academic performance', 'Student loans', 'Scholarships & finance', 'Institutional capacity']

function mayManage(account: Account) {
    return ['Super admin', 'Administrator'].includes(account.role) ||
        (account.role === 'Ministry administrator' && (account.permissions || []).includes('settings:manage'))
}

export default function PolicyManagementPage() {
    const [mobileOpen, setMobileOpen] = useState(false)
    const [search, setSearch] = useState('')
    const [policies, setPolicies] = useState<Policy[]>([])
    const [account, setAccount] = useState<Account | null>(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [notice, setNotice] = useState('')
    const [statusFilter, setStatusFilter] = useState('All statuses')
    const [createOpen, setCreateOpen] = useState(false)
    const [draft, setDraft] = useState({name: '', focus: focusAreas[0], objective: '', owner: '' as string})
    const canManage = account ? mayManage(account) : false

    useEffect(() => {
        let active = true
        Promise.all([loadResource<Policy[]>('policies').catch(error => {
            if (active) setNotice(error instanceof Error ? error.message : 'Policy information could not be loaded.')
            return {data: null}
        }), api<{user: Account}>('/auth/me')])
            .then(([policyData, session]) => {
                if (!active) return
                setPolicies(policyData.data || [])
                setAccount(session.user)
            })
            .catch(error => {
                if (active) setNotice(error instanceof Error ? error.message : 'Policy information could not be loaded.')
            })
            .finally(() => { if (active) setLoading(false) })
        return () => { active = false }
    }, [])

    useEffect(() => {
        if (!createOpen) return
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !saving) setCreateOpen(false)
        }
        window.addEventListener('keydown', closeOnEscape)
        return () => window.removeEventListener('keydown', closeOnEscape)
    }, [createOpen, saving])

    const counts = useMemo(() => ({
        total: policies.length,
        draft: policies.filter(policy => policy.status === 'Draft').length,
        review: policies.filter(policy => policy.status === 'Under review').length,
        approved: policies.filter(policy => policy.status === 'Approved').length,
    }), [policies])
    const visiblePolicies = useMemo(() => policies.filter(policy => {
        const matchesStatus = statusFilter === 'All statuses' || policy.status === statusFilter
        const query = search.trim().toLowerCase()
        const matchesSearch = !query || `${policy.name} ${policy.objective} ${policy.owner} ${policy.focus || ''}`.toLowerCase().includes(query)
        return matchesStatus && matchesSearch
    }), [policies, search, statusFilter])

    async function persist(next: Policy[]): Promise<boolean> {
        setSaving(true)
        try {
            await saveResource('policies', next)
            setPolicies(next)
            setNotice('Policy register saved.')
            return true
        } catch (error) {
            setNotice(error instanceof Error ? error.message : 'Policy changes could not be saved.')
            return false
        } finally {
            setSaving(false)
        }
    }

    async function createPolicy(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!canManage || saving) return
        const next = [{...draft, name: draft.name.trim(), objective: draft.objective.trim(), owner: draft.owner.trim(), status: 'Draft' as const, updated: new Date().toISOString().slice(0, 10)}, ...policies]
        if (await persist(next)) {
            setDraft({name: '', focus: focusAreas[0], objective: '', owner: ''})
            setCreateOpen(false)
        }
    }

    function advance(index: number) {
        if (!canManage || saving) return
        const policy = visiblePolicies[index]
        const originalIndex = policies.indexOf(policy)
        if (originalIndex < 0 || policy.status === 'Approved') return
        const nextStatus: PolicyStatus = policy.status === 'Draft' ? 'Under review' : 'Approved'
        const next = policies.map((item, itemIndex) => itemIndex === originalIndex ? {...item, status: nextStatus, updated: new Date().toISOString().slice(0, 10)} : item)
        void persist(next)
    }

    return <div className="app-shell"><PortalSidebar open={mobileOpen} onClose={() => setMobileOpen(false)}/><main className="dashboard-main">
        <PortalHeader title="Policy Management" onMobileMenu={() => setMobileOpen(true)} search={search} onSearchChange={setSearch} searchPlaceholder="Search policies..."/>
        <div className="dashboard-content policy-page">
            <div className="dashboard-heading"><div><div className="welcome-line"><span className="status-dot"/> NATIONAL POLICY WORKSPACE</div><h1>Policy Management</h1><p>Create and track policies that improve access, student outcomes, and tertiary education financing.</p></div>{canManage&&<div className="heading-actions"><button type="button" className="button button-primary" onClick={()=>setCreateOpen(true)}><Plus size={16}/> Create policy</button></div>}</div>
            {notice && <div className={`policy-notice ${notice.includes('could not') || notice.includes('failed') ? 'is-error' : ''}`} role="status"><span>{notice.includes('could not') || notice.includes('failed') ? <CircleAlert size={17}/> : <Check size={17}/>}</span>{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss message">×</button></div>}
            <section className="policy-summary" aria-label="Policy status summary">
                <SummaryCard icon={<BookOpen/>} label="Total policies" value={counts.total} detail="Across the national register" tone="blue"/>
                <SummaryCard icon={<FilePlus2/>} label="Drafts" value={counts.draft} detail="Being developed" tone="slate"/>
                <SummaryCard icon={<Clock3/>} label="Under review" value={counts.review} detail="Awaiting a decision" tone="amber"/>
                <SummaryCard icon={<ShieldCheck/>} label="Approved" value={counts.approved} detail="Ready to guide delivery" tone="green"/>
            </section>

            {!canManage && account && <div className="policy-access-note"><ShieldCheck size={17}/>
                <span>You can review the policy register. Policy creation and approval are available to authorized workspace administrators.</span>
            </div>}

            <section className="panel policy-register-panel">
                <div className="policy-register-heading"><div><div className="policy-overline"><Landmark size={14}/> POLICY REGISTER</div><h2>Policies and objectives</h2><p>Follow each proposal from draft through review to approval.</p></div><div className="policy-register-tools"><label className="policy-filter"><Filter size={15}/><select aria-label="Filter by status" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option>All statuses</option><option>Draft</option><option>Under review</option><option>Approved</option></select></label></div></div>
                {loading ? <div className="policy-empty"><span className="policy-spinner"/>Loading policy register…</div> : visiblePolicies.length === 0 ? <div className="policy-empty"><span className="policy-empty-icon"><Search size={19}/></span><strong>{policies.length ? 'No matching policies' : 'No policies yet'}</strong><p>{policies.length ? 'Try another search or status filter.' : 'Create a draft policy to start the national register.'}</p></div> : <div className="policy-list">{visiblePolicies.map((policy, index) => <article className="policy-item" key={`${policy.name}-${policy.updated}-${index}`}>
                    <div className="policy-item-icon"><Target size={18}/></div><div className="policy-item-main"><div className="policy-item-title"><h3>{policy.name}</h3><StatusBadge status={policy.status}/></div><p>{policy.objective}</p><div className="policy-meta"><span><b>Outcome area</b>{policy.focus || 'Not specified'}</span><span><b>Responsible unit</b>{policy.owner || 'Unassigned'}</span><span><b>Last updated</b>{policy.updated || 'Not recorded'}</span></div></div>
                    {canManage && <button type="button" className={`policy-step-button ${policy.status === 'Approved' ? 'is-approved' : ''}`} onClick={() => advance(index)} disabled={saving || policy.status === 'Approved'}>{policy.status === 'Draft' ? 'Submit for review' : policy.status === 'Under review' ? 'Approve policy' : 'Approved'}{policy.status === 'Approved' ? <Check size={15}/> : <ChevronRight size={15}/>}</button>}
                </article>)}</div>}
                <div className="policy-register-foot"><span>Showing {visiblePolicies.length} of {policies.length} policies</span><span>Policy outcomes align with admissions, academic performance, and student financing data.</span></div>
            </section>
        </div>
        {createOpen&&<div className="policy-modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&!saving)setCreateOpen(false)}}><section className="policy-create-modal" role="dialog" aria-modal="true" aria-labelledby="policy-create-title" aria-describedby="policy-create-description"><button type="button" className="policy-modal-close" onClick={()=>setCreateOpen(false)} disabled={saving} aria-label="Close create policy dialog"><X size={18}/></button><div className="policy-section-heading"><span className="policy-section-icon"><Plus size={19}/></span><div><h2 id="policy-create-title">Create a policy</h2><p id="policy-create-description">Set an objective and connect it to the education outcome it is intended to improve.</p></div></div><form className="policy-form" onSubmit={createPolicy}>
            <label className="policy-field policy-field-title">Policy title<input required maxLength={120} autoFocus value={draft.name} onChange={event=>setDraft({...draft,name:event.target.value})} placeholder="e.g. Equitable access to tertiary education"/></label>
            <label className="policy-field">Outcome area<select value={draft.focus} onChange={event=>setDraft({...draft,focus:event.target.value as PolicyFocus})}>{focusAreas.map(area=><option key={area}>{area}</option>)}</select></label>
            <label className="policy-field">Responsible unit<input required maxLength={100} value={draft.owner} onChange={event=>setDraft({...draft,owner:event.target.value})} placeholder="e.g. Policy & Planning"/></label>
            <label className="policy-field policy-field-wide">Policy objective<textarea required rows={4} maxLength={600} value={draft.objective} onChange={event=>setDraft({...draft,objective:event.target.value})} placeholder="Describe the intended outcome and how it will support evidence-based decisions."/></label>
            <div className="policy-form-action"><span>New policies start as drafts and can be submitted for review.</span><div><button type="button" className="button button-outline" onClick={()=>setCreateOpen(false)} disabled={saving}>Cancel</button><button className="button button-primary" type="submit" disabled={saving}><Plus size={16}/>{saving?'Saving…':'Create draft'}</button></div></div>
        </form></section></div>}
    </main></div>
}

function SummaryCard({icon, label, value, detail, tone}: {icon: React.ReactNode; label: string; value: number; detail: string; tone: string}) {
    return <article className="policy-summary-card"><span className={`policy-summary-icon ${tone}`}>{icon}</span><div><small>{label}</small><strong>{value}</strong><p>{detail}</p></div></article>
}

function StatusBadge({status}: {status: PolicyStatus}) {
    return <span className={`policy-status ${status === 'Approved' ? 'approved' : status === 'Draft' ? 'draft' : 'review'}`}><i/>{status}</span>
}
