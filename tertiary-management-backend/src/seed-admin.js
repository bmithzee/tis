import 'dotenv/config'
import bcrypt from 'bcryptjs'
import pg from 'pg'

const {Pool}=pg
const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.PGSSL==='true'?{rejectUnauthorized:true}:undefined})
try{
  const email=String(process.env.BOOTSTRAP_ADMIN_EMAIL||'').trim().toLowerCase()
  const name=String(process.env.BOOTSTRAP_ADMIN_NAME||'Portal Super Admin').trim()
  const password=String(process.env.BOOTSTRAP_ADMIN_PASSWORD||'')
  const local=process.env.NODE_ENV!=='production'&&process.env.LOCAL_AUTH_ENABLED==='true'
  const oidc=Boolean(process.env.OIDC_ISSUER_URL&&process.env.OIDC_CLIENT_ID&&process.env.OIDC_CLIENT_SECRET&&process.env.OIDC_REDIRECT_URI)
  if(!email||(!local&&!oidc)||(local&&password.length<12))throw Error('Set a bootstrap email, and configure either development password sign-in with a 12-character password or an OIDC provider.')
  const hash=local?await bcrypt.hash(password,12):null
  const result=await pool.query(`INSERT INTO users(email,full_name,role,status,password_hash) VALUES($1,$2,'Super admin','Active',$3) ON CONFLICT(email) DO UPDATE SET full_name=EXCLUDED.full_name,role='Super admin',status='Active',password_hash=EXCLUDED.password_hash,updated_at=now() RETURNING email`,[email,name,hash])
  console.log(`Bootstrap super admin is ready: ${result.rows[0].email}`)
}catch(error){console.error(error.message);process.exitCode=1}
finally{await pool.end()}
