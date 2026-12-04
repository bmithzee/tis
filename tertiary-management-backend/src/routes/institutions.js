import express from 'express'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import {asyncRoute,hasPermission,ministryRoles} from './shared.js'
import {sendInstitutionRegistrationEmail} from '../email.js'

const institutionPermissions=['admissions:write','students:read','students:write','academics:write','loans:write','scholarships:write','support:write','users:manage']

export default function institutionRoutes({pool,authenticate,allowRoles,audit,localAuthEnabled}){
  const router=express.Router()
  router.use('/register',rateLimit({windowMs:60*60*1000,limit:5,standardHeaders:true,legacyHeaders:false}))

  router.post('/register',asyncRoute(async(req,res)=>{
    const name=String(req.body?.institutionName||'').trim(),type=String(req.body?.institutionType||'').trim(),state=String(req.body?.state||'').trim(),address=String(req.body?.address||'').trim(),phone=String(req.body?.phone||'').trim()
    const adminName=String(req.body?.adminName||'').trim(),email=String(req.body?.email||'').trim().toLowerCase(),password=String(req.body?.password||'')
    if(name.length<3||!type||!state||adminName.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({error:'Provide the institution name, type, state, administrator name, and a valid email.'})
    if(localAuthEnabled&&password.length<12)return res.status(400).json({error:'Use a password with at least 12 characters.'})
    const passwordHash=localAuthEnabled?await bcrypt.hash(password,12):null
    const client=await pool.connect()
    try{
      await client.query('BEGIN')
      const institution=await client.query("INSERT INTO institutions(name,type,state,address,phone,status) VALUES($1,$2,$3,$4,$5,'Pending approval') RETURNING id,name,type,state,address,phone,status",[name,type,state,address,phone])
      const account=await client.query("INSERT INTO users(email,full_name,role,institution_id,status,password_hash,permissions) VALUES($1,$2,'Institution administrator',$3,'Pending approval',$4,$5) RETURNING id,email,full_name,role,institution_id,status,permissions",[email,adminName,institution.rows[0].id,passwordHash,JSON.stringify(institutionPermissions)])
      await client.query('INSERT INTO audit_logs(actor_id,action,resource,resource_id,details) VALUES(NULL,$1,$2,$3,$4)',['institution_registration','institutions',institution.rows[0].id,{email}])
      await client.query('COMMIT')
      let notificationSent=false
      try{notificationSent=await sendInstitutionRegistrationEmail({email:account.rows[0].email,adminName,institutionName:name,institutionType:type,state})}
      catch(error){console.error('Institution registration email delivery failed:',error?.code||'SMTP_DELIVERY_FAILED')}
      res.status(201).json({message:'Registration received. A Ministry administrator must approve it before sign-in is enabled.',notificationSent,institution:institution.rows[0],administrator:{id:account.rows[0].id,email:account.rows[0].email}})
    }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
  }))

  router.get('/',authenticate,asyncRoute(async(req,res)=>{
    const ministry=ministryRoles.includes(req.user.role)
    if(ministry&&req.user.role!=='Super admin'&&!hasPermission(req.user,'institutions:read')&&!hasPermission(req.user,'institutions:approve')&&!hasPermission(req.user,'institutions:manage')&&!hasPermission(req.user,'users:manage'))return res.status(403).json({error:'Your Ministry account cannot view the institution directory.'})
    if(!ministry&&!req.user.institution_id)return res.status(403).json({error:'Institution scope is required.'})
    const result=await pool.query('SELECT id,name,type,state,address,phone,status,created_at,updated_at FROM institutions '+(ministry?'':'WHERE id=$1 ')+'ORDER BY name',ministry?[]:[req.user.institution_id])
    res.json({institutions:result.rows})
  }))

  router.patch('/:id/approval',authenticate,asyncRoute(async(req,res)=>{
    if(!hasPermission(req.user,'institutions:approve'))return res.status(403).json({error:'Your account cannot approve institution registrations.'})
    const decision=req.body?.decision
    if(!['approve','reject'].includes(decision))return res.status(400).json({error:'Choose approve or reject.'})
    const client=await pool.connect()
    try{
      await client.query('BEGIN')
      const current=await client.query('SELECT id,status FROM institutions WHERE id=$1 FOR UPDATE',[req.params.id])
      if(!current.rowCount){await client.query('ROLLBACK');return res.status(404).json({error:'Institution not found.'})}
      if(current.rows[0].status!=='Pending approval'){await client.query('ROLLBACK');return res.status(409).json({error:'This institution is no longer awaiting approval.'})}
      const status=decision==='approve'?'Active':'Rejected'
      const institution=await client.query('UPDATE institutions SET status=$1,updated_at=now() WHERE id=$2 RETURNING id,name,type,state,address,phone,status',[status,req.params.id])
      await client.query('UPDATE users SET status=$1,updated_at=now() WHERE institution_id=$2 AND status=$3',[decision==='approve'?'Active':'Suspended',req.params.id,'Pending approval'])
      await client.query('INSERT INTO audit_logs(actor_id,action,resource,resource_id,details) VALUES($1,$2,$3,$4,$5)',[req.user.id,decision==='approve'?'institution_approved':'institution_rejected','institutions',req.params.id,{}])
      await client.query('COMMIT')
      res.json({institution:institution.rows[0]})
    }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
  }))

  router.post('/import',authenticate,asyncRoute(async(req,res)=>{
    if(!hasPermission(req.user,'institutions:manage'))return res.status(403).json({error:'Your account cannot import institutions.'})
    const rows=req.body?.institutions
    if(!Array.isArray(rows)||rows.length>5000)return res.status(400).json({error:'Provide up to 5,000 institutions.'})
    const institutions=rows.map((row,index)=>({index,name:String(row?.name||'').trim(),type:String(row?.type||'').trim(),state:String(row?.state||'').trim(),address:row?.address==null?null:String(row.address).trim(),phone:row?.phone==null?null:String(row.phone).trim()}))
    const invalid=institutions.find(row=>!row.name||!row.type||!row.state)
    if(invalid)return res.status(400).json({error:`Institution row ${invalid.index+1} must include a name, type, and state.`})
    const client=await pool.connect()
    try{
      await client.query('BEGIN')
      const saved=[]
      for(const row of institutions){
        const result=await client.query(`INSERT INTO institutions(name,type,state,address,phone) VALUES($1,$2,$3,COALESCE($4,''),COALESCE($5,'')) ON CONFLICT(name) DO UPDATE SET type=EXCLUDED.type,state=EXCLUDED.state,address=COALESCE($4,institutions.address),phone=COALESCE($5,institutions.phone),updated_at=now() RETURNING id,name,type,state,address,phone,status`,[row.name,row.type,row.state,row.address,row.phone])
        saved.push(result.rows[0])
      }
      await client.query('INSERT INTO audit_logs(actor_id,action,resource,resource_id,details) VALUES($1,$2,$3,$4,$5)',[req.user.id,'institutions_imported','institutions',null,{count:saved.length}])
      await client.query('COMMIT')
      res.status(200).json({institutions:saved})
    }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
  }))

  router.post('/',authenticate,asyncRoute(async(req,res)=>{
    if(!hasPermission(req.user,'institutions:manage'))return res.status(403).json({error:'Your account cannot add institutions.'})
    const {name,type,state}=req.body||{},address=String(req.body?.address||'').trim(),phone=String(req.body?.phone||'').trim()
    if(!String(name||'').trim()||!String(type||'').trim()||!String(state||'').trim())return res.status(400).json({error:'Institution name, type, and state are required.'})
    const result=await pool.query('INSERT INTO institutions(name,type,state,address,phone) VALUES($1,$2,$3,$4,$5) RETURNING id,name,type,state,address,phone,status',[String(name).trim(),String(type).trim(),String(state).trim(),address,phone]);await audit(req.user.id,'institution_created','institutions',result.rows[0].id);res.status(201).json({institution:result.rows[0]})
  }))

  router.patch('/:id',authenticate,allowRoles('Super admin','Ministry administrator','Administrator','Institution administrator'),asyncRoute(async(req,res)=>{
    const {name,type,state,status}=req.body||{},address=req.body?.address,phone=req.body?.phone
    const ministry=ministryRoles.includes(req.user.role)
    if(ministry&&req.user.role!=='Super admin'&&!hasPermission(req.user,'institutions:manage'))return res.status(403).json({error:'Your Ministry account cannot manage institutions.'})
    if(!ministry&&req.user.institution_id!==req.params.id)return res.status(403).json({error:'You can only manage your own institution.'})
    if(status!==undefined&&!ministry)return res.status(403).json({error:'Only Ministry administrators can change institution status.'})
    if(status!==undefined&&!['Pending approval','Active','Review needed','Suspended','Rejected'].includes(status))return res.status(400).json({error:'Unknown institution status.'})
    const result=await pool.query('UPDATE institutions SET name=COALESCE($1,name),type=COALESCE($2,type),state=COALESCE($3,state),address=COALESCE($4,address),phone=COALESCE($5,phone),status=COALESCE($6,status),updated_at=now() WHERE id=$7 RETURNING id,name,type,state,address,phone,status',[name??null,type??null,state??null,address===undefined?null:String(address).trim(),phone===undefined?null:String(phone).trim(),status??null,req.params.id])
    if(!result.rowCount)return res.status(404).json({error:'Institution not found.'})
    await audit(req.user.id,'institution_updated','institutions',req.params.id);res.json({institution:result.rows[0]})
  }))

  router.delete('/:id',authenticate,asyncRoute(async(req,res)=>{if(!hasPermission(req.user,'institutions:manage'))return res.status(403).json({error:'Your account cannot remove institutions.'});const result=await pool.query('DELETE FROM institutions WHERE id=$1 RETURNING id',[req.params.id]);if(!result.rowCount)return res.status(404).json({error:'Institution not found.'});await audit(req.user.id,'institution_removed','institutions',req.params.id);res.status(204).end()}))
  return router
}
