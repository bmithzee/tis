import 'dotenv/config'
import crypto from 'node:crypto'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import pg from 'pg'
import apiRoutes from './routes/index.js'
import {createAudit, createSessionDurationMinutes, safeEqual, safeUser, csv} from './routes/shared.js'

const {Pool} = pg
const app = express()
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.PGSSL === 'true' ? {rejectUnauthorized: true} : undefined,
    connectionTimeoutMillis: 3000
})
pool.on('error',err=>console.error('PG pool error:',err.message))
const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173'
const sessionSecret = process.env.SESSION_SECRET || ''
const cookieName = 'tms_session'
const oidcConfigured = Boolean(process.env.OIDC_ISSUER_URL && process.env.OIDC_CLIENT_ID && process.env.OIDC_CLIENT_SECRET && process.env.OIDC_REDIRECT_URI)
const localAuthEnabled = process.env.NODE_ENV !== 'production' && process.env.LOCAL_AUTH_ENABLED === 'true'
const audit = createAudit(pool)
const sessionDurationMinutes = createSessionDurationMinutes(pool)

function signTransaction(value) {
    const data = Buffer.from(JSON.stringify(value)).toString('base64url');
    const mac = crypto.createHmac('sha256', sessionSecret).update(data).digest('base64url');
    return `${data}.${mac}`
}
function verifyTransaction(value) {
    if (!value || !sessionSecret) return null;
    const [data, mac] = value.split('.');
    if (!data || !mac) return null;
    const expected = crypto.createHmac('sha256', sessionSecret).update(data).digest('base64url');
    if (!safeEqual(mac, expected)) return null;
    try {
        return JSON.parse(Buffer.from(data, 'base64url').toString())
    } catch {
        return null
    }
}
const secureCookie = process.env.SESSION_COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production'
function setCookie(res, name, value, maxAge) {
    res.cookie(name, value, {httpOnly: true, secure: secureCookie, sameSite: 'lax', path: '/', maxAge})
}
function clearCookie(res, name) {
    res.clearCookie(name, {httpOnly: true, secure: secureCookie, sameSite: 'lax', path: '/'})
}
if (!sessionSecret || sessionSecret.length < 32) console.warn('SESSION_SECRET must be set to at least 32 characters before production use.')

app.disable('x-powered-by')
app.use(helmet({crossOriginResourcePolicy: {policy: 'cross-origin'}}))
app.use(cors({
    origin: frontendOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type']
}))
app.use(express.json({limit: '8mb'}))
app.use('/api', (req, res, next) => {
    const writes = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method), origin = req.get('origin');
    if (writes && origin && origin !== frontendOrigin) return res.status(403).json({error: 'The request origin is not allowed.'});
    next()
})
app.use('/api', apiRoutes({
    pool,
    frontendOrigin,
    sessionSecret,
    cookieName,
    oidcConfigured,
    localAuthEnabled,
    setCookie,
    clearCookie,
    signTransaction,
    verifyTransaction,
    audit,
    sessionDurationMinutes,
    safeUser
}))
app.use((error, _req, res, _next) => {
    console.error(error);
    if (error.code === '23505')
        return res.status(409).json({error: 'A record with that value already exists.'});
    if (['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', '57P03', '08000', '08003', '08006'].includes(error.code))
        return res.status(503).json({error: 'The database is starting. Please try again shortly.'});
    res.status(error.statusCode || 500).json({error: error.statusCode === 403 ? error.message : 'The server could not complete the request.'})
})
const port = Number(process.env.PORT) || 4000

async function generateDueReports() {
    // const client=await pool.connect()
    let client
    try {
        // await client.query('BEGIN')
        client = await pool.connect()
        await client.query('BEGIN')

        const due = await client.query("SELECT id,name,frequency FROM scheduled_reports WHERE enabled=true AND next_run_at<=now() FOR UPDATE SKIP LOCKED")
        for (const schedule of due.rows) {
            const data = await client.query(`SELECT i.name AS          institution,
                                                    i.type AS          institution_type,
                                                    i.state,
                                                    r.academic_year AS year,
                                                    r.department,
                                                    r.programme,
                                                    r.demographic AS   gender,
                                                    r.enrolment,
                                                    r.applications,
                                                    r.admitted,
                                                    r.graduation_rate,
                                                    r.gpa,
                                                    r.loan_disbursed,
                                                    r.scholarship_disbursed,
                                                    r.data_status
                                             FROM admission_records r
                                                      JOIN institutions i ON i.id = r.institution_id
                                             ORDER BY i.name, r.academic_year`)
            const headers = ['institution', 'institution_type', 'state', 'year', 'department', 'programme', 'gender', 'enrolment', 'applications', 'admitted', 'graduation_rate', 'gpa', 'loan_disbursed', 'scholarship_disbursed', 'data_status']
            const content = [headers.join(','), ...data.rows.map(row => headers.map(key => csv(row[key])).join(','))].join('\r\n')
            await client.query('INSERT INTO report_runs(schedule_id,report_name,content) VALUES($1,$2,$3)', [schedule.id, schedule.name, Buffer.from(content, 'utf8')])
            await client.query("UPDATE scheduled_reports SET last_run_at=now(),next_run_at=now()+CASE frequency WHEN 'Weekly' THEN interval '7 days' WHEN 'Quarterly' THEN interval '3 months' ELSE interval '1 month' END WHERE id=$1", [schedule.id])
            await client.query("INSERT INTO audit_logs(action,resource,resource_id,details) VALUES('scheduled_report_generated','scheduled_reports',$1,$2)", [schedule.id, {
                name: schedule.name,
                rows: data.rowCount
            }])
        }
        await client.query('COMMIT')
    }
        // catch(error){await client.query('ROLLBACK');console.error('Scheduled report generation failed:',error.message)}finally{client.release()}
    catch (error) {
        if (client) await client.query('ROLLBACK').catch(() => {
        })
        console.error('Scheduled report generation failed:', error.message)
    } finally {
        client?.release()
    }
}

async function start() {
    const retries = Number(process.env.DATABASE_STARTUP_RETRIES) || 60
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            await pool.query('SELECT 1')
            app.listen(port, () => {
                console.log(`TMS API listening on port ${port}`);
                setInterval(generateDueReports, 60_000)
            })
            return
        } catch (error) {
            if (attempt === retries) {
                console.error(`PostgreSQL did not become ready after ${retries} attempts.`, error.message);
                process.exitCode = 1;
                await pool.end();
                return
            }
            console.log(`Waiting for PostgreSQL (${attempt}/${retries})...`)
            await new Promise(resolve => setTimeout(resolve, 1000))
        }
    }
}

start()
process.on('SIGTERM', async () => {
    await pool.end();
    process.exit(0)
})
