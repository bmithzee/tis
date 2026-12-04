import express from 'express'
import bcrypt from 'bcryptjs'
import {asyncRoute,hasPermission,ministryRoles,safeUser,userSelect} from './shared.js'

const permissionSet=new Set(['institutions:read','institutions:approve','institutions:manage','settings:manage','admissions:write','students:read','students:tabs:manage','students:write','academics:write','loans:write','scholarships:write','support:write','users:manage'])
const institutionRoles=['Institution administrator','Institution staff']
const ministryRole=role=>ministryRoles.includes(role)

export default function userRoutes({pool,authenticate,allowRoles,audit,localAuthEnabled}){
  const router=express.Router()

  router.get('/',authenticate,asyncRoute(async(req,res)=>{
    const ministry=ministryRole(req.user.role)
    if(ministry&&req.user.role!=='Super admin'&&!hasPermission(req.user,'users:manage'))return res.status(403).json({error:'Your Ministry account cannot manage users.'})
    if(!ministry&&req.user.role!=='Institution administrator'&&!hasPermission(req.user,'users:manage'))return res.status(403).json({error:'Your account cannot manage users.'})
    if(!ministry&&!req.user.institution_id)return res.status(403).json({error:'Institution scope is required.'})
    const result=await pool.query(`${userSelect} ${ministry?'':'WHERE u.institution_id=$1'} ORDER BY u.created_at DESC`,ministry?[]:[req.user.institution_id])
    res.json({users:result.rows.map(safeUser)})
  }))

  router.post('/',authenticate,asyncRoute(async(req,res)=>{
    const name=String(req.body?.name||'').trim(),email=String(req.body?.email||'').trim().toLowerCase(),requestedRole=String(req.body?.role||''),institutionId=String(req.body?.institutionId||'')
    const password=String(req.body?.password||'')
    const permissions=Array.isArray(req.body?.permissions)?[...new Set(req.body.permissions.map(String))]:[]
    if(name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({error:'Provide a valid name and work email.'})
    if(localAuthEnabled&&password.length<12)return res.status(400).json({error:'Set an initial password with at least 12 characters.'})
    if(permissions.some(permission=>!permissionSet.has(permission)))return res.status(400).json({error:'One or more permissions are not supported.'})
    const ministry=ministryRole(req.user.role),institutionAdmin=req.user.role==='Institution administrator'&&hasPermission(req.user,'users:manage')
    if(ministry&&req.user.role!=='Super admin'&&!hasPermission(req.user,'users:manage'))return res.status(403).json({error:'Your Ministry account cannot manage users.'})
    let role=requestedRole,scope=institutionId||null
    if(institutionAdmin){
      scope=req.user.institution_id
      if(role!=='Institution staff')return res.status(403).json({error:'Institution administrators can only create sub-admin accounts.'})
    }else if(ministry){
      if(req.user.role==='Super admin'){
        if(!['Ministry administrator',...institutionRoles].includes(role))return res.status(400).json({error:'Choose a Ministry administrator or institution-scoped role.'})
      }else if(!institutionRoles.includes(role))return res.status(403).json({error:'Only the Ministry super admin can create Ministry administrators.'})
      if(institutionRoles.includes(role)&&!scope)return res.status(400).json({error:'Select an institution for institution-scoped users.'})
      if(!institutionRoles.includes(role))scope=null
    }else return res.status(403).json({error:'Your account cannot create users.'})
    if(scope){const institution=await pool.query("SELECT id FROM institutions WHERE id=$1 AND status='Active'",[scope]);if(!institution.rowCount)return res.status(400).json({error:'Choose an approved institution.'})}
    const studentPermissions=['admissions:write','students:read','students:write','academics:write','loans:write','scholarships:write','support:write']
    const granted=role==='Institution administrator'?['admissions:write','students:read','students:write','academics:write','loans:write','scholarships:write','support:write','users:manage']:institutionAdmin?permissions.filter(permission=>studentPermissions.includes(permission)):role==='Ministry administrator'&&permissions.some(permission=>studentPermissions.includes(permission))?[...new Set([...permissions,'institutions:read'])]:permissions
    const passwordHash=localAuthEnabled?await bcrypt.hash(password,12):null
    const result=await pool.query("INSERT INTO users(email,full_name,role,institution_id,status,permissions,password_hash) VALUES($1,$2,$3,$4,'Invited',$5,$6) RETURNING id,email,full_name,role,institution_id,status,permissions",[email,name,role,scope,JSON.stringify(granted),passwordHash])
    await audit(req.user.id,'user_invited','users',result.rows[0].id,{email,role,institutionId:scope,permissions:granted});res.status(201).json({user:safeUser(result.rows[0])})
  }))

  router.patch('/:id',authenticate,asyncRoute(async(req,res)=>{
    const target=await pool.query('SELECT id,role,institution_id,status FROM users WHERE id=$1',[req.params.id])
    if(!target.rowCount)return res.status(404).json({error:'User not found.'})
    const ministry=ministryRole(req.user.role),superAdmin=req.user.role==='Super admin'
    const institutionAdmin=req.user.role==='Institution administrator'&&hasPermission(req.user,'users:manage')&&req.user.institution_id===target.rows[0].institution_id
    const role=req.body?.role,status=req.body?.status,permissions=req.body?.permissions
    if(ministry&&!superAdmin&&!hasPermission(req.user,'users:manage'))return res.status(403).json({error:'Your Ministry account cannot manage users.'})
    if(!superAdmin&&!ministry&&!institutionAdmin)return res.status(403).json({error:'Your account cannot manage this user.'})
    if(institutionAdmin&&target.rows[0].role!=='Institution staff')return res.status(403).json({error:'Institution administrators can only manage their sub-admin accounts.'})
    if(institutionAdmin&&(req.body?.status!==undefined||req.body?.permissions!==undefined||req.body?.role!==undefined))return res.status(403).json({error:'Institution administrators can only edit a sub-admin’s name and email. Ministry administrators manage approval, access, and permissions.'})
    if(ministry&&!superAdmin&&!institutionRoles.includes(target.rows[0].role))return res.status(403).json({error:'Ministry administrators can only manage institution accounts.'})
    const name=req.body?.name===undefined?undefined:String(req.body.name).trim()
    const email=req.body?.email===undefined?undefined:String(req.body.email).trim().toLowerCase()
    if(name!==undefined&&name.length<2)return res.status(400).json({error:'Provide a valid name.'})
    if(email!==undefined&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({error:'Provide a valid work email.'})
    if(target.rows[0].role==='Super admin'){
      if(!superAdmin)return res.status(403).json({error:'Only a Ministry super admin can manage this account.'})
      if(status==='Suspended'&&target.rows[0].id===req.user.id)return res.status(409).json({error:'You cannot suspend your own Ministry super admin account.'})
      if(status==='Suspended'){const active=await pool.query("SELECT count(*)::int AS count FROM users WHERE role='Super admin' AND status='Active'");if(active.rows[0].count<=1)return res.status(409).json({error:'The last active Ministry super admin cannot be suspended.'})}
    }
    if(role!==undefined){
      if(institutionAdmin&&role!=='Institution staff')return res.status(403).json({error:'Institution administrators can only assign the sub-admin role.'})
      if(ministry&&!superAdmin&&!institutionRoles.includes(role))return res.status(403).json({error:'Only the Ministry super admin can assign Ministry-level roles.'})
      if(superAdmin&&!['Ministry administrator',...institutionRoles].includes(role))return res.status(400).json({error:'Choose a supported administrator role.'})
    }
    if(status!==undefined&&!['Active','Invited','Suspended'].includes(status))return res.status(400).json({error:'Unknown account status.'})
    if(permissions!==undefined&&(!Array.isArray(permissions)||permissions.some(permission=>!permissionSet.has(String(permission)))))return res.status(400).json({error:'One or more permissions are not supported.'})
    const institutionPermissions=['admissions:write','students:read','students:write','academics:write','loans:write','scholarships:write','support:write']
    const elevatedPermissions=['institutions:approve','institutions:manage','settings:manage','users:manage','students:tabs:manage']
    if(permissions!==undefined&&institutionAdmin&&permissions.some(permission=>!institutionPermissions.includes(String(permission))))return res.status(400).json({error:'Institution sub-admins can only receive institution data permissions.'})
    if(permissions!==undefined&&ministry&&!superAdmin&&permissions.some(permission=>elevatedPermissions.includes(String(permission))))return res.status(400).json({error:'Ministry administrators cannot assign elevated workspace permissions.'})
    if(permissions!==undefined&&!superAdmin&&!ministry&&!institutionAdmin)return res.status(403).json({error:'Your account cannot change user permissions.'})
    const cleanPermissions=permissions===undefined?null:[...new Set(permissions.map(String))]
    const result=await pool.query('UPDATE users SET full_name=COALESCE($1,full_name),email=COALESCE($2,email),role=COALESCE($3,role),status=COALESCE($4,status),permissions=COALESCE($5,permissions),updated_at=now() WHERE id=$6 RETURNING id,email,full_name,role,institution_id,status,permissions',[name??null,email??null,role??null,status??null,cleanPermissions===null?null:JSON.stringify(cleanPermissions),req.params.id])
    await audit(req.user.id,'user_access_update','users',req.params.id,{name:name??null,email:email??null,role:role??null,status:status??null,permissions:cleanPermissions});res.json({user:safeUser(result.rows[0])})
  }))
  return router
}
