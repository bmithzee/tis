import {Link} from 'react-router-dom'
import { Activity, ArrowRight, ArrowUpRight, BarChart3, Building2, Check, ChevronDown, ChevronRight, FileText, GraduationCap, Landmark, Mail, MapPin, Phone, Settings2, ShieldCheck, Users } from 'lucide-react'
import logo from '../../assets/img/coat-of-arms-png.png'

function Brand({light = false}: { light?: boolean }) {
    return <Link to="/" className={`brand ${light ? 'brand-light' : ''}`}>
        <span className="brand-mark">
            {/*<Landmark size={21} strokeWidth={2.2}/>*/}
            <img src={logo}
                 style={{height: 50, width: 50, borderRadius: 10}}
                 alt={'Logo'}
            />
        </span>
        <span className="brand-copy">
            {/*<strong>TMS<span>.</span></strong>*/}
            <small>TERTIARY MANAGEMENT</small>
        </span>
    </Link>
}

function SlidersIcon() {
    return <Settings2 size={22}/>
}

function LandingPage() {
    return <main className="landing">

        <nav className="site-nav container">
            <Brand/>
            <div className="site-links">
                <a href="#platform">Home</a><a href="#capabilities">Capabilities</a><a href="#about">About TIS</a>
            </div>
            <div className="nav-actions">
                <Link className="nav-login" to="/login">Sign in</Link>
                <Link className="button button-primary nav-cta" to="/dashboard">Explore portal
                    <ArrowRight size={16}/>
                </Link>
            </div>
        </nav>

        <section className="hero container">
            <div className="hero-copy">
                <div className="eyebrow"><span className="eyebrow-dot"/> FEDERAL MINISTRY OF EDUCATION <span
                    className="eyebrow-line"/></div>
                <h1>Better data.<br/><span>Stronger institutions.</span></h1>
                <p className="hero-lede">A clearer view of tertiary education in Nigeria. Bring institutional data,
                    performance indicators and policy insights together in one trusted platform.</p>
                <div className="hero-actions"><Link to="/login" className="button button-primary button-large">Access
                    the portal <ArrowRight size={18}/></Link><a className="text-link" href="#platform">Discover the
                    platform <ChevronRight size={17}/></a></div>
                <div className="hero-proof">
                    <div className="proof-avatars"><span>F</span><span>I</span><span>P</span></div>
                    <p><strong>One connected view</strong><br/>for education stakeholders nationwide</p></div>
            </div>
            <div className="hero-visual" id="platform">
                <div className="visual-orbit orbit-one"></div>
                <div className="visual-orbit orbit-two"></div>
                <div className="dashboard-preview">
                    <div className="preview-top">
                        <div className="preview-brand"><span className="mini-mark"><Landmark
                            size={14}/></span><span>TMS <small>INSIGHTS</small></span></div>
                        <span className="live-pill"><i/> Live overview</span></div>
                    <div className="preview-heading">
                        <div><small>EDUCATION AT A GLANCE</small><h3>National overview</h3></div>
                        <span className="preview-year">2024 <ChevronDown size={13}/></span></div>
                    <div className="preview-stats">
                        <div><span>Total institutions</span><strong>312</strong><small className="up"><ArrowUpRight
                            size={12}/> 4.8% this year</small></div>
                        <div><span>Student enrolment</span><strong>2.84M</strong><small className="up"><ArrowUpRight
                            size={12}/> 6.2% this year</small></div>
                    </div>
                    <div className="preview-chart-head"><strong>Admission trends</strong><span>2019 — 2024</span></div>
                    <div className="preview-chart">
                        <svg viewBox="0 0 460 145" role="img" aria-label="Illustrative upward admissions trend">
                            <defs>
                                <linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1">
                                    <stop offset="0%" stopColor="#3478f6" stopOpacity=".24"/>
                                    <stop offset="100%" stopColor="#3478f6" stopOpacity="0"/>
                                </linearGradient>
                            </defs>
                            {[25, 60, 95, 130].map(y => <line key={y} x1="0" y1={y} x2="460" y2={y} stroke="#e8edf5"
                                                              strokeDasharray="4 5"/>)}
                            <path
                                d="M0 112 C38 105 43 87 76 94 S129 67 153 78 S207 55 230 63 S281 39 306 51 S359 25 383 35 S430 12 460 18 L460 145 L0 145 Z"
                                fill="url(#areaFill)"/>
                            <path
                                d="M0 112 C38 105 43 87 76 94 S129 67 153 78 S207 55 230 63 S281 39 306 51 S359 25 383 35 S430 12 460 18"
                                fill="none" stroke="#3478f6" strokeWidth="3" strokeLinecap="round"/>
                        </svg>
                        <div className="chart-labels">
                            <span>2019</span><span>2020</span><span>2021</span><span>2022</span><span>2023</span><span>2024</span>
                        </div>
                    </div>
                    <div className="preview-bottom"><span><i className="legend-blue"/> Applications</span><span><i
                        className="legend-green"/> Admissions</span><span
                        className="preview-view">View insights <ArrowRight size={12}/></span></div>
                </div>
                <div className="floating-note note-top"><span className="note-icon"><Activity size={17}/></span>
                    <div><small>Performance indicators</small><strong>One source of truth</strong></div>
                    <Check size={16} className="note-check"/></div>
                <div className="floating-note note-bottom"><span className="note-icon note-icon-green"><ShieldCheck
                    size={18}/></span>
                    <div><small>Data integrity</small><strong>Secure by design</strong></div>
                </div>
                <div className="hero-glow"></div>
            </div>
            <div className="hero-bottom-label"><span>01 / 03</span><span className="label-rule"/><span>INSIGHT FOR IMPACT</span>
            </div>
        </section>

        <section className="trust-strip">
            <div className="container trust-inner"><span>DESIGNED TO SUPPORT</span>
                <div><Landmark size={19}/> Universities</div>
                <div><Building2 size={19}/> Polytechnics</div>
                <div><GraduationCap size={20}/> Colleges of Education</div>
                <div><Users size={19}/> Policy makers</div>
            </div>
        </section>

        <section className="section capabilities container" id="capabilities">
            <div className="section-heading">
                <div><span className="section-kicker">ONE PLATFORM, CONNECTED INSIGHTS</span><h2>Everything you need
                    to<br/>see the bigger picture.</h2></div>
                <p>From admissions and institutional records to KPIs and reporting, TMS helps turn fragmented
                    information into a more useful picture of tertiary education.</p></div>
            <div className="capability-grid">
                <article className="capability-card feature-card">
                    <div className="cap-icon icon-blue"><BarChart3 size={22}/></div>
                    <span className="card-index">01</span><h3>Performance at a glance</h3><p>Track admissions,
                    enrolment, graduation and other agreed performance indicators with clear visual summaries.</p><a
                    href="#about">Explore analytics <ArrowUpRight size={15}/></a>
                    <div className="mini-bars">{[35, 55, 43, 72, 60, 90, 75, 100, 84, 95, 69, 110].map((h, i) => <span
                        key={i} style={{height: `${h}px`, opacity: .35 + i * .055}}/>)}</div>
                </article>
                <article className="capability-card">
                    <div className="cap-icon icon-green">
                        <Building2 size={22}/>
                    </div>
                    <span className="card-index">02</span>
                    <h3>Institutional directory</h3>
                    <p>A central view of tertiary institutions and the data they provide.</p>
                    <a href="#about">Institution management <ArrowUpRight size={15}/></a>
                </article>
                <article className="capability-card">
                    <div className="cap-icon icon-gold">
                        <SlidersIcon/>
                    </div>
                    <span className="card-index">03</span>
                    <h3>Flexible KPI Management</h3>
                    <p>Define and refine metrics with stakeholders as reporting needs evolve.</p>
                    <a href="#about">Explore KPI tools <ArrowUpRight size={15}/></a>
                </article>
                <article className="capability-card">
                    <div className="cap-icon icon-purple"><FileText size={22}/></div>
                    <span className="card-index">04</span><h3>Reports that travel further</h3><p>Prepare clear reports
                    for planning, policy discussions and accountability.</p><a href="#about">Reporting
                    features <ArrowUpRight size={15}/></a></article>
            </div>
        </section>

        <section className="impact-section" id="about">
            <div className="container impact-inner">
                <div className="impact-copy"><span
                    className="section-kicker light-kicker">A CLEARER VIEW OF THE SECTOR</span><h2>Turn information<br/>into
                    informed action.</h2><p>TMS is designed to help education stakeholders see trends, identify gaps and
                    make better-informed decisions about institutional performance and resource allocation.</p><Link
                    to="/login" className="button button-white">Enter TMS Portal <ArrowRight size={17}/></Link></div>
                <div className="impact-list">
                    <div>
                        <span>01</span>
                        <div>
                            <h3>Bring data together</h3>
                            <p>Support structured data imports and connected sources.</p>
                        </div>
                        <Check size={18}/>
                    </div>
                    <div>
                        <span>02</span>
                        <div>
                            <h3>Understand what matters</h3>
                            <p>Explore KPIs by year, institution, state and
                                programme.
                            </p>
                        </div>
                        <Check size={18}/>
                    </div>
                    <div>
                        <span>03</span>
                        <div>
                            <h3>Share actionable reports</h3>
                            <p>Make findings easier to communicate and use.</p>
                        </div>
                        <Check size={18}/>
                    </div>
                </div>
            </div>
        </section>

        <footer className="site-footer">
            <div className="container footer-main">
                <div className="footer-brand-block">
                    <Brand light/>
                    <p>Connecting tertiary education data, institutional performance and policy insights to support clearer planning across Nigeria.</p>
                    <span className="footer-ministry-label">FEDERAL MINISTRY OF EDUCATION · NIGERIA</span>
                </div>
                <div className="footer-columns">
                    <div className="footer-column">
                        <h3>Explore TMS</h3>
                        <a href="#platform">Platform overview</a>
                        <a href="#capabilities">Capabilities</a>
                        <a href="#about">Our impact</a>
                        <Link to="/login">Sign in to the portal</Link>
                    </div>
                    <div className="footer-column">
                        <h3>Ministry</h3>
                        <a href="https://education.gov.ng/about-us/" target="_blank" rel="noreferrer">About the Ministry <ArrowUpRight size={13}/></a>
                        <a href="https://education.gov.ng/" target="_blank" rel="noreferrer">Official website <ArrowUpRight size={13}/></a>
                        <a href="https://education.gov.ng/contact-us/" target="_blank" rel="noreferrer">Contact and services <ArrowUpRight size={13}/></a>
                    </div>
                    <div className="footer-column footer-contact">
                        <h3>Get in touch</h3>
                        <a href="mailto:info@education.gov.ng"><Mail size={15}/> info@education.gov.ng</a>
                        <a href="tel:+2348163653484"><Phone size={15}/> +234 816 3653 484</a>
                        <a href="https://maps.google.com/?q=Federal+Secretariat+Phase+III+Abuja" target="_blank" rel="noreferrer"><MapPin size={15}/> Federal Secretariat Phase III,<br/> Abuja, Nigeria 900242</a>
                    </div>
                </div>
            </div>
            <div className="container footer-bottom">
                <span>© {new Date().getFullYear()} TMS Portal. All rights reserved.</span>
                <span>Institutional insight for a stronger tertiary education system.</span>
                <a href="https://education.gov.ng/" target="_blank" rel="noreferrer">Federal Ministry of Education <ArrowUpRight size={13}/></a>
            </div>
        </footer>

    </main>
}


export default LandingPage


