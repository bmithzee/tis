import crypto from 'node:crypto'

export const asyncRoute=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next)
export const userSelect=`SELECT u.id,u.email,u.full_name,u.role,u.institution_id,u.status,u.permissions,u.password_hash,u.auth_subject,i.name AS institution_name FROM users u LEFT JOIN institutions i ON i.id=u.institution_id`
export const safeUser=row=>({id:row.id,name:row.full_name,email:row.email,role:row.role,institutionId:row.institution_id,institution:row.institution_name||'',status:row.status,permissions:row.permissions||[]})
export const ministryRoles=['Super admin','Ministry administrator','Administrator']
export const hasPermission=(user,permission)=>user.role==='Super admin'||user.role==='Administrator'||(user.role==='Institution administrator'&&['admissions:write','students:read','students:write','academics:write','loans:write','scholarships:write','support:write','users:manage'].includes(permission))||(Array.isArray(user.permissions)&&user.permissions.includes(permission))
export const csv=value=>`"${String(value??'').replaceAll('"','""')}"`
export const safeEqual=(a,b)=>{const x=Buffer.from(String(a));const y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y)}
export function createAudit(pool){return (actor,action,resource,resourceId=null,details={})=>pool.query('INSERT INTO audit_logs(actor_id,action,resource,resource_id,details) VALUES($1,$2,$3,$4,$5)',[actor||null,action,resource,resourceId,details])}
export function createSessionDurationMinutes(pool){return async()=>{const result=await pool.query("SELECT settings->>'sessionTimeout' AS timeout FROM app_settings WHERE id=true");return ({'15 minutes':15,'30 minutes':30,'1 hour':60,'4 hours':240})[result.rows[0]?.timeout]||30}}
