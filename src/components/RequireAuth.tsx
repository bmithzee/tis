import {ReactNode,useEffect,useState} from 'react'
import {Navigate} from 'react-router-dom'
import {ShieldCheck} from 'lucide-react'
import {api} from '../lib/api'
import './auth-state.css'

export type PortalAccount={id:string;name:string;email:string;role:string;institutionId:string|null;institution:string;status:string;permissions?:string[]}
const inactivityLimitMs=2*60*1000

export default function RequireAuth({children}:{children:ReactNode}){
    const [state,setState]=useState<'loading'|'ready'|'signed-out'|'maintenance'>('loading')
    useEffect(()=>{let active=true;Promise.all([api<{user:PortalAccount}>('/auth/me'),api<{settings:{maintenance?:boolean}}>('/settings')]).then(([session,config])=>{const {user}=session;localStorage.setItem('tms-current-user',JSON.stringify(user));window.dispatchEvent(new Event('tms-auth-state-changed'));if(active)setState(config.settings.maintenance&&user.role!=='Super admin'?'maintenance':'ready')}).catch(()=>{localStorage.removeItem('tms-current-user');window.dispatchEvent(new Event('tms-auth-state-changed'));if(active)setState('signed-out')});return()=>{active=false}},[])
    useEffect(()=>{
        if(state!=='ready')return
        let lastActivity=Date.now()
        let timer=0
        let loggingOut=false
        const expire=async()=>{
            if(loggingOut)return
            loggingOut=true
            window.clearTimeout(timer)
            window.removeEventListener('pointerdown',recordActivity)
            window.removeEventListener('pointermove',recordActivity)
            window.removeEventListener('keydown',recordActivity)
            window.removeEventListener('wheel',recordActivity)
            window.removeEventListener('touchstart',recordActivity)
            window.removeEventListener('click',recordActivity)
            window.removeEventListener('focus',checkInactivity)
            document.removeEventListener('visibilitychange',checkInactivity)
            const logout=api('/auth/logout',{method:'POST'}).catch(()=>undefined)
            await Promise.race([logout,new Promise(resolve=>window.setTimeout(resolve,1500))])
            localStorage.removeItem('tms-current-user')
            window.dispatchEvent(new Event('tms-auth-state-changed'))
            window.location.replace('/login?reason=inactive')
        }
        const checkInactivity=()=>{
            window.clearTimeout(timer)
            const remaining=inactivityLimitMs-(Date.now()-lastActivity)
            if(remaining<=0)void expire()
            else timer=window.setTimeout(()=>void expire(),remaining)
        }
        const recordActivity=()=>{
            if(document.visibilityState==='hidden')return
            lastActivity=Date.now()
            checkInactivity()
        }
        const events=['pointerdown','pointermove','keydown','wheel','touchstart','click'] as const
        events.forEach(event=>window.addEventListener(event,recordActivity,{passive:true}))
        window.addEventListener('focus',checkInactivity)
        document.addEventListener('visibilitychange',checkInactivity)
        checkInactivity()
        return()=>{
            window.clearTimeout(timer)
            events.forEach(event=>window.removeEventListener(event,recordActivity))
            window.removeEventListener('focus',checkInactivity)
            document.removeEventListener('visibilitychange',checkInactivity)
        }
    },[state])
    if(state==='loading')return <div className="auth-loading"><span className="status-dot"/>Checking your secure session…</div>
    if(state==='maintenance')return <main className="auth-maintenance"><ShieldCheck size={25}/><h1>Workspace maintenance</h1><p>The portal is temporarily unavailable while administrators update the workspace. Please try again shortly.</p></main>
    return state==='ready'?children:<Navigate to="/login" replace/>
}
