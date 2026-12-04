import {FormEvent, useEffect, useState} from 'react'
import {ArrowLeft, ArrowRight, Building2, Check, CheckCircle2, LoaderCircle, LockKeyhole, ShieldCheck} from 'lucide-react'
import {Link} from 'react-router-dom'
import {api} from '../../lib/api'
import logo from '../../assets/img/coat-of-arms-png.png'
import './institution-registration.css'

type Registration = {institutionName: string; institutionType: string; state: string; address: string; phone: string; adminName: string; role: string; email: string; password: string; confirmPassword: string}
const initial: Registration = {institutionName: '', institutionType: 'Federal University', state: '', address: '', phone: '', adminName: '', role: '', email: '', password: '', confirmPassword: ''}
const registrationRoles = ['Proprietress', 'Proprietor', 'Head teacher', 'Principal', 'Vice principal', 'Teacher', 'Registrar', 'Bursar', 'Administrator', 'Other']
const states = ['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara']

export default function InstitutionRegistrationPage() {
    const [form, setForm] = useState(initial), [localPassword, setLocalPassword] = useState(false), [loading, setLoading] = useState(false), [submitted, setSubmitted] = useState(false), [emailSent, setEmailSent] = useState(false), [error, setError] = useState('')
    useEffect(() => {
        api<{localPassword: boolean}>('/auth/config').then(config => setLocalPassword(config.localPassword)).catch(() => setError('The registration service is unavailable. Please try again later.'))
    }, [])

    const submit = async (event: FormEvent) => {
        event.preventDefault()
        if (localPassword && form.password !== form.confirmPassword) { setError('Passwords do not match.'); return }
        setLoading(true)
        setError('')
        try {
            const {confirmPassword, ...registrationPayload} = form
            const result = await api<{notificationSent: boolean}>('/institutions/register', {method: 'POST', body: JSON.stringify(registrationPayload)})
            setEmailSent(result.notificationSent)
            setSubmitted(true)
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'Registration could not be submitted.')
        } finally {
            setLoading(false)
        }
    }

    if (submitted) return <main className="institution-registration registration-success-page">
        <div className="registration-grid-pattern"/>
        <section className="registration-success-card" role="status">
            <Link to="/login" className="registration-back"><ArrowLeft size={15}/> Back to sign in</Link>
            <div className="registration-success-icon"><CheckCircle2 size={34}/></div>
            <span className="registration-kicker">REGISTRATION RECEIVED</span>
            <h1>Your institution is in review</h1>
            <p>We’ve received the institution details and initial administrator account. The administrator can sign in once an authorised Ministry of Education administrator approves the registration.</p>
            <div className={`registration-email-status ${emailSent ? 'sent' : 'not-sent'}`} role="status">
                {emailSent ? <><CheckCircle2 size={16}/><span>Welcome email sent to <strong>{form.email}</strong>.</span></> : <><ShieldCheck size={16}/><span>Your registration is saved, but we couldn’t send the confirmation email. Please contact support if you need help.</span></>}
            </div>
            <div className="registration-success-status"><span><Check size={15}/></span><div><strong>Application submitted</strong><small>Ministry approval is the next step</small></div><span className="registration-status-pill">Under review</span></div>
            <Link className="registration-primary-link" to="/login">Return to sign in <ArrowRight size={16}/></Link>
        </section>
    </main>

    return <main className="institution-registration">
        <div className="registration-grid-pattern"/>
        <div className="registration-layout">
            <section className="registration-story">
                <Link to="/login" className="registration-brand"><span className="registration-brand-mark"><img src={logo} alt="TIS logo"/></span><span><strong>TIS</strong><small>TERTIARY INFORMATION SYSTEM</small></span></Link>
                <div className="registration-story-copy">
                    <span className="registration-eyebrow"><span/> INSTITUTION ONBOARDING</span>
                    <h1>Bring your institution into <span>focus.</span></h1>
                    <p>Create your institution’s account to securely share student and programme information with Nigeria’s tertiary education system.</p>
                </div>
                <div className="registration-process" aria-label="Registration process">
                    <div className="registration-process-step current"><span>01</span><div><strong>Submit details</strong><small>Institution and administrator</small></div><i/></div>
                    <div className="registration-process-line"/>
                    <div className="registration-process-step"><span>02</span><div><strong>Ministry review</strong><small>Application is checked</small></div></div>
                    <div className="registration-process-line"/>
                    <div className="registration-process-step"><span>03</span><div><strong>Account access</strong><small>Sign in after approval</small></div></div>
                </div>
                <div className="registration-story-footer"><ShieldCheck size={16}/><span>Access is enabled only after Ministry approval.</span></div>
                <div className="registration-decoration registration-decoration-a"/><div className="registration-decoration registration-decoration-b"/>
            </section>

            <section className="registration-form-card">
                <div className="registration-form-top"><div><span className="registration-form-step">STEP 1 OF 3</span><span className="registration-progress"><i/></span></div><Link to="/login" className="registration-signin-link">Already registered? <strong>Sign in</strong></Link></div>
                <div className="registration-form-heading"><div className="registration-form-icon"><Building2 size={19}/></div><span className="registration-kicker">NEW INSTITUTION</span><h2>Start your registration</h2><p>Enter your institution’s details and the first administrator’s contact information.</p></div>
                <form onSubmit={submit}>
                    <div className="registration-form-section"><div className="registration-section-heading"><span>01</span><div><strong>Institution details</strong><small>Tell us about your school</small></div></div>
                        <label>Institution name<input required minLength={3} autoComplete="organization" value={form.institutionName} onChange={event => setForm({...form, institutionName: event.target.value})} placeholder="e.g. University of Lagos"/></label>
                        <div className="registration-form-row"><label>Institution type<select value={form.institutionType} onChange={event => setForm({...form, institutionType: event.target.value})}><option>Federal University</option><option>State University</option><option>Private University</option><option>Federal Polytechnic</option><option>State Polytechnic</option><option>College of Education</option><option>Other tertiary institution</option></select></label><label>State<select required value={form.state} onChange={event => setForm({...form, state: event.target.value})}><option value="">Select state</option>{states.map(state => <option key={state}>{state}</option>)}</select></label></div>
                        <label>Institution address<input autoComplete="street-address" value={form.address} onChange={event => setForm({...form, address: event.target.value})} placeholder="Street, town or campus address"/></label>
                        <label>Telephone / phone<input type="tel" autoComplete="tel" value={form.phone} onChange={event => setForm({...form, phone: event.target.value})} placeholder="e.g. +234 800 000 0000"/></label>
                    </div>
                    <div className="registration-form-section"><div className="registration-section-heading"><span>02</span><div><strong>Initial administrator</strong><small>Primary contact for this institution</small></div></div>
                        <label>Full name<input required minLength={2} autoComplete="name" value={form.adminName} onChange={event => setForm({...form, adminName: event.target.value})} placeholder="Enter full name"/></label>
                        <div className="registration-form-row"><label>Work email<input required type="email" autoComplete="email" value={form.email} onChange={event => setForm({...form, email: event.target.value})} placeholder="admin@institution.edu.ng"/></label><label>Your role<select required value={form.role} onChange={event => setForm({...form, role: event.target.value})}><option value="">Select your role</option>{registrationRoles.map(role => <option key={role}>{role}</option>)}</select></label></div>
                        {localPassword && <><div className="registration-form-row"><label>Sign-in password<input required type="password" minLength={12} autoComplete="new-password" value={form.password} onChange={event => setForm({...form, password: event.target.value})} placeholder="At least 12 characters"/></label><label>Confirm password<input required type="password" minLength={12} autoComplete="new-password" value={form.confirmPassword} onChange={event => setForm({...form, confirmPassword: event.target.value})} placeholder="Re-enter password"/></label></div><small className="registration-field-hint"><LockKeyhole size={12}/> Use at least 12 characters.</small></>}
                    </div>
                    {error && <div className="registration-error" role="alert">{error}</div>}
                    <div className="registration-approval-note"><ShieldCheck size={17}/><span><strong>Approval required</strong><small>Submitting this form does not grant account access. The Ministry must approve the institution first.</small></span></div>
                    <button className="registration-submit" type="submit" disabled={loading}>{loading ? 'Submitting application…' : 'Submit registration'}{loading ? <LoaderCircle size={17} className="animate-spin"/> : <ArrowRight size={17}/>}</button>
                    <p className="registration-privacy"><LockKeyhole size={12}/> Your information is used to verify and set up your institution.</p>
                </form>
            </section>
        </div>
    </main>
}
