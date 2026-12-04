import {ChangeEvent, FormEvent, MouseEvent, useEffect, useMemo, useRef, useState} from 'react'
import {
    Activity, ArrowDownToLine, BarChart3, Building2, Check, ChevronRight, CircleAlert,
    Database, FileBarChart, FileImage, FileSpreadsheet, GraduationCap, Plus, RefreshCw,
    Save, ShieldCheck, Trash2, Upload, Users,
} from 'lucide-react'
import {
    Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer,
    Tooltip, XAxis, YAxis,
} from 'recharts'
import './PortalWorkspace.css'
import {api, downloadApiFile, loadResource, saveResource} from '../../lib/api'

type RecordRow = {
    id?: string;
    institution: string; institutionType: string; state: string; year: number; department: string;
    programme: string; gender: string; enrolment: number; applications: number; admitted: number;
    graduationRate: number; gpa: number; loanDisbursed: number; scholarshipDisbursed: number; dataStatus: string;
}
type Kpi = { name: string; definition: string; target: number; unit: string; owner: string; active: boolean }
type Policy = {
    name: string;
    objective: string;
    owner: string;
    status: 'Draft' | 'Under review' | 'Approved';
    updated: string
}
type PortalUser = { name: string; email: string; institution: string; role: string; status: string }
type Schedule = { name: string; frequency: string; format: string; recipient: string; enabled: boolean }
type ReportRun = { id: string; name: string; createdAt: string }
type School = { id: string; name: string; type: string; state: string; address: string; phone: string; status: string }

const seedRows: RecordRow[] = [
    {
        institution: 'University of Lagos',
        institutionType: 'University',
        state: 'Lagos',
        year: 2022,
        department: 'Engineering',
        programme: 'Computer Engineering',
        gender: 'Female',
        enrolment: 310,
        applications: 720,
        admitted: 410,
        graduationRate: 68,
        gpa: 3.2,
        loanDisbursed: 18500000,
        scholarshipDisbursed: 4200000,
        dataStatus: 'Verified'
    },
    {
        institution: 'University of Lagos',
        institutionType: 'University',
        state: 'Lagos',
        year: 2023,
        department: 'Engineering',
        programme: 'Computer Engineering',
        gender: 'Male',
        enrolment: 390,
        applications: 840,
        admitted: 490,
        graduationRate: 71,
        gpa: 3.4,
        loanDisbursed: 24100000,
        scholarshipDisbursed: 5600000,
        dataStatus: 'Verified'
    },
    {
        institution: 'University of Lagos',
        institutionType: 'University',
        state: 'Lagos',
        year: 2024,
        department: 'Engineering',
        programme: 'Computer Engineering',
        gender: 'Female',
        enrolment: 360,
        applications: 910,
        admitted: 535,
        graduationRate: 74,
        gpa: 3.5,
        loanDisbursed: 29200000,
        scholarshipDisbursed: 7400000,
        dataStatus: 'Verified'
    },
    {
        institution: 'Ahmadu Bello University',
        institutionType: 'University',
        state: 'Kaduna',
        year: 2022,
        department: 'Medicine',
        programme: 'Medicine and Surgery',
        gender: 'Male',
        enrolment: 520,
        applications: 1150,
        admitted: 610,
        graduationRate: 66,
        gpa: 3.1,
        loanDisbursed: 31700000,
        scholarshipDisbursed: 6900000,
        dataStatus: 'Verified'
    },
    {
        institution: 'Ahmadu Bello University',
        institutionType: 'University',
        state: 'Kaduna',
        year: 2023,
        department: 'Medicine',
        programme: 'Medicine and Surgery',
        gender: 'Female',
        enrolment: 470,
        applications: 1090,
        admitted: 590,
        graduationRate: 70,
        gpa: 3.3,
        loanDisbursed: 34600000,
        scholarshipDisbursed: 8300000,
        dataStatus: 'Under review'
    },
    {
        institution: 'Ahmadu Bello University',
        institutionType: 'University',
        state: 'Kaduna',
        year: 2024,
        department: 'Science',
        programme: 'Computer Science',
        gender: 'Male',
        enrolment: 610,
        applications: 1380,
        admitted: 805,
        graduationRate: 73,
        gpa: 3.6,
        loanDisbursed: 42800000,
        scholarshipDisbursed: 10100000,
        dataStatus: 'Verified'
    },
    {
        institution: 'Federal Polytechnic, Ilaro',
        institutionType: 'Polytechnic',
        state: 'Ogun',
        year: 2022,
        department: 'Engineering',
        programme: 'Electrical Engineering',
        gender: 'Female',
        enrolment: 420,
        applications: 850,
        admitted: 525,
        graduationRate: 62,
        gpa: 3.0,
        loanDisbursed: 17600000,
        scholarshipDisbursed: 3100000,
        dataStatus: 'Needs review'
    },
    {
        institution: 'Federal Polytechnic, Ilaro',
        institutionType: 'Polytechnic',
        state: 'Ogun',
        year: 2023,
        department: 'Engineering',
        programme: 'Electrical Engineering',
        gender: 'Male',
        enrolment: 490,
        applications: 970,
        admitted: 580,
        graduationRate: 65,
        gpa: 3.1,
        loanDisbursed: 20900000,
        scholarshipDisbursed: 3900000,
        dataStatus: 'Verified'
    },
    {
        institution: 'Yaba College of Technology',
        institutionType: 'College of Technology',
        state: 'Lagos',
        year: 2024,
        department: 'Business',
        programme: 'Accountancy',
        gender: 'Female',
        enrolment: 330,
        applications: 690,
        admitted: 430,
        graduationRate: 69,
        gpa: 3.4,
        loanDisbursed: 14300000,
        scholarshipDisbursed: 2800000,
        dataStatus: 'Under review'
    },
    {
        institution: 'University of Nigeria, Nsukka',
        institutionType: 'University',
        state: 'Enugu',
        year: 2024,
        department: 'Science',
        programme: 'Biochemistry',
        gender: 'Male',
        enrolment: 570,
        applications: 1210,
        admitted: 730,
        graduationRate: 72,
        gpa: 3.5,
        loanDisbursed: 35400000,
        scholarshipDisbursed: 7700000,
        dataStatus: 'Verified'
    },
]

const seedKpis: Kpi[] = [
    {
        name: 'Admission rate',
        definition: 'Admitted applicants divided by total applications',
        target: 70,
        unit: '%',
        owner: 'Planning & Statistics',
        active: true
    },
    {
        name: 'Graduation rate',
        definition: 'Graduates divided by the eligible graduating cohort',
        target: 75,
        unit: '%',
        owner: 'Academic Affairs',
        active: true
    },
    {
        name: 'Student loan coverage',
        definition: 'Eligible students with a recorded loan disbursement',
        target: 60,
        unit: '%',
        owner: 'Student Finance',
        active: true
    },
    {
        name: 'Scholarship coverage',
        definition: 'Students with recorded scholarship support divided by eligible students',
        target: 25,
        unit: '%',
        owner: 'Scholarships & Student Finance',
        active: true
    },
]

const seedPolicies: Policy[] = [
    {
        name: 'Equitable access to tertiary education',
        objective: 'Track admissions by state, institution type, programme, and gender.',
        owner: 'Policy & Planning',
        status: 'Under review',
        updated: '2026-10-12'
    },
    {
        name: 'Student financing and loan access',
        objective: 'Monitor loan disbursement and coverage across eligible institutions.',
        owner: 'Student Finance',
        status: 'Draft',
        updated: '2026-10-08'
    },
]

const seedUsers: PortalUser[] = [
    {
        name: 'Amina Okafor',
        email: 'amina.okafor@example.gov.ng',
        institution: 'Federal Ministry of Education',
        role: 'Administrator',
        status: 'Active'
    },
    {
        name: 'Chidi Nwosu',
        email: 'chidi.nwosu@example.edu.ng',
        institution: 'University of Lagos',
        role: 'Institution analyst',
        status: 'Active'
    },
    {
        name: 'Fatima Bello',
        email: 'fatima.bello@example.gov.ng',
        institution: 'Federal Ministry of Education',
        role: 'Policymaker',
        status: 'Invited'
    },
]

const currency = (n: number) => `₦${n.toLocaleString('en-NG')}`
const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
const rowsToCsv = (rows: RecordRow[]) => {
    const keys: (keyof RecordRow)[] = ['institution', 'institutionType', 'state', 'year', 'department', 'programme', 'gender', 'enrolment', 'applications', 'admitted', 'graduationRate', 'gpa', 'loanDisbursed', 'scholarshipDisbursed', 'dataStatus']
    return [keys.join(','), ...rows.map(row => keys.map(k => csvCell(row[k])).join(','))].join('\r\n')
}

function download(name: string, content: string, type = 'text/csv;charset=utf-8') {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([content], {type}));
    link.download = name;
    link.click();
    URL.revokeObjectURL(link.href)
}

function parseCsv(text: string): string[][] {
    const result: string[][] = [];
    let row: string[] = [];
    let value = '';
    let quoted = false
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (c === '"' && quoted && text[i + 1] === '"') {
            value += '"';
            i++
        } else if (c === '"') {
            quoted = !quoted
        } else if (c === ',' && !quoted) {
            row.push(value.trim());
            value = ''
        } else if ((c === '\n' || c === '\r') && !quoted) {
            if (c === '\r' && text[i + 1] === '\n') i++;
            row.push(value.trim());
            if (row.some(Boolean)) result.push(row);
            row = [];
            value = ''
        } else value += c
    }
    row.push(value.trim());
    if (row.some(Boolean)) result.push(row);
    return result
}

const numeric = (v: string | undefined) => Number((v || '0').replace(/[₦,%\s,]/g, '')) || 0
const INSTITUTION_PAGE_SIZE = 8

function normalizeRecord(row: RecordRow): RecordRow {
    return {
        ...row,
        year: Number(row.year) || 0,
        enrolment: Number(row.enrolment) || 0,
        applications: Number(row.applications) || 0,
        admitted: Number(row.admitted) || 0,
        graduationRate: Number(row.graduationRate) || 0,
        gpa: Number(row.gpa) || 0,
        loanDisbursed: Number(row.loanDisbursed) || 0,
        scholarshipDisbursed: Number(row.scholarshipDisbursed) || 0,
    }
}

export default function PortalWorkspace({title, search = ''}: { title: string; search?: string }) {
    const [rows, setRows] = useState<RecordRow[]>([])
    const [kpis, setKpis] = useState<Kpi[]>([])
    const [policies, setPolicies] = useState<Policy[]>([])
    const [users, setUsers] = useState<PortalUser[]>([])
    const [schedules, setSchedules] = useState<Schedule[]>([])
    const [reportRuns, setReportRuns] = useState<ReportRun[]>([])
    const [schools, setSchools] = useState<School[]>([])
    const [newSchool, setNewSchool] = useState({name: '', type: 'Federal University', state: '', address: '', phone: ''})
    const [institutionTab, setInstitutionTab] = useState<'directory' | 'records' | 'schools'>('directory')
    const [institutionSearch, setInstitutionSearch] = useState('')
    const recordSearch = institutionSearch
    const [directoryPage, setDirectoryPage] = useState(1), [recordsPage, setRecordsPage] = useState(1), [schoolsPage, setSchoolsPage] = useState(1)
    const updateInstitutionSearch = (value: string) => {
        setInstitutionSearch(value);
        setDirectoryPage(1);
        setRecordsPage(1);
        setSchoolsPage(1)
    }
    const [dataReady, setDataReady] = useState(false)
    const [canManage, setCanManage] = useState(false)
    const [canReviewInstitutions, setCanReviewInstitutions] = useState(false)
    const [canVerifyRecords, setCanVerifyRecords] = useState(false)
    const [verifyingRecordId, setVerifyingRecordId] = useState<string | null>(null)
    const [canManageInstitutions, setCanManageInstitutions] = useState(false)
    const [canImport, setCanImport] = useState(false)
    const [ministryDashboard, setMinistryDashboard] = useState(true)
    const [institutionProfile, setInstitutionProfile] = useState<School|null>(null)
    const lastPersisted = useRef({rows: '', kpis: '', policies: '', schedules: ''})
    const [year, setYear] = useState('All years'), [state, setState] = useState('All states'), [type, setType] = useState('All types')
    const [department, setDepartment] = useState('All departments'), [programme, setProgramme] = useState('All programmes'), [gender, setGender] = useState('All demographics')
    const [selected, setSelected] = useState<RecordRow | null>(null), [notice, setNotice] = useState('')
    const [newKpi, setNewKpi] = useState({name: '', definition: '', target: '', unit: '%', owner: ''})
    const [newPolicy, setNewPolicy] = useState({name: '', objective: '', owner: ''})
    const [newSchedule, setNewSchedule] = useState({
        name: 'National admissions summary',
        frequency: 'Monthly',
        format: 'CSV',
        recipient: ''
    })
    const [lastRefresh, setLastRefresh] = useState(() => new Date().toLocaleString())
    useEffect(() => {
        let mounted = true;
        Promise.all([api<{
            records: RecordRow[]
        }>('/admissions'), loadResource<Kpi[]>('kpis'), loadResource<Policy[]>('policies'), loadResource<Schedule[]>('schedules').catch(() => ({data: null})), api<{
            user: { role: string; permissions?: string[] }
        }>('/auth/me'), api<{
            users: PortalUser[]
        }>('/users').catch(() => ({users: []})), api<{institutions:School[]}>('/institutions').catch(() => ({institutions:[]}))]).then(([admissions, kpiData, policyData, scheduleData, session, userData, institutionData]) => {
            if (!mounted) return;
            const loadedRows = admissions.records.map(normalizeRecord), loadedKpis = kpiData.data || [],
                loadedPolicies = policyData.data || [], loadedSchedules = scheduleData.data || [];
            lastPersisted.current = {
                rows: JSON.stringify(loadedRows),
                kpis: JSON.stringify(loadedKpis),
                policies: JSON.stringify(loadedPolicies),
                schedules: JSON.stringify(loadedSchedules)
            };
            setRows(loadedRows);
            setKpis(loadedKpis);
            setPolicies(loadedPolicies);
            setSchedules(loadedSchedules);
            setUsers(userData.users);
            const isMinistry=['Super admin','Ministry administrator','Administrator','Policymaker'].includes(session.user.role)
            setMinistryDashboard(isMinistry)
            if(!isMinistry&&institutionData.institutions[0]){
                const ownInstitution=institutionData.institutions[0]
                setInstitutionProfile(ownInstitution)
                setState(ownInstitution.state)
                setType(ownInstitution.type)
            }
            setCanManage(['Super admin', 'Administrator'].includes(session.user.role) || (session.user.role === 'Ministry administrator' && (session.user.permissions || []).includes('settings:manage')));
            setCanReviewInstitutions(['Super admin', 'Administrator'].includes(session.user.role) || (session.user.permissions || []).includes('institutions:approve'));
            setCanVerifyRecords(session.user.role === 'Institution administrator');
            setCanManageInstitutions(['Super admin', 'Administrator'].includes(session.user.role) || (session.user.permissions || []).includes('institutions:manage'));
            setCanImport(['Super admin', 'Administrator', 'Institution analyst'].includes(session.user.role) || (session.user.permissions || []).includes('admissions:write'));
            setDataReady(true)
        }).catch(error => {
            if (mounted) setNotice(error instanceof Error ? error.message : 'Workspace data could not be loaded.')
        });
        return () => {
            mounted = false
        }
    }, [])
    useEffect(() => {
        const value = JSON.stringify(rows);
        if (dataReady && canImport && value !== lastPersisted.current.rows) {
            lastPersisted.current.rows = value;
            api('/admissions', {
                method: 'PUT',
                body: JSON.stringify({records: rows})
            }).catch(error => setNotice(error instanceof Error ? error.message : 'Admissions could not be saved.'))
        }
    }, [rows, dataReady, canImport])
    useEffect(() => {
        const value = JSON.stringify(kpis);
        if (dataReady && canManage && value !== lastPersisted.current.kpis) {
            lastPersisted.current.kpis = value;
            saveResource('kpis', kpis).catch(error => setNotice(error instanceof Error ? error.message : 'KPI definitions could not be saved.'))
        }
    }, [kpis, dataReady, canManage])
    useEffect(() => {
        const value = JSON.stringify(policies);
        if (dataReady && canManage && value !== lastPersisted.current.policies) {
            lastPersisted.current.policies = value;
            saveResource('policies', policies).catch(error => setNotice(error instanceof Error ? error.message : 'Policies could not be saved.'))
        }
    }, [policies, dataReady, canManage])
    useEffect(() => {
        const value = JSON.stringify(schedules);
        if (dataReady && canManage && value !== lastPersisted.current.schedules) {
            lastPersisted.current.schedules = value;
            saveResource('schedules', schedules).catch(error => setNotice(error instanceof Error ? error.message : 'Report schedules could not be saved.'))
        }
    }, [schedules, dataReady, canManage])
    useEffect(() => {
        if (title === 'Reports' && canManage) api<{
            runs: ReportRun[]
        }>('/reports/runs').then(result => setReportRuns(result.runs)).catch(error => setNotice(error instanceof Error ? error.message : 'Scheduled report history could not be loaded.'))
    }, [title, canManage])
    useEffect(() => {
        if (title === 'Institutions') Promise.all([api<{ institutions: School[] }>('/institutions'), api<{
            records: RecordRow[]
        }>('/admissions')]).then(([institutions, admissions]) => {
            const loadedRows = admissions.records.map(normalizeRecord);
            lastPersisted.current.rows = JSON.stringify(loadedRows);
            setSchools(institutions.institutions);
            setRows(loadedRows)
        }).catch(error => setNotice(error instanceof Error ? error.message : 'Institution data could not be refreshed.'))
    }, [title, institutionTab])
    const years = useMemo(() => Array.from(new Set(rows.map(r => String(r.year))).values()).sort(), [rows])
    const states = useMemo(() => Array.from(new Set(rows.map(r => r.state)).values()).sort(), [rows])
    const departments = useMemo(() => Array.from(new Set(rows.map(r => r.department)).values()).sort(), [rows])
    const programmes = useMemo(() => Array.from(new Set(rows.filter(r => department === 'All departments' || r.department === department).map(r => r.programme)).values()).sort(), [rows, department])
    const scoped = useMemo(() => rows.filter(r => (year === 'All years' || String(r.year) === year) && (!ministryDashboard || state === 'All states' || r.state === state) && (!ministryDashboard || type === 'All types' || r.institutionType === type) && (department === 'All departments' || r.department === department) && (programme === 'All programmes' || r.programme === programme) && (gender === 'All demographics' || r.gender === gender) && (!search || `${r.institution} ${r.department} ${r.programme} ${r.state}`.toLowerCase().includes(search.toLowerCase()))), [rows, year, state, type, ministryDashboard, department, programme, gender, search])
    const directoryRows = useMemo(() => scoped.filter(r => !institutionSearch || `${r.institution} ${r.institutionType} ${r.state} ${r.year} ${r.department} ${r.programme} ${r.dataStatus}`.toLowerCase().includes(institutionSearch.toLowerCase())), [scoped, institutionSearch])
    const recordRows = directoryRows
    const schoolRows = useMemo(() => schools.filter(s => (!search || `${s.name} ${s.type} ${s.state}`.toLowerCase().includes(search.toLowerCase())) && (!institutionSearch || `${s.name} ${s.type} ${s.state} ${s.status}`.toLowerCase().includes(institutionSearch.toLowerCase()))), [schools, search, institutionSearch])
    const directoryPageCount = Math.max(1, Math.ceil(directoryRows.length / INSTITUTION_PAGE_SIZE)),
        recordsPageCount = Math.max(1, Math.ceil(recordRows.length / INSTITUTION_PAGE_SIZE)),
        schoolsPageCount = Math.max(1, Math.ceil(schoolRows.length / INSTITUTION_PAGE_SIZE))
    const visibleDirectoryRows = directoryRows.slice((Math.min(directoryPage, directoryPageCount) - 1) * INSTITUTION_PAGE_SIZE, Math.min(directoryPage, directoryPageCount) * INSTITUTION_PAGE_SIZE)
    const visibleRecordRows = recordRows.slice((Math.min(recordsPage, recordsPageCount) - 1) * INSTITUTION_PAGE_SIZE, Math.min(recordsPage, recordsPageCount) * INSTITUTION_PAGE_SIZE)
    const visibleSchoolRows = schoolRows.slice((Math.min(schoolsPage, schoolsPageCount) - 1) * INSTITUTION_PAGE_SIZE, Math.min(schoolsPage, schoolsPageCount) * INSTITUTION_PAGE_SIZE)
    const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
        if (!canImport) {
            setNotice('Your account cannot import institution records.');
            e.target.value = '';
            return
        }
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const parsed = parseCsv(await file.text());
            if (parsed.length < 2) throw Error('No data rows found.');
            const h = parsed[0].map((v, i) => v.trim().replace(i === 0 ? /^\uFEFF/ : '', '').toLowerCase().replace(/[\s-]+/g, '_'));
            const aliases: Record<string, keyof RecordRow> = {
                institution: 'institution',
                name: 'institution',
                institution_type: 'institutionType',
                type: 'institutionType',
                state: 'state',
                year: 'year',
                department: 'department',
                faculty: 'department',
                programme: 'programme',
                program: 'programme',
                course: 'programme',
                gender: 'gender',
                demographic: 'gender',
                nationality: 'gender',
                enrolment: 'enrolment',
                enrollment: 'enrolment',
                applications: 'applications',
                admitted: 'admitted',
                graduation_rate: 'graduationRate',
                gpa: 'gpa',
                loan_disbursed: 'loanDisbursed',
                loan_disbursement: 'loanDisbursed',
                scholarship_disbursed: 'scholarshipDisbursed',
                scholarships: 'scholarshipDisbursed',
                data_status: 'dataStatus'
            };
            const mapped = h.map(k => aliases[k]);
            if (!mapped.includes('institution') || !mapped.includes('year')) throw Error('CSV must include Institution and Year columns. Download the template for all supported columns.');
            const imported = parsed.slice(1).map(c => {
                const o: Record<string, string> = {};
                mapped.forEach((key, i) => {
                    if (key) o[key] = c[i] || ''
                });
                return {
                    institution: o.institution || '',
                    institutionType: o.institutionType || 'Unspecified',
                    state: o.state || 'Unspecified',
                    year: numeric(o.year),
                    department: o.department || 'Unspecified',
                    programme: o.programme || 'Unspecified',
                    gender: o.gender || 'Not stated',
                    enrolment: numeric(o.enrolment),
                    applications: numeric(o.applications),
                    admitted: numeric(o.admitted),
                    graduationRate: numeric(o.graduationRate),
                    gpa: numeric(o.gpa),
                    loanDisbursed: numeric(o.loanDisbursed),
                    scholarshipDisbursed: numeric(o.scholarshipDisbursed),
                    dataStatus: 'Not verified'
                } satisfies RecordRow
            });
            if (canImport) {
                const saved = await api<{saved: number}>('/admissions', {method: 'PUT', body: JSON.stringify({records: imported})});
                const refreshed = await api<{records: RecordRow[]}>('/admissions');
                setRows(refreshed.records.map(normalizeRecord));
                setNotice(`${saved.saved} rows imported as not verified.`)
            } else {
                setRows(current => [...current, ...imported]);
                setNotice(`${imported.length} rows imported as not verified.`)
            }
        } catch (err) {
            setNotice(err instanceof Error ? err.message : 'The CSV could not be read.')
        } finally {
            e.target.value = ''
        }
    }
    const verifyRecord = async (record: RecordRow) => {
        if (!record.id || !canVerifyRecords || verifyingRecordId) return;
        setVerifyingRecordId(record.id);
        try {
            const result = await api<{record: {id: string; dataStatus: string}}>(`/admissions/${record.id}/verify`, {method: 'PATCH'});
            setRows(current => current.map(item => item.id === result.record.id ? {...item, dataStatus: result.record.dataStatus} : item));
            setNotice(`${record.institution} ${record.year} record marked as verified.`)
        } catch (error) {
            setNotice(error instanceof Error ? error.message : 'The institution record could not be verified.')
        } finally {
            setVerifyingRecordId(null)
        }
    }
    const institutions = useMemo(() => Array.from(new Set(scoped.map(r => r.institution))), [scoped])
    const totals = useMemo(() => ({
        institutions: institutions.length,
        enrolment: scoped.reduce((a, r) => a + r.enrolment, 0),
        applications: scoped.reduce((a, r) => a + r.applications, 0),
        admitted: scoped.reduce((a, r) => a + r.admitted, 0),
        graduation: scoped.length ? scoped.reduce((a, r) => a + r.graduationRate, 0) / scoped.length : 0,
        loans: scoped.reduce((a, r) => a + r.loanDisbursed, 0),
        scholarships: scoped.reduce((a, r) => a + r.scholarshipDisbursed, 0)
    }), [scoped, institutions])
    const trend = useMemo(() => years.filter(y => year === 'All years' || y === year).map(y => {
        const group = scoped.filter(r => String(r.year) === y);
        return {
            year: y,
            applications: group.reduce((a, r) => a + r.applications, 0),
            admitted: group.reduce((a, r) => a + r.admitted, 0)
        }
    }), [years, scoped, year])
    const institutionMix = useMemo(() => {
        const map = new Map<string, number>();
        scoped.forEach(r => map.set(r.institutionType, (map.get(r.institutionType) || 0) + r.enrolment));
        return Array.from(map, ([name, value]) => ({name, value}))
    }, [scoped])
    const courseData = useMemo(() => {
        const map = new Map<string, { programme: string; gpa: number; count: number; admitted: number }>();
        scoped.forEach(r => {
            const v = map.get(r.programme) || {programme: r.programme, gpa: 0, count: 0, admitted: 0};
            v.gpa += r.gpa;
            v.count++;
            v.admitted += r.admitted;
            map.set(r.programme, v)
        });
        return Array.from(map.values()).map(r => ({...r, gpa: Number((r.gpa / r.count).toFixed(2))})).slice(0, 8)
    }, [scoped])
    const loanData = useMemo(() => {
        const map = new Map<string, { name: string; loans: number; scholarships: number }>();
        scoped.forEach(r => {
            const v = map.get(r.state) || {name: r.state, loans: 0, scholarships: 0};
            v.loans += r.loanDisbursed;
            v.scholarships += r.scholarshipDisbursed;
            map.set(r.state, v)
        });
        return Array.from(map.values()).slice(0, 8)
    }, [scoped])
    const refresh = async () => {
        try {
            const result = await api<{ records: RecordRow[] }>('/admissions');
            setRows(result.records.map(normalizeRecord));
            setLastRefresh(new Date().toLocaleString());
            setNotice('Workspace data refreshed from PostgreSQL.')
        } catch (error) {
            setNotice(error instanceof Error ? error.message : 'The workspace could not be refreshed.')
        }
    }
    const addKpi = (e: FormEvent) => {
        e.preventDefault();
        if (!canManage || !newKpi.name.trim()) return;
        setKpis(v => [...v, {...newKpi, target: numeric(newKpi.target), active: true}]);
        setNewKpi({name: '', definition: '', target: '', unit: '%', owner: ''});
        setNotice('KPI definition saved to PostgreSQL.')
    }
    const addPolicy = (e: FormEvent) => {
        e.preventDefault();
        if (!canManage || !newPolicy.name.trim()) return;
        setPolicies(v => [{...newPolicy, status: 'Draft', updated: new Date().toISOString().slice(0, 10)}, ...v]);
        setNewPolicy({name: '', objective: '', owner: ''});
        setNotice('Policy draft saved to PostgreSQL.')
    }
    const addSchedule = (e: FormEvent) => {
        e.preventDefault();
        if (!canManage) return;
        setSchedules(v => [{...newSchedule, enabled: true}, ...v]);
        setNotice('Report schedule saved to PostgreSQL.')
    }
    const exportRows = () => download(`tms-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`, rowsToCsv(scoped))
    const exportImage = async (e?: MouseEvent<HTMLButtonElement>) => {
        const scope = e?.currentTarget.closest('.tor-panel') || document;
        const svg = scope.querySelector('.tor-chart svg') as SVGSVGElement | null;
        if (!svg) {
            setNotice('No chart is available to export on this page.');
            return
        }
        const xml = new XMLSerializer().serializeToString(svg);
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = (img.naturalWidth || img.width) * 2;
            canvas.height = (img.naturalHeight || img.height) * 2;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const a = document.createElement('a');
            a.download = 'tms-chart.png';
            a.href = canvas.toDataURL('image/png');
            a.click();
            URL.revokeObjectURL(img.src)
        };
        img.onerror = () => setNotice('This chart could not be converted to an image.');
        img.src = URL.createObjectURL(new Blob([xml], {type: 'image/svg+xml;charset=utf-8'}))
    }
    const advancePolicy = (idx: number) => setPolicies(v => v.map((p, i) => i === idx ? {
        ...p,
        status: p.status === 'Draft' ? 'Under review' : p.status === 'Under review' ? 'Approved' : 'Approved'
    } : p))
    const addSchool = async (e: FormEvent) => {
        e.preventDefault();
        try {
            const {institution} = await api<{ institution: School }>('/institutions', {
                method: 'POST',
                body: JSON.stringify(newSchool)
            });
            setSchools(current => [institution, ...current]);
            setSchoolsPage(1);
            setNewSchool({name: '', type: 'Federal University', state: '', address: '', phone: ''});
            setNotice('Institution added to the directory.')
        } catch (error) {
            setNotice(error instanceof Error ? error.message : 'Institution could not be added.')
        }
    }
    const reviewInstitution = async (school: School, decision: 'approve' | 'reject') => {
        try {
            const {institution} = await api<{
                institution: School
            }>(`/institutions/${school.id}/approval`, {method: 'PATCH', body: JSON.stringify({decision})});
            setSchools(current => current.map(item => item.id === school.id ? institution : item));
            setNotice(decision === 'approve' ? `${school.name} approved. Its initial administrator can now sign in.` : `${school.name} registration rejected.`)
        } catch (error) {
            setNotice(error instanceof Error ? error.message : 'Institution approval could not be updated.')
        }
    }
    const onSchoolImport = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const parsed = parseCsv(await file.text());
            if (parsed.length < 2) throw Error('No data rows found.');
            const headers = parsed[0].map((value, index) => value.trim().replace(index === 0 ? /^\uFEFF/ : '', '').toLowerCase().replace(/[\s-]+/g, '_'));
            const institutionIndex = headers.findIndex(value => ['institution', 'name', 'institution_name'].includes(value));
            const typeIndex = headers.findIndex(value => ['type', 'institution_type'].includes(value));
            const stateIndex = headers.indexOf('state');
            const addressIndex = headers.indexOf('address');
            const phoneIndex = headers.findIndex(value => ['phone', 'telephone', 'telephone_phone'].includes(value));
            if (institutionIndex < 0 || typeIndex < 0 || stateIndex < 0) throw Error('CSV must include Institution, Type, and State columns. Address and Phone are optional. Download the template for the correct format.');
            const rows = parsed.slice(1).filter(row => row.some(value => value.trim()));
            if (rows.length > 5000) throw Error('Import up to 5,000 institutions at a time.');
            const institutions = rows.map((row, index) => {
                const institution = {
                    name: (row[institutionIndex] || '').trim(),
                    type: (row[typeIndex] || '').trim(),
                    state: (row[stateIndex] || '').trim(),
                    address: addressIndex < 0 ? null : (row[addressIndex] || '').trim(),
                    phone: phoneIndex < 0 ? null : (row[phoneIndex] || '').trim()
                };
                if (!institution.name || !institution.type || !institution.state) throw Error(`Row ${index + 2} must include an institution, type, and state.`);
                return institution
            });
            if (!institutions.length) throw Error('No institution rows found.');
            const result = await api<{ institutions: School[] }>('/institutions/import', {
                method: 'POST',
                body: JSON.stringify({institutions})
            });
            setSchools(current => {
                const merged = new Map(current.map(school => [school.id, school]));
                result.institutions.forEach(school => merged.set(school.id, school));
                return Array.from(merged.values())
            });
            setSchoolsPage(1);
            setNotice(`${result.institutions.length} institutions imported.`)
        } catch (error) {
            setNotice(error instanceof Error ? error.message : 'The institution CSV could not be read.')
        } finally {
            e.target.value = ''
        }
    }
    const editSchool = async (school: School) => {
        const name = window.prompt('Institution name', school.name);
        if (name === null) return;
        const institutionType = window.prompt('Institution type', school.type);
        if (institutionType === null) return;
        const institutionState = window.prompt('State', school.state);
        if (institutionState === null) return;
        const address = window.prompt('Institution address', school.address || '');
        if (address === null) return;
        const phone = window.prompt('Telephone / phone', school.phone || '');
        if (phone === null) return;
        try {
            const {institution} = await api<{ institution: School }>(`/institutions/${school.id}`, {
                method: 'PATCH',
                body: JSON.stringify({name, type: institutionType, state: institutionState, address, phone})
            });
            setSchools(current => current.map(item => item.id === school.id ? institution : item));
            setNotice('Institution details updated.')
        } catch (error) {
            setNotice(error instanceof Error ? error.message : 'Institution could not be updated.')
        }
    }
    const removeSchool = async (school: School) => {
        if (!window.confirm(`Remove ${school.name} from the institution directory?`)) return;
        try {
            await api(`/institutions/${school.id}`, {method: 'DELETE'});
            setSchools(current => current.filter(item => item.id !== school.id));
            setNotice('Institution removed from the directory.')
        } catch (error) {
            setNotice(error instanceof Error ? error.message : 'Institution could not be removed.')
        }
    }
    const roleOptions = ['Administrator', 'Policymaker', 'Institution analyst', 'Faculty user', 'Donor agency', 'Public viewer']
    return <div className="tor-workspace">
        <div className="tor-prototype-note"><CircleAlert size={16}/><span>Workspace records are read from the database. Institution data should be reviewed and verified before use in reporting.</span>
        </div>
        {notice && <div className="tor-notice" role="status"><Check size={16}/>{notice}
            <button onClick={() => setNotice('')} aria-label="Dismiss">×</button>
        </div>}
        {title === 'Overview' ? <>
            <div className="tor-toolbar">
                <div className="tor-filters">
                    <label>Academic year<select value={year} onChange={e => setYear(e.target.value)}>
                        <option>All years</option>
                        {years.map(y => <option key={y}>{y}</option>)}</select></label>
                    {ministryDashboard?<><label>State<select value={state} onChange={e => setState(e.target.value)}>
                        <option>All states</option>
                        {states.map(x => <option key={x}>{x}</option>)}</select></label>
                    <label>Institution type<select value={type} onChange={e => setType(e.target.value)}>
                        <option>All types</option>
                        {Array.from(new Set(rows.map(r => r.institutionType))).map(x => <option key={x}>{x}</option>)}
                    </select></label></>:<div className="tor-institution-context"><span><small>INSTITUTION STATE</small><strong>{institutionProfile?.state||'—'}</strong></span><span><small>INSTITUTION TYPE</small><strong>{institutionProfile?.type||'—'}</strong></span></div>}
                    <label>Department<select value={department} onChange={e => {
                        setDepartment(e.target.value);
                        setProgramme('All programmes')
                    }}>
                        <option>All departments</option>
                        {departments.map(x => <option key={x}>{x}</option>)}</select></label>
                    <label>Programme<select value={programme} onChange={e => setProgramme(e.target.value)}>
                        <option>All programmes</option>
                        {programmes.map(x => <option key={x}>{x}</option>)}</select></label>
                    <label>Demographic<select value={gender} onChange={e => setGender(e.target.value)}>
                        <option>All demographics</option>
                        {Array.from(new Set(rows.map(r => r.gender))).map(x => <option key={x}>{x}</option>)}
                    </select></label>
                </div>
                <div className="tor-actions">
                    <button className="tor-button secondary" onClick={refresh}><RefreshCw size={15}/>Refresh</button>
                    <button className="tor-button secondary" onClick={exportRows}><FileSpreadsheet size={15}/>Export
                        Excel CSV
                    </button>
                    <button className="tor-button primary" onClick={() => window.print()}><ArrowDownToLine size={15}/>Print
                        / Save PDF
                    </button>
                </div>
            </div>
            <div className="tor-kpis">
                <KpiCard icon={<Building2/>} label="Institutions" value={totals.institutions.toLocaleString()}
                         detail="in current selection"/>
                <KpiCard icon={<GraduationCap/>} label="Enrolment" value={totals.enrolment.toLocaleString()}
                         detail="students in selected records"/>
                <KpiCard icon={<Activity/>} label="Admissions" value={totals.admitted.toLocaleString()}
                         detail={`${totals.applications.toLocaleString()} applications`}/>
                <KpiCard icon={<BarChart3/>} label="Graduation rate" value={`${totals.graduation.toFixed(1)}%`}
                         detail="average for selection"/>
                <KpiCard icon={<Database/>} label="Student support funding"
                         value={currency(totals.loans + totals.scholarships)}
                         detail={`${currency(totals.loans)} loans · ${currency(totals.scholarships)} scholarships`}/>
            </div>
            <div className="tor-charts">
                <section className="panel tor-panel">
                    <div className="tor-panel-head">
                        <div><h2>Admissions and enrolment trend</h2><p>Applications and admitted students across the
                            selected years</p></div>
                        <button className="tor-icon-button" title="Export chart as PNG" onClick={exportImage}><FileImage
                            size={17}/></button>
                    </div>
                    <div className="tor-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={trend}
                                                                                                          margin={{
                                                                                                              top: 10,
                                                                                                              right: 12,
                                                                                                              left: -18,
                                                                                                              bottom: 0
                                                                                                          }}><CartesianGrid
                        strokeDasharray="4 5" vertical={false}/><XAxis dataKey="year"/><YAxis/><Tooltip/><Line
                        type="monotone" dataKey="applications" stroke="#276ef1" strokeWidth={3}
                        activeDot={{r: 6}}/><Line type="monotone" dataKey="admitted" stroke="#25a88a" strokeWidth={3}
                                                  activeDot={{r: 6}}/></LineChart></ResponsiveContainer></div>
                    <div className="tor-chart-legend"><span><i className="blue"/>Applications</span><span><i
                        className="green"/>Admitted</span></div>
                </section>
                <section className="panel tor-panel">
                    <div className="tor-panel-head">
                        <div><h2>Enrolment by institution type</h2><p>Distribution within the current selection</p>
                        </div>
                        <button className="tor-icon-button" title="Export chart as PNG" onClick={exportImage}><FileImage
                            size={17}/></button>
                    </div>
                    <div className="tor-chart tor-donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie
                        data={institutionMix} dataKey="value" nameKey="name" innerRadius={62} outerRadius={95}
                        paddingAngle={3}>{institutionMix.map((_, i) => <Cell key={i}
                                                                             fill={['#276ef1', '#25a88a', '#f2b544', '#8661c5'][i % 4]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer>
                    </div>
                    <div className="tor-chart-legend">{institutionMix.map((x, i) => <span key={x.name}><i
                        style={{background: ['#276ef1', '#25a88a', '#f2b544', '#8661c5'][i % 4]}}/>{x.name}: {x.value.toLocaleString()}</span>)}</div>
                </section>
                <section className="panel tor-panel">
                    <div className="tor-panel-head">
                        <div><h2>Funding allocation - loans and scholarships</h2><p>Recorded loans and scholarships by
                            state</p></div>
                        <button className="tor-icon-button" title="Export chart as PNG" onClick={exportImage}><FileImage
                            size={17}/></button>
                    </div>
                    <div className="tor-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={loanData}
                                                                                                         margin={{
                                                                                                             top: 10,
                                                                                                             right: 12,
                                                                                                             left: 0,
                                                                                                             bottom: 0
                                                                                                         }}><CartesianGrid
                        strokeDasharray="4 5" vertical={false}/><XAxis dataKey="name"/><YAxis
                        tickFormatter={v => `${Math.round(v / 1000000)}m`}/><Tooltip
                        formatter={v => currency(Number(v))}/><Bar dataKey="loans" name="Student loans" fill="#25a88a"
                                                                   radius={[6, 6, 0, 0]}/><Bar dataKey="scholarships"
                                                                                               name="Scholarships"
                                                                                               fill="#f2b544"
                                                                                               radius={[6, 6, 0, 0]}/></BarChart></ResponsiveContainer>
                    </div>
                </section>
                <section className="panel tor-panel">
                    <div className="tor-panel-head">
                        <div><h2>Course-level academic performance</h2><p>Average GPA; select a course to inspect its
                            records</p></div>
                        <button className="tor-icon-button" title="Export chart as PNG" onClick={exportImage}><FileImage
                            size={17}/></button>
                    </div>
                    <div className="tor-chart"><ResponsiveContainer width="100%" height="100%"><BarChart
                        data={courseData} margin={{top: 10, right: 12, left: -12, bottom: 24}}><CartesianGrid
                        strokeDasharray="4 5" vertical={false}/><XAxis dataKey="programme" angle={-18} textAnchor="end"
                                                                       interval={0} height={52}/><YAxis
                        domain={[0, 5]}/><Tooltip/><Bar dataKey="gpa" name="Average GPA" fill="#8661c5"
                                                        radius={[6, 6, 0, 0]} onClick={d => {
                        const row = scoped.find(x => x.programme === d.programme);
                        if (row) setSelected(row)
                    }} cursor="pointer"/></BarChart></ResponsiveContainer></div>
                </section>
            </div>
            {selected && <div className="tor-modal-backdrop" role="presentation" onClick={() => setSelected(null)}>
                <section className="tor-modal" role="dialog" aria-modal="true" aria-labelledby="drill-title"
                         onClick={e => e.stopPropagation()}>
                    <button className="tor-modal-close" onClick={() => setSelected(null)} aria-label="Close">×</button>
                    <span className="tor-kicker">COURSE-LEVEL DRILL-DOWN</span><h2
                    id="drill-title">{selected.programme}</h2>
                    <p>{selected.institution} · {selected.department} · {selected.state} · {selected.year}</p>
                    <div className="tor-detail-grid">
                        <div><small>Demographic</small><strong>{selected.gender}</strong></div>
                        <div><small>Enrolment</small><strong>{selected.enrolment.toLocaleString()}</strong></div>
                        <div><small>Applications</small><strong>{selected.applications.toLocaleString()}</strong></div>
                        <div><small>Admitted</small><strong>{selected.admitted.toLocaleString()}</strong></div>
                        <div><small>Graduation rate</small><strong>{selected.graduationRate}%</strong></div>
                        <div><small>Average GPA</small><strong>{selected.gpa.toFixed(2)}</strong></div>
                        <div><small>Student loan</small><strong>{currency(selected.loanDisbursed)}</strong></div>
                        <div><small>Scholarship</small><strong>{currency(selected.scholarshipDisbursed)}</strong></div>
                    </div>
                </section>
            </div>}
        </> : null}
        {title === 'Institutions' && <>
            <label className="tor-table-search institution-search"><span>Search institution sections</span><input
                type="search" value={institutionSearch} onChange={e => updateInstitutionSearch(e.target.value)}
                placeholder="Search institutions, programmes, states..."/></label>
            <section className="panel tor-module-panel institution-directory-panel">
            <ModuleHeading icon={<Building2/>} title="Institution directory"
                           subtitle="Browse institutional profiles, programme records, and schools."/>
            <div className="institution-tabs" role="tablist" aria-label="Institution sections">
                <button className={institutionTab === 'directory' ? 'selected' : ''} role="tab"
                        aria-selected={institutionTab === 'directory'}
                        onClick={() => setInstitutionTab('directory')}>Institution directory
                </button>
                <button className={institutionTab === 'records' ? 'selected' : ''} role="tab"
                        aria-selected={institutionTab === 'records'}
                        onClick={() => setInstitutionTab('records')}>Institution and programme records
                </button>
                <button className={institutionTab === 'schools' ? 'selected' : ''} role="tab"
                        aria-selected={institutionTab === 'schools'}
                        onClick={() => setInstitutionTab('schools')}>Schools &amp; institutions
                </button>
            </div>
            {institutionTab === 'directory' &&
                <div className="institution-tab-content">
                    <div className="tor-module-actions"><label className="tor-button primary tor-upload"><Upload
                        size={15}/>Import institution data<input type="file" accept=".csv,text/csv"
                                                                 onChange={onImport}/></label>
                        <button className="tor-button secondary" onClick={exportRows}><FileSpreadsheet size={15}/>Export
                            Excel CSV
                        </button>
                        <button className="tor-button secondary"
                                onClick={() => download('tms-institution-template.csv', 'institution,institution_type,state,year,department,programme,gender,enrolment,applications,admitted,graduation_rate,gpa,loan_disbursed,scholarship_disbursed')}>Get
                            import template
                        </button>
                    </div>
                    <p className="tor-info-line">CSV import checks required institution and year fields. Imported rows
                        are marked for review before use. Excel workbooks and API feeds need a connected backend
                        integration.</p><SimpleTable rows={visibleDirectoryRows} onSelect={setSelected}
                                                     canVerify={canVerifyRecords} verifyingRecordId={verifyingRecordId}
                                                     onVerify={verifyRecord}/><TablePagination
                        page={Math.min(directoryPage, directoryPageCount)} pageCount={directoryPageCount}
                        total={directoryRows.length} onPageChange={setDirectoryPage}/>{selected &&
                        <p className="tor-selected-line">Selected: {selected.institution} / {selected.programme} -
                            enrolment {selected.enrolment.toLocaleString()},
                            admissions {selected.admitted.toLocaleString()}, average GPA {selected.gpa.toFixed(2)}.</p>}
                </div>}
            {institutionTab === 'records' && <section className="panel tor-table-panel">
                <div className="tor-panel-head">
                    <div><h2>Institution and programme records</h2>
                        <p>{scoped.filter(r => !recordSearch || `${r.institution} ${r.institutionType} ${r.state} ${r.department} ${r.programme} ${r.year} ${r.dataStatus}`.toLowerCase().includes(recordSearch.toLowerCase())).length} records
                            match your search and selected filters. Select a row to drill down.</p></div>
                    <label className="tor-button secondary tor-upload"><Upload size={15}/>Import CSV<input type="file"
                                                                                                           accept=".csv,text/csv"
                                                                                                           onChange={onImport}/></label>
                </div>
                <div className="tor-table-scroll">
                    <table>
                        <thead>
                        <tr>
                            <th>Institution / programme</th>
                            <th>Type</th>
                            <th>State</th>
                            <th>Year</th>
                            <th>Enrolment</th>
                            <th>Admitted</th>
                            <th>Graduation</th>
                            <th>GPA</th>
                            <th>Loan</th>
                            <th>Scholarship</th>
                            <th>Data status</th>
                        </tr>
                        </thead>
                        <tbody>{scoped.filter(r => !recordSearch || `${r.institution} ${r.institutionType} ${r.state} ${r.department} ${r.programme} ${r.year} ${r.dataStatus}`.toLowerCase().includes(recordSearch.toLowerCase())).slice((Math.min(recordsPage, recordsPageCount) - 1) * INSTITUTION_PAGE_SIZE, Math.min(recordsPage, recordsPageCount) * INSTITUTION_PAGE_SIZE).map((r, i) =>
                            <tr key={`${r.institution}-${r.programme}-${r.gender}-${r.year}-${i}`}
                                onClick={() => setSelected(r)} tabIndex={0}
                                onKeyDown={e => e.key === 'Enter' && setSelected(r)}>
                                <td>
                                    <strong>{r.institution}</strong><small>{r.department} · {r.programme} · {r.gender}</small>
                                </td>
                                <td>{r.institutionType}</td>
                                <td>{r.state}</td>
                                <td>{r.year}</td>
                                <td>{r.enrolment.toLocaleString()}</td>
                                <td>{r.admitted.toLocaleString()}</td>
                                <td>{r.graduationRate}%</td>
                                <td>{r.gpa.toFixed(2)}</td>
                                <td>{currency(r.loanDisbursed)}</td>
                                <td>{currency(r.scholarshipDisbursed)}</td>
                                <td><RecordStatus record={r} canVerify={canVerifyRecords}
                                                  busy={verifyingRecordId !== null}
                                                  verifying={verifyingRecordId === r.id} onVerify={verifyRecord}/>
                                </td>
                            </tr>)}</tbody>
                    </table>
                    {!scoped.filter(r => !recordSearch || `${r.institution} ${r.institutionType} ${r.state} ${r.department} ${r.programme} ${r.year} ${r.dataStatus}`.toLowerCase().includes(recordSearch.toLowerCase())).length &&
                        <p className="tor-empty">No records match your search and filters.</p>}</div>
                <TablePagination page={Math.min(recordsPage, recordsPageCount)} pageCount={recordsPageCount}
                                 total={recordRows.length} onPageChange={setRecordsPage}/>
                <button className="tor-text-button"
                        onClick={() => download('tms-institution-import-template.csv', 'institution,institution_type,state,year,department,programme,gender,enrolment,applications,admitted,graduation_rate,gpa,loan_disbursed,scholarship_disbursed\r\nUniversity of Lagos,University,Lagos,2024,Engineering,Computer Engineering,Female,360,910,535,74,3.5,29200000,7400000')}>Download
                    CSV template
                </button>
                        <span className="tor-refresh-caption">Last local refresh: {lastRefresh}</span></section>}
            {institutionTab === 'schools' && <section className="panel tor-module-panel">
                <div className="tor-module-heading"><span><Building2/></span>
                    <div><h2>Schools &amp; Institutions</h2><p>Add institutions to the workspace or update their
                        directory details.</p></div>
                </div>
                <span className="tor-status review">{schools.length} institutions</span>{canManageInstitutions &&
                <div className="tor-module-actions"><label className="tor-button primary tor-upload"><Upload size={15}/>Import
                    CSV<input type="file" accept=".csv,text/csv" onChange={onSchoolImport}/></label>
                    <button type="button" className="tor-button secondary"
                            onClick={() => download('tms-schools-institutions-template.csv', 'institution,type,state,address,phone\r\nUniversity of Lagos,Federal University,Lagos,"Akoka, Lagos",+2348000000000')}>Download
                        CSV template
                    </button>
                </div>} {canManageInstitutions &&
                <form onSubmit={addSchool} className="tor-form-grid"><label>Institution name<input required
                                                                                                   placeholder="e.g. University of Ibadan"
                                                                                                   value={newSchool.name}
                                                                                                   onChange={e => setNewSchool({
                                                                                                       ...newSchool,
                                                                                                       name: e.target.value
                                                                                                   })}/></label><label>Institution
                    type<select value={newSchool.type}
                                onChange={e => setNewSchool({...newSchool, type: e.target.value})}>
                        <option>Federal University</option>
                        <option>State University</option>
                        <option>Private University</option>
                        <option>Federal Polytechnic</option>
                        <option>State Polytechnic</option>
                        <option>College of Education</option>
                    </select></label><label>State<input required placeholder="State" value={newSchool.state}
                                                        onChange={e => setNewSchool({
                                                            ...newSchool,
                                                            state: e.target.value
                                                        })}/></label>
                    <label>Address<input placeholder="Institution address" value={newSchool.address}
                                          onChange={e => setNewSchool({...newSchool, address: e.target.value})}/></label>
                    <label>Telephone / phone<input type="tel" placeholder="e.g. +234 800 000 0000" value={newSchool.phone}
                                                   onChange={e => setNewSchool({...newSchool, phone: e.target.value})}/></label>
                    <button className="tor-button primary"><Plus size={15}/> Add school</button>
                </form>}
                <div className="tor-table-scroll">
                    <table>
                        <thead>
                        <tr>
                            <th>INSTITUTION</th>
                            <th>TYPE</th>
                            <th>STATE</th>
                            <th>ADDRESS</th>
                            <th>TELEPHONE / PHONE</th>
                            <th>STATUS</th>
                            <th>DIRECTORY ACTION</th>
                        </tr>
                        </thead>
                        <tbody>{visibleSchoolRows.map(school => <tr key={school.id}>
                            <td><strong>{school.name}</strong></td>
                            <td>{school.type}</td>
                            <td>{school.state}</td>
                            <td>{school.address || '—'}</td>
                            <td>{school.phone || '—'}</td>
                            <td><span
                                className={`tor-status ${school.status === 'Active' ? 'verified' : 'review'}`}>{school.status}</span>
                            </td>
                            <td>{school.status === 'Pending approval' && canReviewInstitutions ?
                                <div className="tor-school-actions">
                                    <button className="tor-text-button"
                                            onClick={() => reviewInstitution(school, 'approve')}>Approve
                                    </button>
                                    <button className="tor-text-button danger"
                                            onClick={() => reviewInstitution(school, 'reject')}>Reject
                                    </button>
                                </div> : canManageInstitutions ? <div className="tor-school-actions">
                                    <button className="tor-text-button" onClick={() => editSchool(school)}>Edit
                                        details
                                    </button>
                                    <button className="tor-text-button danger" onClick={() => removeSchool(school)}>
                                        <Trash2 size={14}/> Remove
                                    </button>
                                </div> : null}</td>
                        </tr>)}</tbody>
                    </table>
                    {!schoolRows.length && <div className="tor-empty">No institutions match your search.</div>}</div>
                <TablePagination page={Math.min(schoolsPage, schoolsPageCount)} pageCount={schoolsPageCount}
                                 total={schoolRows.length} onPageChange={setSchoolsPage}/><p className="tor-info-line">
                <Building2 size={15}/> The institution directory is stored in PostgreSQL.</p></section>}
            </section>
        </>}
        {title === 'KPI Management' &&
            <section className="panel tor-module-panel"><ModuleHeading icon={<Activity/>} title="KPI Management"
                                                                       subtitle="Define indicators, calculation notes, targets, units, and accountable teams."/>{canManage ?
                <form className="tor-form-grid" onSubmit={addKpi}><label>KPI name<input required value={newKpi.name}
                                                                                        onChange={e => setNewKpi({
                                                                                            ...newKpi,
                                                                                            name: e.target.value
                                                                                        })}
                                                                                        placeholder="e.g. First-year retention"/></label><label>Definition<input
                    value={newKpi.definition} onChange={e => setNewKpi({...newKpi, definition: e.target.value})}
                    placeholder="How is the metric calculated?"/></label><label>Target<input type="number"
                                                                                             value={newKpi.target}
                                                                                             onChange={e => setNewKpi({
                                                                                                 ...newKpi,
                                                                                                 target: e.target.value
                                                                                             })}/></label><label>Unit<input
                    value={newKpi.unit} onChange={e => setNewKpi({...newKpi, unit: e.target.value})}/></label><label>Owner<input
                    value={newKpi.owner} onChange={e => setNewKpi({...newKpi, owner: e.target.value})}
                    placeholder="Responsible team"/></label>
                    <button className="tor-button primary"><Plus size={15}/>Add KPI</button>
                </form> : <p className="tor-info-line">KPI changes are restricted to workspace administrators.</p>}
                <div className="tor-record-list">{kpis.map((k, i) => <article key={`${k.name}-${i}`}>
                    <div><strong>{k.name}</strong><p>{k.definition || 'Definition needed'} ·
                        Owner: {k.owner || 'Unassigned'}</p></div>
                    <span className="tor-target">Target {k.target}{k.unit}</span>{canManage &&
                    <button className="tor-text-button" onClick={() => setKpis(v => v.map((x, j) => j === i ? {
                        ...x,
                        active: !x.active
                    } : x))}>{k.active ? 'Active' : 'Inactive'}</button>}</article>)}</div>
            </section>}
        {title === 'Policy Management' &&
            <section className="panel tor-module-panel"><ModuleHeading icon={<ShieldCheck/>} title="Policy management"
                                                                       subtitle="Maintain policy objectives and route proposals through review and approval."/>{canManage ?
                <form className="tor-form-grid" onSubmit={addPolicy}><label>Policy name<input required
                                                                                              value={newPolicy.name}
                                                                                              onChange={e => setNewPolicy({
                                                                                                  ...newPolicy,
                                                                                                  name: e.target.value
                                                                                              })}
                                                                                              placeholder="Policy title"/></label><label>Objective<input
                    value={newPolicy.objective} onChange={e => setNewPolicy({...newPolicy, objective: e.target.value})}
                    placeholder="Outcome or policy objective"/></label><label>Owner<input value={newPolicy.owner}
                                                                                          onChange={e => setNewPolicy({
                                                                                              ...newPolicy,
                                                                                              owner: e.target.value
                                                                                          })}
                                                                                          placeholder="Responsible team"/></label>
                    <button className="tor-button primary"><Plus size={15}/>Create draft</button>
                </form> : <p className="tor-info-line">Policy changes are restricted to workspace administrators.</p>}
                <div className="tor-record-list">{policies.map((p, i) => <article key={`${p.name}-${i}`}>
                    <div><strong>{p.name}</strong><p>{p.objective} · Owner: {p.owner || 'Unassigned'} ·
                        Updated {p.updated}</p></div>
                    <span
                        className={`tor-status ${p.status === 'Approved' ? 'verified' : 'review'}`}>{p.status}</span>{canManage &&
                    <button className="tor-button secondary"
                            onClick={() => advancePolicy(i)}>{p.status === 'Draft' ? 'Submit for review' : p.status === 'Under review' ? 'Approve' : 'Approved'}
                        <ChevronRight size={14}/></button>}</article>)}</div>
            </section>}
        {title === 'Reports' && <section className="panel tor-module-panel"><ModuleHeading icon={<FileBarChart/>}
                                                                                           title="Reports and exports"
                                                                                           subtitle="Export the selected institutional dataset or prepare a print-ready PDF report."/>
            <div className="tor-report-grid">
                <article><FileSpreadsheet/><h3>Excel-compatible data</h3><p>Download filtered institution and programme
                    records as CSV for Excel.</p>
                    <button className="tor-button secondary" onClick={exportRows}>Export CSV</button>
                </article>
                <article><FileBarChart/><h3>PDF report</h3><p>Use your browser's print dialog to save this report view
                    as PDF.</p>
                    <button className="tor-button primary" onClick={() => window.print()}>Print / Save PDF</button>
                </article>
                <article><FileImage/><h3>Chart image</h3><p>Export the first visible dashboard chart as a PNG image.</p>
                    <button className="tor-button secondary" onClick={exportImage}>Export chart PNG</button>
                </article>
            </div>
            <h3 className="tor-subheading">Scheduled report setup</h3>{canManage ?
                <form className="tor-form-grid" onSubmit={addSchedule}><label>Report<input value={newSchedule.name}
                                                                                           onChange={e => setNewSchedule({
                                                                                               ...newSchedule,
                                                                                               name: e.target.value
                                                                                           })}/></label><label>Frequency<select
                    value={newSchedule.frequency}
                    onChange={e => setNewSchedule({...newSchedule, frequency: e.target.value})}>
                    <option>Weekly</option>
                    <option>Monthly</option>
                    <option>Quarterly</option>
                </select></label><label>Format<select value={newSchedule.format} onChange={e => setNewSchedule({
                    ...newSchedule,
                    format: e.target.value
                })}>
                    <option>CSV</option>
                </select></label><label>Recipient email<input type="email" value={newSchedule.recipient}
                                                              onChange={e => setNewSchedule({
                                                                  ...newSchedule,
                                                                  recipient: e.target.value
                                                              })} placeholder="name@institution.edu.ng"/></label>
                    <button className="tor-button primary"><Plus size={15}/>Save schedule</button>
                </form> :
                <p className="tor-info-line">Scheduled report setup is restricted to workspace administrators.</p>}
            <div className="tor-record-list">{schedules.map((s, i) => <article key={i}>
                <div><strong>{s.name}</strong><p>{s.frequency} · {s.format} · {s.recipient || 'No recipient'}</p></div>
                <span className="tor-status verified">Scheduled</span>{canManage && <button className="tor-text-button"
                                                                                            onClick={() => setSchedules(v => v.filter((_, j) => j !== i))}>Remove</button>}
            </article>)}</div>
            <p className="tor-info-line">The backend generates scheduled CSV reports. Email delivery requires a
                configured mail service.</p></section>}
        {title === 'Reports' && canManage &&
            <section className="panel tor-module-panel"><ModuleHeading icon={<FileBarChart/>}
                                                                       title="Generated scheduled reports"
                                                                       subtitle="Download CSV snapshots generated by the backend scheduler."/>
                <div className="tor-record-list">{reportRuns.map(run => <article key={run.id}>
                    <div><strong>{run.name}</strong><p>{new Date(run.createdAt).toLocaleString()}</p></div>
                    <button className="tor-button secondary"
                            onClick={() => downloadApiFile(`/reports/runs/${run.id}/download`).catch((error: unknown) => setNotice(error instanceof Error ? error.message : "Report download failed."))}>
                        <ArrowDownToLine size={14}/>Download CSV
                    </button>
                </article>)}{reportRuns.length === 0 &&
                    <p className="tor-empty">Scheduled CSV reports will appear after their first run.</p>}</div>
            </section>}
        {title === 'User Administration' &&
            <section className="panel tor-module-panel"><ModuleHeading icon={<Users/>} title="User Administration"
                                                                       subtitle="Review user accounts and assign the role intended for their work."/>
                <div className="tor-role-note"><ShieldCheck size={17}/><span>Role changes here are a local prototype only. They do not secure routes or protect data; connect institutional OAuth/SSO and server-side permissions before production.</span>
                </div>
                <div className="tor-record-list">{users.map((u, i) => <article key={u.email}>
                    <div><strong>{u.name}</strong><p>{u.email} · {u.institution} · {u.status}</p></div>
                    <select value={u.role} aria-label={`Role for ${u.name}`}
                            onChange={e => setUsers(v => v.map((x, j) => j === i ? {
                                ...x,
                                role: e.target.value
                            } : x))}>{roleOptions.map(r => <option key={r}>{r}</option>)}</select><span
                    className="tor-target">{u.role}</span></article>)}</div>
                <button className="tor-button secondary" onClick={() => setUsers(v => [...v, {
                    name: 'New user',
                    email: `new.user.${v.length + 1}@example.edu.ng`,
                    institution: 'Unassigned',
                    role: 'Public viewer',
                    status: 'Invited'
                }])}><Plus size={15}/>Add invited user
                </button>
            </section>}
        {title === 'System Settings' && <SystemSettings rows={rows} setNotice={setNotice}/>}
    </div>
}

function KpiCard({icon, label, value, detail}: {
    icon: React.ReactNode;
    label: string;
    value: string;
    detail: string
}) {
    return <article className="tor-kpi-card"><span>{icon}</span><small>{label}</small><strong>{value}</strong>
        <p>{detail}</p></article>
}

function ModuleHeading({icon, title, subtitle}: { icon: React.ReactNode; title: string; subtitle: string }) {
    return <header className="tor-module-heading"><span>{icon}</span>
        <div><h2>{title}</h2><p>{subtitle}</p></div>
    </header>
}

function RecordStatus({record, canVerify, busy, verifying, onVerify}: {
    record: RecordRow;
    canVerify: boolean;
    busy: boolean;
    verifying: boolean;
    onVerify: (record: RecordRow) => Promise<void>
}) {
    const className = `tor-status ${record.dataStatus === 'Verified' ? 'verified' : 'review'}`;
    if (!canVerify || !record.id || record.dataStatus === 'Verified') {
        return <span className={className}>{record.dataStatus}</span>
    }
    return <button type="button" className={`${className} tor-status-button`}
                    disabled={busy} aria-label={`Mark ${record.institution} ${record.year} record as verified`}
                    title="Mark as verified" onClick={event => {event.stopPropagation(); void onVerify(record)}}
                    onKeyDown={event => event.stopPropagation()}>
        {verifying ? 'Verifying…' : record.dataStatus}
    </button>
}

function SimpleTable({rows, onSelect, canVerify, verifyingRecordId, onVerify}: {
    rows: RecordRow[];
    onSelect: (r: RecordRow) => void;
    canVerify: boolean;
    verifyingRecordId: string | null;
    onVerify: (record: RecordRow) => Promise<void>
}) {
    return <div className="tor-table-scroll">
        <table>
            <thead>
            <tr>
                <th>Institution</th>
                <th>Type</th>
                <th>State</th>
                <th>Academic year</th>
                <th>Department</th>
                <th>Programme</th>
                <th>Enrolment</th>
                <th>Data status</th>
            </tr>
            </thead>
            <tbody>{rows.map((r, i) => <tr key={`${r.institution}-${r.programme}-${r.year}-${i}`}
                                           onClick={() => onSelect(r)}>
                <td><strong>{r.institution}</strong></td>
                <td>{r.institutionType}</td>
                <td>{r.state}</td>
                <td>{r.year}</td>
                <td>{r.department}</td>
                <td>{r.programme}</td>
                <td>{r.enrolment.toLocaleString()}</td>
                <td><RecordStatus record={r} canVerify={canVerify} busy={verifyingRecordId !== null}
                                  verifying={verifyingRecordId === r.id} onVerify={onVerify}/></td>
            </tr>)}</tbody>
        </table>
    </div>
}

function TablePagination({page, pageCount, total, onPageChange}: {
    page: number;
    pageCount: number;
    total: number;
    onPageChange: (page: number) => void
}) {
    return <nav className="tor-pagination" aria-label="Table pagination">
        <span>{total ? `Showing ${(page - 1) * INSTITUTION_PAGE_SIZE + 1}-${Math.min(page * INSTITUTION_PAGE_SIZE, total)} of ${total}` : 'No rows'} </span>
        <div>
            <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Previous</button>
            <span>Page {page} of {pageCount}</span>
            <button type="button" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>Next</button>
        </div>
    </nav>
}

function SystemSettings({rows, setNotice}: { rows: RecordRow[]; setNotice: (s: string) => void }) {
    const [endpoint, setEndpoint] = useState(() => localStorage.getItem('tms-integration-endpoint') || '');
    const [connection, setConnection] = useState(() => localStorage.getItem('tms-integration-name') || 'NELFUND');
    return <section className="panel tor-module-panel"><ModuleHeading icon={<Database/>}
                                                                      title="System setup and data connections"
                                                                      subtitle="Configure integration details for review before an administrator connects an approved source."/>
        <div className="tor-connection-status"><span className="tor-status review">Not connected</span><span>No external API credentials are configured in this prototype.</span>
        </div>
        <form className="tor-form-grid" onSubmit={e => {
            e.preventDefault();
            localStorage.setItem('tms-integration-endpoint', endpoint);
            localStorage.setItem('tms-integration-name', connection);
            setNotice('Connection details saved locally. The endpoint has not been contacted.')
        }}><label>Source<select value={connection} onChange={e => setConnection(e.target.value)}>
            <option>NELFUND</option>
            <option>Institutional database</option>
            <option>Scholarship service</option>
            <option>Other approved source</option>
        </select></label><label>API base URL<input type="url" value={endpoint}
                                                   onChange={e => setEndpoint(e.target.value)}
                                                   placeholder="https://approved.example.gov.ng/api"/></label>
            <button className="tor-button primary"><Save size={15}/>Save connection details</button>
        </form>
        <div className="tor-settings-grid">
            <article><h3>Data refresh</h3><p>Current sample includes {rows.length} rows. External updates are not
                configured.</p>
                <button className="tor-button secondary"
                        onClick={() => setNotice('Refresh requested. Configure the data service to fetch external updates.')}>Request
                    refresh
                </button>
            </article>
            <article><h3>Import validation</h3><p>Check imported data structure and review status before reports use
                it.</p><span className="tor-status review">Manual review required</span></article>
            <article><h3>Security</h3><p>Secrets, encryption, authentication, and audit trails must be implemented in
                the service layer.</p><span className="tor-status review">Backend setup required</span></article>
        </div>
        <p className="tor-info-line">Do not put API secrets in this browser app. Configure credentials and secure
            connections on a protected server.</p></section>
}
