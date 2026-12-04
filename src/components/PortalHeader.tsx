import {useEffect, useRef, useState} from 'react'
import {Bell, ChevronDown, ChevronRight, LogOut, Menu, Moon, Search, Sun} from 'lucide-react'
import {api} from '../lib/api'
import {useTheme} from '../ThemeContext'
import type {PortalAccount} from './RequireAuth'
import LogoutConfirmationModal from './LogoutConfirmationModal'

function cachedAccount():PortalAccount|null{
    try{return JSON.parse(localStorage.getItem('tms-current-user')||'null') as PortalAccount|null}catch{return null}
}

export default function PortalHeader({title,onMobileMenu,search,onSearchChange,searchPlaceholder='Search anything...',showShortcut=false}:{title:string;onMobileMenu:()=>void;search:string;onSearchChange:(value:string)=>void;searchPlaceholder?:string;showShortcut?:boolean}){
    const {theme,toggleTheme}=useTheme()
    const [account,setAccount]=useState<PortalAccount|null>(cachedAccount)
    const [profileOpen,setProfileOpen]=useState(false)
    const [logoutOpen,setLogoutOpen]=useState(false)
    const profileMenuRef=useRef<HTMLDivElement>(null)
    const profileButtonRef=useRef<HTMLButtonElement>(null)
    const initials=account?.name?.trim().split(/\s+/).map(part=>part[0]).join('').slice(0,2).toUpperCase()||'…'

    useEffect(()=>{
        let active=true
        api<{user:PortalAccount}>('/auth/me').then(({user})=>{
            if(!active)return
            setAccount(user)
            localStorage.setItem('tms-current-user',JSON.stringify(user))
        }).catch(()=>undefined)
        return()=>{active=false}
    },[])

    useEffect(()=>{
        const closeOnOutsideClick=(event:PointerEvent)=>{
            if(profileMenuRef.current&&!profileMenuRef.current.contains(event.target as Node))setProfileOpen(false)
        }
        window.addEventListener('pointerdown',closeOnOutsideClick)
        return()=>window.removeEventListener('pointerdown',closeOnOutsideClick)
    },[])

    useEffect(()=>{
        if(!profileOpen)return
        const closeOnEscape=(event:KeyboardEvent)=>{
            if(event.key==='Escape'){setProfileOpen(false);profileButtonRef.current?.focus()}
        }
        window.addEventListener('keydown',closeOnEscape)
        return()=>window.removeEventListener('keydown',closeOnEscape)
    },[profileOpen])

    function openLogout(){setProfileOpen(false);setLogoutOpen(true)}
    function closeLogout(){setLogoutOpen(false);profileButtonRef.current?.focus()}

    return <>
        <header className="topbar">
            <div className="topbar-left">
                <button type="button" className="mobile-menu" onClick={onMobileMenu} aria-label="Open navigation"><Menu size={21}/></button>
                <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14}/><strong>{title}</strong></div>
            </div>
            <div className="topbar-right">
                <div className="global-search"><Search size={16}/><input aria-label={searchPlaceholder} placeholder={searchPlaceholder} value={search} onChange={event=>onSearchChange(event.target.value)}/>{showShortcut&&<kbd>⌘ K</kbd>}</div>
                <button type="button" className="icon-button" aria-label="Notifications"><Bell size={18}/><i/></button>
                <button type="button" className="icon-button theme-header-button" onClick={toggleTheme}
                        aria-label={`Switch to ${theme==='light'?'dark':'light'} mode`}
                        title={`Switch to ${theme==='light'?'dark':'light'} mode`} aria-pressed={theme==='dark'}>
                    {theme==='light'?<Moon size={18}/>:<Sun size={18}/>}
                </button>
                <div className="topbar-divider"/>
                <div className="header-profile-menu" ref={profileMenuRef}>
                    <button ref={profileButtonRef} type="button" className="mini-profile mini-profile-trigger" aria-haspopup="menu" aria-expanded={profileOpen} onClick={()=>setProfileOpen(value=>!value)}>
                        <span className="profile-avatar">{initials}</span>
                        <span className="mini-profile-copy"><strong>{account?.name||'Loading profile…'}</strong><small>{account?.role||' '}</small></span>
                        <ChevronDown size={14}/>
                    </button>
                    {profileOpen&&<div className="profile-dropdown" role="menu">
                        <div className="profile-dropdown-identity"><strong>{account?.name||'Account'}</strong><span>{account?.email||' '}</span><small>{account?.role||' '}</small></div>
                        <button type="button" role="menuitem" onClick={openLogout}><LogOut size={16}/> Log out</button>
                    </div>}
                </div>
            </div>
        </header>
        <LogoutConfirmationModal open={logoutOpen} onClose={closeLogout}/>
    </>
}
