import {ChangeEvent, FormEvent, useEffect, useState} from 'react'
import {CheckCircle2, Download, GraduationCap, Plus, Search, Trash2, Upload, X} from 'lucide-react'
import PortalHeader from '../../components/PortalHeader.tsx'
import PortalSidebar from '../../components/PortalSidebar.tsx'
import {api} from '../../lib/api'
import {PortalAccount} from '../../components/RequireAuth.tsx'
import '../dashboard/PortalWorkspace.css'
import './students-page.css'

type Dataset = 'profiles' | 'academics' | 'loans' | 'scholarships' | 'support'
type DataRecord = Record<string, string | number | null>
type Institution = { id: string; name: string; status: string }
type StudentViewTab = {id: string; name: string; dataset: Dataset; columns: string[]; creatorId: string}
type CustomColumn = {columnName: string; label: string}
const sections: {
    key: Dataset;
    label: string;
    permission: string;
    headers: string[];
    sample: string[];
    columns: { key: string; label: string }[]
}[] = [
    {
        key: 'profiles',
        label: 'Student profiles',
        permission: 'students:write',
        headers: ['student_number', 'full_name', 'date_of_birth', 'gender', 'email', 'phone', 'state_of_origin', 'admission_year'],
        sample: ['TIS/2026/0001', 'Amina Bello', '2005-03-14', 'Female', 'amina@example.edu.ng', '08000000000', 'Kano', '2026'],
        columns: [{key: 'studentNumber', label: 'Matric No.'}, {
            key: 'fullName',
            label: 'Full name'
        }, {key: 'institution', label: 'Institution'}, {key: 'dateOfBirth', label: 'Date of birth'}, {
            key: 'gender',
            label: 'Gender'
        }, {key: 'email', label: 'Email'}, {key: 'phone', label: 'Phone'}, {
            key: 'stateOfOrigin',
            label: 'State of origin'
        }, {key: 'admissionYear', label: 'Admission year'}]
    },
    {
        key: 'academics',
        label: 'Academic records',
        permission: 'academics:write',
        headers: ['student_number', 'year', 'academic_level', 'faculty', 'department', 'programme', 'gpa', 'status'],
        sample: ['TIS/2026/0001', '2026', '200 Level', 'Science', 'Computer Science', 'BSc Computer Science', '4.20', 'Enrolled'],
        columns: [{key: 'studentNumber', label: 'Matric No.'}, {
            key: 'fullName',
            label: 'Full name'
        }, {key: 'institution', label: 'Institution'}, {key: 'year', label: 'Year'}, {
            key: 'academicLevel',
            label: 'Level'
        }, {key: 'faculty', label: 'Faculty'}, {key: 'department', label: 'Department'}, {
            key: 'programme',
            label: 'Programme'
        }, {key: 'gpa', label: 'GPA'}, {key: 'status', label: 'Status'}]
    },
    {
        key: 'loans',
        label: 'Loan disbursements',
        permission: 'loans:write',
        headers: ['student_number', 'year', 'provider', 'amount', 'currency', 'disbursement_date', 'reference', 'status'],
        sample: ['TIS/2026/0001', '2026', 'NELFUND', '250000', 'NGN', '2026-02-15', 'NEL-2026-0001', 'Disbursed'],
        columns: [{key: 'studentNumber', label: 'Matric No.'}, {
            key: 'fullName',
            label: 'Full name'
        }, {key: 'institution', label: 'Institution'}, {key: 'year', label: 'Year'}, {
            key: 'provider',
            label: 'Provider'
        }, {key: 'amount', label: 'Amount'}, {key: 'currency', label: 'Currency'}, {
            key: 'disbursementDate',
            label: 'Disbursement date'
        }, {key: 'reference', label: 'Reference'}, {key: 'status', label: 'Status'}]
    },
    {
        key: 'scholarships',
        label: 'Scholarships',
        permission: 'scholarships:write',
        headers: ['student_number', 'year', 'scheme', 'amount', 'currency', 'award_date', 'status'],
        sample: ['TIS/2026/0001', '2026', 'Federal Merit Award', '150000', 'NGN', '2026-01-20', 'Awarded'],
        columns: [{key: 'studentNumber', label: 'Matric No.'}, {
            key: 'fullName',
            label: 'Full name'
        }, {key: 'institution', label: 'Institution'}, {key: 'year', label: 'Year'}, {
            key: 'scheme',
            label: 'Scholarship scheme'
        }, {key: 'amount', label: 'Amount'}, {key: 'currency', label: 'Currency'}, {
            key: 'awardDate',
            label: 'Award date'
        }, {key: 'status', label: 'Status'}]
    },
    {
        key: 'support',
        label: 'Other student support',
        permission: 'support:write',
        headers: ['student_number', 'year', 'support_type', 'provider', 'amount', 'status', 'notes'],
        sample: ['TIS/2026/0001', '2026', 'Work-study', 'University support fund', '50000', 'Active', 'Part-time campus role'],
        columns: [{key: 'id', label: 'Record ID'}, {key: 'institutionId', label: 'Institution ID'}, {key: 'studentId', label: 'Student ID'}, {key: 'studentNumber', label: 'Matric No.'}, {
            key: 'fullName',
            label: 'Full name'
        }, {key: 'institution', label: 'Institution'}, {key: 'year', label: 'Year'}, {
            key: 'supportType',
            label: 'Support type'
        }, {key: 'provider', label: 'Provider'}, {key: 'amount', label: 'Amount'}, {
            key: 'status',
            label: 'Status'
        }, {key: 'notes', label: 'Notes'}, {key: 'createdAt', label: 'Created at'}, {key: 'updatedAt', label: 'Updated at'}]
    },
]

function parseCsv(text: string) {
    const output: string[][] = [];
    let row: string[] = [], value = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (char === '"' && quoted && text[i + 1] === '"') {
            value += '"';
            i++
        } else if (char === '"') quoted = !quoted; else if (char === ',' && !quoted) {
            row.push(value.trim());
            value = ''
        } else if ((char === '\n' || char === '\r') && !quoted) {
            if (char === '\r' && text[i + 1] === '\n') i++;
            row.push(value.trim());
            if (row.some(Boolean)) output.push(row);
            row = [];
            value = ''
        } else value += char
    }
    row.push(value.trim());
    if (row.some(Boolean)) output.push(row);
    return output
}

function downloadCsv(name: string, content: string) {
    const url = URL.createObjectURL(new Blob([content], {type: 'text/csv;charset=utf-8'}));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    URL.revokeObjectURL(url)
}

const permissionLabels: [string, string][] = [['students:read', 'View student records'],
    ['students:write', 'Upload student profiles'],
    ['academics:write', 'Upload academic records'],
    ['loans:write', 'Upload loan disbursements'],
    ['scholarships:write', 'Upload scholarships'],
    ['support:write', 'Upload other student support'],
    ['users:manage', 'Manage institution accounts']]

export default function StudentsPage() {
    const [mobile, setMobile] = useState(false),
        [user, setUser] = useState<PortalAccount | null>(null),
        [institutions, setInstitutions] = useState<Institution[]>([]),
        [institutionId, setInstitutionId] = useState(''),
        [tabs, setTabs] = useState<StudentViewTab[]>([]),
        [customColumns, setCustomColumns] = useState<Record<Dataset,CustomColumn[]>>({profiles:[],academics:[],loans:[],scholarships:[],support:[]}),
        [activeTabId, setActiveTabId] = useState(''),
        [tabsLoading, setTabsLoading] = useState(true),
        [tabEditor, setTabEditor] = useState<'create' | 'edit' | null>(null),
        [columnEditor, setColumnEditor] = useState(false),
        [columnDraft, setColumnDraft] = useState<{dataset:Dataset;label:string}>({dataset:'profiles',label:''}),
        [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false),
        [deletingTab, setDeletingTab] = useState(false),
        [tabDraft, setTabDraft] = useState<{name: string; dataset: Dataset; columns: string[]}>({name: '', dataset: 'profiles', columns: []}),
        [year, setYear] = useState(''),
        [academicYears, setAcademicYears] = useState<number[]>([]),
        [search, setSearch] = useState(''),
        [records, setRecords] = useState<DataRecord[]>([]),
        [hasMore, setHasMore] = useState(false),
        [nextCursor, setNextCursor] = useState<string | null>(null),
        [loading, setLoading] = useState(false),
        [busy, setBusy] = useState(false),
        [notice, setNotice] = useState(''),
        [toast, setToast] = useState(''),
        [error, setError] = useState(''),
        [page, setPage] = useState(1),
        [cursorHistory, setCursorHistory] = useState<string[]>([]),
        [pageSize, setPageSize] = useState(10)

    const activeTab = tabs.find(tab => tab.id === activeTabId) || null
    const dataset = activeTab?.dataset
    const activeSection = sections.find(section => section.key === dataset)
    const columnOptions = (key:Dataset) => [...(sections.find(section=>section.key===key)?.columns||[]),...(customColumns[key]||[]).map(column=>({key:column.columnName,label:column.label}))]
    const visibleColumns = activeSection && activeTab ? activeTab.columns.map(key => columnOptions(activeSection.key).find(column => column.key === key)).filter((column): column is {key:string;label:string} => Boolean(column)) : []
    const ministry = Boolean(user && ['Super admin', 'Ministry administrator', 'Administrator'].includes(user.role))
    const permissions = Array.isArray(user?.permissions) ? user.permissions : []
    const canUpload = Boolean(user && activeSection && (['Super admin', 'Administrator', 'Institution administrator'].includes(user.role) || permissions.includes(activeSection.permission)))
    const canManageTabs = Boolean(user && (user.role === 'Super admin' || (ministry && permissions.includes('students:tabs:manage')) || (!ministry && user.role === 'Institution administrator')))
    const canCreateDatabaseColumns = user?.role === 'Super admin'

    useEffect(() => {
        api<{ user: PortalAccount }>('/auth/me').then(({user: account}) => {
            setUser(account);
            const ministryAccount = ['Super admin', 'Ministry administrator', 'Administrator'].includes(account.role);
            setInstitutionId(ministryAccount ? 'all' : account.institutionId || '');
            if (ministryAccount) api<{
                institutions: Institution[]
            }>('/institutions').then(result => setInstitutions(result.institutions)).catch(reason => setError(reason.message))
        }).catch(reason => setError(reason.message || 'Your session could not be read.'))
    }, [])

    useEffect(() => {
        if (!user) return;
        setTabsLoading(true);
        Promise.all([api<{tabs: StudentViewTab[]}>('/students/tabs'),api<{columns:Record<Dataset,CustomColumn[]>}>('/students/columns')]).then(([result,columns]) => {
            setTabs(result.tabs);
            setCustomColumns(columns.columns)
            setActiveTabId(current => result.tabs.some(tab => tab.id === current) ? current : result.tabs[0]?.id || '')
        }).catch(reason => setError(reason instanceof Error ? reason.message : 'Student tabs could not be loaded.')).finally(() => setTabsLoading(false))
    }, [user])

    useEffect(() => {
        if(!user||!activeTab){setAcademicYears([]);return}
        const params=new URLSearchParams({dataset:activeTab.dataset,...(ministry&&institutionId&&institutionId!=='all'?{institutionId}:{})})
        api<{years:number[]}>(`/students/years?${params}`).then(result=>{
            setAcademicYears(result.years)
            if(year&&!result.years.includes(Number(year)))setYear('')
        }).catch(reason=>setError(reason instanceof Error?reason.message:'Academic years could not be loaded.'))
    },[user,activeTab?.dataset,institutionId,ministry])

    useEffect(()=>{
        if(!toast)return
        const timer=window.setTimeout(()=>setToast(''),3600)
        return()=>window.clearTimeout(timer)
    },[toast])

    useEffect(() => {
        setPage(1);
        setCursorHistory([]);
        setRecords([]);
        setNextCursor(null);
        setHasMore(false)
    }, [activeTabId, year, search, institutionId])

    useEffect(() => {
        if (!user || !activeTab || tabsLoading || (!ministry && !user.institutionId) || (ministry && !institutionId)) {
            setRecords([]);
            setHasMore(false);
            setNextCursor(null);
            setLoading(false);
            return
        }
        const activeDataset = activeTab.dataset
        const timer = window.setTimeout(() => {
            setLoading(true);
            setError('');
            const params = new URLSearchParams({
                dataset: activeDataset,
                search,
                pageSize: String(pageSize), ...(page>1&&cursorHistory[page-2] ? {cursor:cursorHistory[page-2]} : {}), ...(year ? {year} : {}), ...(ministry && institutionId && institutionId !== 'all' ? {institutionId} : {})
            });
            setRecords([]);
            api<{ records: DataRecord[]; hasMore: boolean; nextCursor: string | null }>(`/students?${params}`).then(result => {
                setRecords(result.records);
                setHasMore(result.hasMore);
                setNextCursor(result.nextCursor)
            }).catch(reason => {
                setRecords([]);
                setHasMore(false);
                setNextCursor(null);
                setError(reason instanceof Error ? reason.message : 'Student records could not be loaded.')
            }).finally(() => setLoading(false))
        }, 180);
        return () => window.clearTimeout(timer)
    }, [user, activeTab, tabsLoading, year, search, institutionId, ministry, page, pageSize, cursorHistory])

    const visible = records
    const nextPage = () => {if(!hasMore||!nextCursor||loading)return;setCursorHistory(current=>[...current.slice(0,page-1),nextCursor]);setPage(current=>current+1)}
    const previousPage = () => {if(page>1&&!loading)setPage(current=>current-1)}
    const upload = async (event: ChangeEvent<HTMLInputElement>) => {
        if (!activeTab || !activeSection) return;
        const activeDataset = activeTab.dataset;
        const file = event.target.files?.[0];
        if (!file) return;
        setBusy(true);
        setError('');
        setNotice('');
        try {
            const parsed = parseCsv(await file.text());
            if (parsed.length < 2) throw Error('The CSV has no student rows.');
            const keys = parsed[0].map((header, index) => header.trim().replace(index === 0 ? /^\uFEFF/ : '', '').toLowerCase().replace(/[\s-]+/g, '_'));
            const rows = parsed.slice(1).map((line, index) => {
                const row: Record<string, string> = {};
                keys.forEach((key, column) => row[key] = line[column] || '');
                const studentNumber = row.student_number || row.student_id || row.matric_number || '',
                    fullName = row.full_name || row.name || '', normalized: DataRecord = {
                        studentNumber,
                        fullName,
                        dateOfBirth: row.date_of_birth || row.dob || '',
                        gender: row.gender || '',
                        email: row.email || '',
                        phone: row.phone || '',
                        stateOfOrigin: row.state_of_origin || row.state || '',
                        admissionYear: row.admission_year || row.year ? Number(row.admission_year || row.year) : null,
                        year: row.year ? Number(row.year) : null,
                        academicLevel: row.academic_level || row.level || '',
                        faculty: row.faculty || '',
                        department: row.department || '',
                        programme: row.programme || row.program || '',
                        gpa: row.gpa ? Number(row.gpa) : null,
                        status: row.status || '',
                        provider: row.provider || '',
                        amount: row.amount ? Number(String(row.amount).replace(/[₦,\s]/g, '')) : null,
                        currency: row.currency || null,
                        disbursementDate: row.disbursement_date || '',
                        reference: row.reference || '',
                        scheme: row.scheme || row.scholarship_scheme || '',
                        awardDate: row.award_date || '',
                        supportType: row.support_type || '',
                        notes: row.notes || ''
                    };
                (customColumns[activeDataset]||[]).forEach(column=>normalized[column.columnName]=row[column.columnName]||null);
                if (!studentNumber) throw Error(`Row ${index + 2} is missing student_number.`);
                if (activeDataset === 'profiles' && !fullName) throw Error(`Row ${index + 2} is missing full_name.`);
                if (activeDataset !== 'profiles' && row.year && (!Number(normalized.year) || Number(normalized.year) < 2000 || Number(normalized.year) > 2200)) throw Error(`Row ${index + 2} needs a valid year.`);
                return normalized
            });
            if (rows.length > 10000) throw Error('Upload up to 10,000 student records at a time.');
            const result = await api<{ saved: number }>('/students/import/' + activeDataset, {
                method: 'POST',
                body: JSON.stringify({records: rows, ...(ministry ? {institutionId} : {})})
            });
            setNotice(`${result.saved} ${activeSection.label.toLowerCase()} saved to the institution database.`);
            const params = new URLSearchParams({
                dataset: activeDataset,
                search,
                pageSize: String(pageSize), ...(year ? {year} : {}), ...(ministry && institutionId && institutionId !== 'all' ? {institutionId} : {})
            });
            const refreshed = await api<{ records: DataRecord[]; hasMore: boolean; nextCursor: string | null }>(`/students?${params}`);
            setRecords(refreshed.records);
            setHasMore(refreshed.hasMore);
            setNextCursor(refreshed.nextCursor);
            setPage(1);setCursorHistory([])
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'The student CSV could not be imported.')
        } finally {
            setBusy(false);
            event.target.value = ''
        }
    }
    const template = () => {if(activeSection){const custom=customColumns[activeSection.key]||[];downloadCsv(`tms-${activeSection.key}-template.csv`, [[...activeSection.headers,...custom.map(column=>column.columnName)].join(','),[...activeSection.sample,...custom.map(()=> '')].join(',')].join('\r\n'))}}
    const createDatabaseColumn = async (event:FormEvent) => {
        event.preventDefault();
        try {
            const result=await api<{column:CustomColumn&{dataset:Dataset}}>('/students/columns',{method:'POST',body:JSON.stringify(columnDraft)});
            setCustomColumns(current=>({...current,[result.column.dataset]:[...current[result.column.dataset],result.column]}));
            setColumnEditor(false);setColumnDraft(current=>({...current,label:''}));setNotice(`“${result.column.label}” was added as a nullable ${result.column.dataset} column.`)
        }catch(reason){setError(reason instanceof Error?reason.message:'The database column could not be created.')}
    }
    const saveTab = async (event: FormEvent) => {
        event.preventDefault();
        if (!tabDraft.name.trim() || !tabDraft.columns.length) return;
        try {
            const path = tabEditor === 'edit' ? `/students/tabs/${activeTabId}` : '/students/tabs';
            const result = await api<{tab: StudentViewTab}>(path, {method: tabEditor === 'edit' ? 'PATCH' : 'POST', body: JSON.stringify(tabDraft)});
            setTabs(current => tabEditor === 'edit' ? current.map(tab => tab.id === result.tab.id ? result.tab : tab) : [...current, result.tab]);
            setActiveTabId(result.tab.id);
            setTabEditor(null);
            setToast(`“${result.tab.name}” tab saved.`)
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'The student tab could not be saved.')
        }
    }
    const editTab = () => {
        if (!activeTab) return;
        setTabDraft({name: activeTab.name, dataset: activeTab.dataset, columns: [...activeTab.columns]});
        setTabEditor('edit')
    }
    const deleteTab = async () => {
        if (!activeTab || deletingTab) return;
        setDeletingTab(true);
        try {
            await api(`/students/tabs/${activeTab.id}`, {method: 'DELETE'});
            const remaining = tabs.filter(tab => tab.id !== activeTab.id);
            setTabs(remaining);
            setActiveTabId(remaining[0]?.id || '');
            setToast(`“${activeTab.name}” tab deleted.`);
            setDeleteConfirmOpen(false)
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'The student tab could not be deleted.')
        } finally {
            setDeletingTab(false)
        }
    }
    return <div className="app-shell"><PortalSidebar open={mobile} onClose={() => setMobile(false)}/>
        <main className="dashboard-main"><PortalHeader title="Students" onMobileMenu={() => setMobile(true)}
                                                       search={search} onSearchChange={setSearch}
                                                       searchPlaceholder="Search student records..."/>
            <div className="dashboard-content">
                <div className="dashboard-heading">
                    <div>
                        <div className="welcome-line"><span className="status-dot"/> INSTITUTION DATA</div>
                        <h1>Students</h1><p>Upload and find student profiles, academic outcomes, loans, scholarships,
                        and other support records.</p></div>
                </div>
                {error && <div className="tor-notice student-error" role="alert">{error}
                    <button onClick={() => setError('')} aria-label="Dismiss">×</button>
                </div>}{notice && <div className="tor-notice" role="status">{notice}
                <button onClick={() => setNotice('')} aria-label="Dismiss">×</button>
            </div>}
                {toast&&<div className="student-toast" role="status" aria-live="polite"><CheckCircle2 size={19}/><span>{toast}</span><button type="button" onClick={()=>setToast('')} aria-label="Dismiss notification"><X size={15}/></button></div>}
                <section className="panel student-workspace">
                    <div className="student-toolbar">
                        <div className="student-tabbar">
                            <div className="student-section-tabs" role="tablist" aria-label="Student record views">
                                {tabs.map(tab => <button key={tab.id} role="tab" aria-selected={activeTabId === tab.id}
                                                         className={activeTabId === tab.id ? 'selected' : ''}
                                                         onClick={() => setActiveTabId(tab.id)}>{tab.name}</button>)}
                            </div>
                            <div className="student-tab-actions">
                                {canManageTabs && activeTab && <>
                                    <button type="button" className="tor-button secondary" onClick={editTab}>Edit tab</button>
                                    <button type="button" className="tor-button secondary student-delete-tab" onClick={() => setDeleteConfirmOpen(true)}><Trash2 size={14}/>Delete</button>
                                </>}
                                {canManageTabs && <button type="button" className="tor-button primary" onClick={() => {setTabDraft({name:'',dataset:'profiles',columns:[]});setTabEditor('create')}}><Plus size={15}/>Create tab</button>}
                            </div>
                        </div>
                        <div className="student-controls">{ministry &&
                            <label className="student-institution-filter">Institution<select value={institutionId}
                                                                                             onChange={e => setInstitutionId(e.target.value)}>
                                <option value="all">All approved institutions</option>
                                {institutions.map(institution => <option key={institution.id}
                                                                         value={institution.id}>{institution.name}{institution.status === 'Active' ? '' : ` · ${institution.status}`}</option>)}
                            </select></label>}{activeTab && <>
                            <label className="student-table-search"><span>Search students</span>
                                <div><Search size={15}/><input type="search" value={search}
                                                               onChange={event => setSearch(event.target.value)}
                                                               placeholder="Name, student number, or institution"
                                                               aria-label="Search students by name, student number, or institution"/>
                                </div>
                            </label>
                            <div className="student-filters"><label>Academic year<select value={year}
                                                                                         onChange={e => setYear(e.target.value)}>
                                <option value="">All years</option>
                                {academicYears.map(value => <option key={value} value={String(value)}>{value}</option>)}</select></label></div></>}
                        </div>
                        {!tabsLoading && !tabs.length && <div className="student-empty-state">
                            <GraduationCap size={25}/><strong>No student tabs yet</strong>
                            <p>{canManageTabs ? 'Create a tab, choose its record type, then select the columns your workspace needs.' : 'A workspace administrator has not created a student tab for you yet.'}</p>
                            {canManageTabs && <button type="button" className="tor-button primary" onClick={() => {setTabDraft({name:'',dataset:'profiles',columns:[]});setTabEditor('create')}}><Plus size={15}/>Create your first tab</button>}
                        </div>}
                        {tabsLoading && <div className="tor-empty">Loading student tabs…</div>}
                        {activeTab && activeSection && <>
                        <div className="student-upload-actions">{canUpload &&
                            <label className={`tor-button primary tor-upload ${busy ? 'disabled' : ''}`}><Upload
                                size={15}/>{busy ? 'Importing CSV…' : 'Bulk upload CSV'}<input type="file"
                                                                                               accept=".csv,text/csv"
                                                                                               disabled={busy || Boolean(ministry && (!institutionId || institutionId === 'all'))}
                                                                                               onChange={upload}/></label>}{ministry && institutionId === 'all' && canUpload &&
                            <span className="tor-info-line">Select one institution before uploading.</span>}
                            <button type="button" className="tor-button secondary" onClick={template}><Download
                                size={15}/>Download CSV template
                            </button>
                            {canCreateDatabaseColumns&&<button type="button" className="tor-button secondary" disabled={(customColumns[activeSection.key]||[]).length>=100} onClick={()=>{setColumnDraft({dataset:activeSection.key,label:''});setColumnEditor(true)}}><Plus size={15}/>{(customColumns[activeSection.key]||[]).length>=100?'Column limit reached':'Add database column'}</button>}
                            {!canUpload && <span className="tor-info-line">Your account has view-only access to this section.</span>}
                        </div>
                        <p className="tor-info-line">{dataset === 'profiles' ? 'Matric No. and full name are required. Keep student records within your institution.' : `Upload student profiles before importing ${activeSection.label.toLowerCase()}. Every CSV row must use a student number that exists at this institution.`}</p>
                        <div className="tor-table-scroll">
                            <table>
                                <thead>
                                <tr>{visibleColumns.map(column => <th key={column.key}>{column.label}</th>)}</tr>
                                </thead>
                                <tbody>{visible.map((record, index) => <tr
                                    key={String(record.id || `${record.studentNumber}-${index}`)}>{visibleColumns.map(column =>
                                    <td key={column.key}>{record[column.key] === null || record[column.key] === undefined ? '—' : String(record[column.key]) || '—'}</td>)}</tr>)}</tbody>
                            </table>
                            {loading && <div className="tor-empty">Loading records…</div>}{!loading && records.length === 0 &&
                            <div className="tor-empty">No records match the current year and search.</div>}</div>
                        <div className="tor-pagination"><span>Page {page} · Showing {records.length} rows</span><div><label className="student-page-size">Rows per page<select value={pageSize} onChange={event=>{setPageSize(Number(event.target.value));setPage(1);setCursorHistory([])}}>{[10,15,20,25,50,100].map(size=><option key={size} value={size}>{size}</option>)}</select></label><button type="button" disabled={page<=1||loading} onClick={previousPage}>Previous</button><button type="button" disabled={!hasMore||loading} onClick={nextPage}>Next</button></div></div>
                        </>}
                    </div>
                </section>
                {tabEditor && <div className="student-modal-backdrop" role="presentation" onMouseDown={event => {if(event.target===event.currentTarget)setTabEditor(null)}}>
                    <section className="student-tab-modal" role="dialog" aria-modal="true" aria-labelledby="student-tab-title">
                        <button className="student-modal-close" type="button" onClick={() => setTabEditor(null)} aria-label="Close"><X size={18}/></button>
                        <span className="welcome-line">STUDENT WORKSPACE</span>
                        <h2 id="student-tab-title">{tabEditor==='create'?'Create student tab':'Edit student tab'}</h2>
                        <p>Choose the records and columns shown in this tab. It will be shared with users in your workspace who have access to these records.</p>
                        <form className="student-tab-form" onSubmit={saveTab}>
                            <label>Tab name<input required minLength={2} maxLength={60} value={tabDraft.name} onChange={event => setTabDraft({...tabDraft,name:event.target.value})} placeholder="e.g. Loan Disbursement"/></label>
                            <label>Record type<select value={tabDraft.dataset} onChange={event => setTabDraft({...tabDraft,dataset:event.target.value as Dataset,columns:[]})}>{sections.map(section => <option key={section.key} value={section.key}>{section.label}</option>)}</select></label>
                            <fieldset className="student-column-picker"><legend>Table columns</legend><div>{columnOptions(tabDraft.dataset).map(column => <label key={column.key}><input type="checkbox" checked={tabDraft.columns.includes(column.key)} onChange={event => setTabDraft({...tabDraft,columns:event.target.checked?[...tabDraft.columns,column.key]:tabDraft.columns.filter(key=>key!==column.key)})}/>{column.label}</label>)}</div></fieldset>
                            {!tabDraft.columns.length && <small className="student-column-hint">Select one or more columns to create this tab.</small>}
                            <div className="student-tab-form-actions"><button type="button" className="tor-button secondary" onClick={() => setTabEditor(null)}>Cancel</button><button className="tor-button primary" disabled={!tabDraft.name.trim()||!tabDraft.columns.length}>{tabEditor==='create'?'Create tab':'Save changes'}</button></div>
                        </form>
                    </section>
                </div>}
                {columnEditor&&<div className="student-modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setColumnEditor(false)}}><section className="student-tab-modal" role="dialog" aria-modal="true" aria-labelledby="student-column-title"><button className="student-modal-close" type="button" onClick={()=>setColumnEditor(false)} aria-label="Close"><X size={18}/></button><span className="welcome-line">MINISTRY DATABASE</span><h2 id="student-column-title">Add student column</h2><p>Only the Ministry super admin can add columns. New columns are nullable, appear in the bulk upload template, and each record type allows up to 100 custom columns.</p><form className="student-tab-form" onSubmit={createDatabaseColumn}><label>Record type<select value={columnDraft.dataset} onChange={event=>setColumnDraft({...columnDraft,dataset:event.target.value as Dataset})}>{sections.map(section=><option key={section.key} value={section.key}>{section.label}</option>)}</select></label><small>{(customColumns[columnDraft.dataset]||[]).length} of 100 custom columns used</small><label>Column name<input required minLength={2} maxLength={60} value={columnDraft.label} onChange={event=>setColumnDraft({...columnDraft,label:event.target.value})} placeholder="e.g. Disability status"/></label><div className="student-tab-form-actions"><button type="button" className="tor-button secondary" onClick={()=>setColumnEditor(false)}>Cancel</button><button className="tor-button primary" disabled={!columnDraft.label.trim()||(customColumns[columnDraft.dataset]||[]).length>=100}>Create nullable column</button></div></form></section></div>}
                {deleteConfirmOpen && activeTab && <div className="student-modal-backdrop" role="presentation" onMouseDown={event => {if(event.target===event.currentTarget&&!deletingTab)setDeleteConfirmOpen(false)}}>
                    <section className="student-tab-modal student-delete-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-student-tab-title" aria-describedby="delete-student-tab-description">
                        <button className="student-modal-close" type="button" onClick={() => setDeleteConfirmOpen(false)} aria-label="Close" disabled={deletingTab}><X size={18}/></button>
                        <span className="student-delete-icon"><Trash2 size={19}/></span>
                        <h2 id="delete-student-tab-title">Delete this student tab?</h2>
                        <p id="delete-student-tab-description">“{activeTab.name}” will be removed for everyone in this workspace. This does not delete student records.</p>
                        <div className="student-tab-form-actions"><button type="button" className="tor-button secondary" onClick={() => setDeleteConfirmOpen(false)} disabled={deletingTab}>Cancel</button><button type="button" className="tor-button danger" onClick={deleteTab} disabled={deletingTab}><Trash2 size={14}/>{deletingTab?'Deleting…':'Delete tab'}</button></div>
                    </section>
                </div>}
            </div>
        </main>
    </div>
}
