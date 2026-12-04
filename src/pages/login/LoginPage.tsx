import {FormEvent,useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight, CircleHelp, LoaderCircle, LockKeyhole, ShieldCheck, Users, X} from 'lucide-react'
import logo from '../../assets/img/coat-of-arms-png.png'
import pwing from '../../assets/img/tms-throw-up.png'
import {ApiError,api} from '../../lib/api'

function Brand({light = false}: { light?: boolean }) {
    return <Link to="/" className={`brand ${light ? 'brand-light' : ''}`}>
        <span className="brand-mark"><img src={logo} style={{height: 50, width: 50, borderRadius: 10}}
                                          alt="Logo"/></span>
        <span className="brand-copy"><small>TERTIARY INFORMATION SYSTEM</small></span>
    </Link>
}

function LoginPage() {
    const [authConfig,setAuthConfig]=useState<{oidc:boolean;localPassword:boolean}>({oidc:false,localPassword:false})
    const [showPassword, setShowPassword] = useState(false)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [message, setMessage] = useState('')
    const [isLoading, setIsLoading] = useState(false)

    useEffect(()=>{api<{oidc:boolean;localPassword:boolean}>('/auth/config').then(setAuthConfig).catch(()=>setMessage('The sign-in service is unavailable. Start the TMS backend and try again.'));const params=new URLSearchParams(location.search);const error=params.get('error'),reason=params.get('reason');if(reason==='inactive')setMessage('You were signed out after 2 minutes of inactivity. Sign in again to continue.');else if(error==='institution_pending_approval')setMessage('Your institution still needs Ministry approval. You can sign in after the Ministry approves it.');else if(error)setMessage(error==='account_not_provisioned'?'Your account has not been provisioned. Contact your workspace administrator.':'Sign-in could not be completed. Check your account with your identity provider.')},[])

    async function handleSubmit(e: FormEvent) {
        e.preventDefault()
        setMessage('')
        setIsLoading(true)
        try{
            for(let attempt=0;;attempt++){
                try{
                    await api('/auth/local',{method:'POST',body:JSON.stringify({email,password})})
                    location.assign('/dashboard')
                    return
                }catch(error){
                    const temporary=!(error instanceof ApiError)||error.status>=500
                    if(!temporary||attempt>=3)throw error
                    await new Promise(resolve=>window.setTimeout(resolve,500*(attempt+1)))
                }
            }
        }
        catch(error){setMessage(error instanceof Error?error.message:'Sign-in failed. Try again.')}
        finally{setIsLoading(false)}
    }

    const startSso=()=>{location.assign(`${import.meta.env.VITE_API_BASE_URL||''}/api/auth/login`)}

    return <main className="login-page">
        <div className="login-left">
            <div className="login-left-top">
                <Brand light/>
                <span className="secure-label">
                <LockKeyhole size={13}/>
                    {authConfig.oidc?'SECURE INSTITUTIONAL SIGN-IN':'AUTHENTICATION STATUS'}
                </span>
            </div>
            <div className="login-message">
                <span className="section-kicker light-kicker">TERTIARY INFORMATION SYSTEMS</span>
                <h1>Welcome to a<br/>more informed<br/><span>future.</span></h1>
                <p>
                    One trusted space for institutional insights, performance
                    indicators and better education planning.
                </p>
                <div className="login-visual">
                    <img src={pwing} className="login-illustration" alt="TIS education data illustration"/>
                </div>
            </div>
            <div className="login-left-footer">
                <span>
                    <ShieldCheck size={15}/>
                    Built with data responsibility in mind
                </span>
                <span>FEDERAL MINISTRY OF EDUCATION</span>
            </div>
        </div>
        <div className="login-right">

            <Link to="/" className="back-home">
                <ArrowRight className="back-arrow" size={16}/>
                Back to home
            </Link>

            <div className="login-form-wrap">
                <div className="login-welcome-icon">
                    <span className="brand-mark">
                        <img src={logo}
                             style={{height: 50, width: 50}}
                             alt={'Logo'}
                        />
                    </span>
                </div>
                <span className="section-kicker">YOUR WORKSPACE AWAITS</span><h2>Sign in to TIS</h2><p
                className="form-intro">Use your authorised institutional account to continue.</p>
                {authConfig.oidc&&<button className="button button-primary sign-in-button" type="button" onClick={startSso}><ShieldCheck size={17}/> Continue with institutional sign-in <ArrowRight size={17}/></button>}
                {authConfig.localPassword&&<><div className="login-divider"><small>DEVELOPMENT SIGN-IN</small></div><form onSubmit={handleSubmit}><label htmlFor="email">Work email</label>
                    <div className="input-wrap"><span><Users size={17}/></span>
                        <input id="email" type="email"
                               autoComplete="username"
                               placeholder="name@institution.edu.ng"
                               value={email}
                               onChange={e => setEmail(e.target.value)}
                        />
                    </div>

                    <div className="password-label">
                        <label htmlFor="password">Password</label>
                        <a href="mailto:tms-support@example.gov.ng?subject=Password%20assistance">Forgot password?</a>
                    </div>

                    <div className="input-wrap">
                        <span>
                            <LockKeyhole size={17}/>
                        </span>
                        <input id="password"
                               type={showPassword ? 'text' : 'password'}
                               autoComplete="current-password"
                               placeholder="Enter your password"
                               value={password}
                               onChange={e => setPassword(e.target.value)}
                        />
                        <button type="button" className="show-password"
                                onClick={() => setShowPassword(!showPassword)}>
                            {showPassword ? 'Hide' : 'Show'}
                        </button>
                    </div>

                    <div className="form-options">
                        <label className="remember">
                            <input type="checkbox"/> <span>Keep me signed in</span>
                        </label>
                        <span className="protected"><ShieldCheck size={14}/> Secure session</span>
                    </div>

                    {message && <div className="form-message" role="alert">{message}</div>}

                    <button className="button button-primary sign-in-button" type="submit" disabled={isLoading}>Sign in
                        {
                            isLoading ?
                                <LoaderCircle size={17} className="animate-spin"/> :
                                <ArrowRight size={17}/>
                        }
                    </button>
                </form></>}
                {!authConfig.oidc&&!authConfig.localPassword&&<div className="form-message" role="status">Authentication is not configured. Set up institutional OIDC in the backend or enable local development sign-in.</div>}
                <div className="login-divider">

                    <small>NEED ACCESS?</small>

                </div>
                <p className="access-help">Is your institution new to TIS?
                    <Link to="/register-institution"> Register your institution</Link>. Existing accounts are managed by your institution's administrator.
                </p>
                <div className="login-note"><CircleHelp size={16}/><span>For your security, never share your password or verification codes.</span>
                </div>
            </div>
            <div className="login-bottom"><span>© {new Date().getFullYear()} TIS Portal</span><span><LockKeyhole
                size={12}/> Privacy & security</span>
            </div>
        </div>
    </main>
}


export default LoginPage


