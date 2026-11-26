import express from 'express'
import {asyncRoute, safeUser, userSelect} from './shared.js'

const roles=['Super admin','Administrator','Institution analyst','Policymaker','Faculty','Public viewer']

export default function userRoutes({pool,authenticate,allowRoles,audit}){
  const router=express.Router()
  router.get('/',authenticate,allowRoles('Super admin','Administrator'),asyncRoute(async(_req,res)=>{const result=await pool.query(`${userSelect} ORDER BY u.created_at DESC`);res.json({users:result.rows.map(safeUser)})}))
  router.post('/',authenticate,allowRoles('Super admin'),asyncRoute(async(req,res)=>{
    const name=String(req.body?.name||'').trim(),email=String(req.body?.email||'').trim().toLowerCase(),role=String(req.body?.role||'Administrator'),institutionName=String(req.body?.institution||'').trim()
    if(name.length<2||!/^\S+@\S+\.\S+$/.test(email)||!['Administrator','Institution analyst','Policymaker','Faculty','Public viewer'].includes(role))return res.status(400).json({error:'Provide a valid name, work email, and role.'})
    let institutionId=null
    if(institutionName){const inst=await pool.query('SELECT id FROM institutions WHERE name=$1',[institutionName]);if(!inst.rowCount)return res.status(400).json({error:'Choose an institution already in the directory.'});institutionId=inst.rows[0].id}
    const result=await pool.query("INSERT INTO users(email,full_name,role,institution_id,status) VALUES($1,$2,$3,$4,'Invited') RETURNING id,email,full_name,role,institution_id,status",[email,name,role,institutionId])
    await audit(req.user.id,'invite_created','users',result.rows[0].id,{email,role});res.status(201).json({user:safeUser(result.rows[0])})
  }))
  router.patch('/:id',authenticate,allowRoles('Super admin','Administrator'),asyncRoute(async(req,res)=>{
    const canManage=req.user.role==='Super admin',target=await pool.query('SELECT id,role FROM users WHERE id=$1',[req.params.id])
    if(!target.rowCount)return res.status(404).json({error:'User not found.'})
    if(!canManage&&target.rows[0].role==='Super admin')return res.status(403).json({error:'Only a super admin can manage this account.'})
    const role=req.body?.role,status=req.body?.status
    if(target.rows[0].role==='Super admin'&&(role&&role!=='Super admin'||status==='Suspended')){const active=await pool.query("SELECT count(*)::int AS count FROM users WHERE role='Super admin' AND status='Active'");if(active.rows[0].count<=1)return res.status(409).json({error:'The last active super admin cannot be removed or suspended.'})}
    if(role!==undefined&&!canManage)return res.status(403).json({error:'Only a super admin can change roles.'})
    if(role!==undefined&&!roles.includes(role))return res.status(400).json({error:'Unknown role.'})
    if(status!==undefined&&!['Active','Invited','Suspended'].includes(status))return res.status(400).json({error:'Unknown account status.'})
    const result=await pool.query('UPDATE users SET role=COALESCE($1,role),status=COALESCE($2,status),updated_at=now() WHERE id=$3 RETURNING id,email,full_name,role,institution_id,status',[role??null,status??null,req.params.id])
    await audit(req.user.id,'user_access_update','users',req.params.id,{role:role??null,status:status??null});res.json({user:safeUser(result.rows[0])})
  }))
  return router
}
