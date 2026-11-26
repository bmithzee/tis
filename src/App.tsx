import {useEffect, useState} from 'react'
import {Route, Routes} from 'react-router-dom'
import {Moon, Sun} from 'lucide-react'
import LandingPage from './pages/landing/LandingPage.tsx'
import LoginPage from './pages/login/LoginPage'
import DashboardPage from './pages/dashboard/DashboardPage.tsx'
import UsersPage from "./pages/users/UsersPage.tsx";
import SettingsPage from "./pages/settings/SettingsPage.tsx";
import RequireAuth from './components/RequireAuth.tsx'

function App() {
    const [theme, setTheme] = useState<'light' | 'dark'>('light')

    useEffect(() => {
        const savedTheme = localStorage.getItem('tms-theme')
        if (savedTheme === 'light' || savedTheme === 'dark') setTheme(savedTheme)
    }, [])

    useEffect(() => {
        document.documentElement.dataset.theme = theme
        localStorage.setItem('tms-theme', theme)
    }, [theme])

    const toggleTheme = () => setTheme(current => current === 'light' ? 'dark' : 'light')

    return <>

        <button type="button" className="theme-toggle" onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
            {theme === 'light' ? <Moon size={20}/> : <Sun size={20}/>}
        </button>

        <Routes>
            <Route path="/" element={<LandingPage/>}/>
            <Route path="/login" element={<LoginPage/>}/>
            <Route path="/dashboard" element={<RequireAuth><DashboardPage/></RequireAuth>}/>
            <Route path="/institutions" element={<RequireAuth><DashboardPage/></RequireAuth>}/>
            <Route path="/kpis" element={<RequireAuth><DashboardPage/></RequireAuth>}/>
            <Route path="/policies" element={<RequireAuth><DashboardPage/></RequireAuth>}/>
            <Route path="/reports" element={<RequireAuth><DashboardPage/></RequireAuth>}/>
            <Route path="/users" element={<RequireAuth><UsersPage/></RequireAuth>}/>
            <Route path="/settings" element={<RequireAuth><SettingsPage/></RequireAuth>}/>
            <Route path="*" element={<LandingPage/>}/>
        </Routes>

    </>
}

export default App
