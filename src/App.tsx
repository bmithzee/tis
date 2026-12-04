import {useEffect,useState} from 'react'
import {Route, Routes} from 'react-router-dom'
import {Moon, Sun} from 'lucide-react'
import LandingPage from './pages/landing/LandingPage.tsx'
import LoginPage from './pages/login/LoginPage'
import OverviewPage from './views/pages/OverviewPage/OverviewPage.tsx'
import InstitutionsPage from './views/pages/InstitutionsPage/InstitutionsPage.tsx'
import KpiManagementPage from './views/pages/KpiManagementPage/KpiManagementPage.tsx'
import PolicyManagementPage from './views/pages/PolicyManagementPage/PolicyManagementPage.tsx'
import ReportsPage from './views/pages/ReportsPage/ReportsPage.tsx'
import StudentsPage from './views/pages/StudentsPage/StudentsPage.tsx'
import InstitutionRegistrationPage from './views/pages/InstitutionRegistrationPage/InstitutionRegistrationPage.tsx'
import UserAdministrationPage from './views/pages/UserAdministrationPage/UserAdministrationPage.tsx'
import SubAdminsPage from './pages/users/SubAdminsPage'
import SystemSettingsPage from './views/pages/SystemSettingsPage/SystemSettingsPage.tsx'
import RequireAuth from './components/RequireAuth.tsx'
import {useTheme} from './ThemeContext'

function App() {
    const {theme, toggleTheme} = useTheme()
    const [isLoggedIn,setIsLoggedIn]=useState(()=>Boolean(localStorage.getItem('tms-current-user')))

    useEffect(()=>{
        const syncAuthState=()=>setIsLoggedIn(Boolean(localStorage.getItem('tms-current-user')))
        window.addEventListener('tms-auth-state-changed',syncAuthState)
        window.addEventListener('storage',syncAuthState)
        return()=>{
            window.removeEventListener('tms-auth-state-changed',syncAuthState)
            window.removeEventListener('storage',syncAuthState)
        }
    },[])

    return <>

        {!isLoggedIn &&
            <button type="button" className="theme-toggle" onClick={toggleTheme}
                    aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                    title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
                {theme === 'light' ? <Moon size={20}/> : <Sun size={20}/>}
            </button>}

        <Routes>
            <Route path="/" element={<LandingPage/>}/>
            <Route path="/login" element={<LoginPage/>}/>
            <Route path="/register-institution" element={<InstitutionRegistrationPage/>}/>
            <Route path="/dashboard" element={<RequireAuth><OverviewPage/></RequireAuth>}/>
            <Route path="/institutions" element={<RequireAuth><InstitutionsPage/></RequireAuth>}/>
            <Route path="/students" element={<RequireAuth><StudentsPage/></RequireAuth>}/>
            <Route path="/kpis" element={<RequireAuth><KpiManagementPage/></RequireAuth>}/>
            <Route path="/policies" element={<RequireAuth><PolicyManagementPage/></RequireAuth>}/>
            <Route path="/reports" element={<RequireAuth><ReportsPage/></RequireAuth>}/>
            <Route path="/users" element={<RequireAuth><UserAdministrationPage/></RequireAuth>}/>
            <Route path="/sub-admins" element={<RequireAuth><SubAdminsPage/></RequireAuth>}/>
            <Route path="/settings" element={<RequireAuth><SystemSettingsPage/></RequireAuth>}/>
            <Route path="*" element={<LandingPage/>}/>
        </Routes>

    </>
}

export default App
