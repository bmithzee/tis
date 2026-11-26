import 'dotenv/config'
import bcrypt from 'bcryptjs'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import pg from 'pg'

const {Pool}=pg
const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.PGSSL==='true'?{rejectUnauthorized:true}:undefined})
try{
  const schema=await readFile(fileURLToPath(new URL('./schema.sql',import.meta.url)),'utf8')
  await pool.query(schema)
  const localAuthEnabled=process.env.NODE_ENV!=='production'&&process.env.LOCAL_AUTH_ENABLED==='true'
  const email=String(process.env.BOOTSTRAP_ADMIN_EMAIL||'').trim().toLowerCase()
  const name=String(process.env.BOOTSTRAP_ADMIN_NAME||'TMS Development Super Admin').trim()
  const password=String(process.env.BOOTSTRAP_ADMIN_PASSWORD||'')
  if(localAuthEnabled&&email&&password){
    if(password.length<12)throw Error('BOOTSTRAP_ADMIN_PASSWORD must be at least 12 characters for local password sign-in.')
    const existing=await pool.query('SELECT id FROM users WHERE lower(email)=lower($1) LIMIT 1',[email])
    if(existing.rowCount){
      console.log(`Development admin already exists: ${email}`)
    }else{
      const hash=await bcrypt.hash(password,12)
      const inserted=await pool.query(`INSERT INTO users(email,full_name,role,status,password_hash) VALUES($1,$2,'Super admin','Active',$3) ON CONFLICT(email) DO NOTHING RETURNING email`,[email,name,hash])
      console.log(inserted.rowCount?`Development admin created: ${email}`:`Development admin already exists: ${email}`)
    }
  }
  console.log('Database schema is up to date.')
}catch(error){console.error('Database migration failed:',error.message);process.exitCode=1}
finally{await pool.end()}
