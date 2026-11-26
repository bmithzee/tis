import {useEffect, useRef, useState} from 'react'
import {LogOut} from 'lucide-react'
import {api} from '../lib/api'

export default function LogoutConfirmationModal({open,onClose}:{open:boolean;onClose:()=>void}){
    const [loggingOut,setLoggingOut]=useState(false)
    const loggingOutRef=useRef(false)
    const cancelButtonRef=useRef<HTMLButtonElement>(null)
    const dialogRef=useRef<HTMLDivElement>(null)
    const closeRef=useRef(onClose)

    useEffect(()=>{closeRef.current=onClose},[onClose])
    useEffect(()=>{
        if(!open)return
        const previousFocus=document.activeElement as HTMLElement|null
        cancelButtonRef.current?.focus()
        const handleKeyDown=(event:KeyboardEvent)=>{
            if(event.key==='Escape'&&!loggingOutRef.current){closeRef.current();return}
            if(event.key==='Tab'){
                const buttons=dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
                if(!buttons?.length)return
                const first=buttons[0],last=buttons[buttons.length-1]
                if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
                else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
            }
        }
        window.addEventListener('keydown',handleKeyDown)
        return()=>{window.removeEventListener('keydown',handleKeyDown);previousFocus?.focus()}
    },[open])

    async function confirmLogout(){
        if(loggingOut)return
        loggingOutRef.current=true
        setLoggingOut(true)
        try{await api('/auth/logout',{method:'POST'})}
        catch{/* Continue to sign-in if the API cannot be reached. */}
        finally{localStorage.removeItem('tms-current-user');window.location.assign('/login')}
    }

    if(!open)return null
    return <div className="logout-confirm-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget&&!loggingOut)onClose()}}>
        <div className="logout-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="logout-confirm-title" aria-describedby="logout-confirm-description" ref={dialogRef}>
            <div className="logout-confirm-icon"><LogOut size={21}/></div>
            <h2 id="logout-confirm-title">Log out of your account?</h2>
            <p id="logout-confirm-description">You’ll need to sign in again to access your workspace.</p>
            <div className="logout-confirm-actions">
                <button ref={cancelButtonRef} type="button" className="logout-confirm-cancel" onClick={onClose} disabled={loggingOut}>Stay signed in</button>
                <button type="button" className="logout-confirm-submit" onClick={confirmLogout} disabled={loggingOut}>{loggingOut?'Logging out…':'Log out'}</button>
            </div>
        </div>
    </div>
}
