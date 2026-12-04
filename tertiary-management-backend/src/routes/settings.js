import express from 'express'
import {asyncRoute,hasPermission} from './shared.js'

export default function settingsRoutes({pool,authenticate,allowRoles,audit}){
  const router=express.Router()
  router.get('/',authenticate,asyncRoute(async(_req,res)=>{const result=await pool.query('SELECT settings FROM app_settings WHERE id=true');res.json({settings:result.rows[0]?.settings||{}})}))
  router.put('/',authenticate,asyncRoute(async(req,res)=>{
    if(!hasPermission(req.user,'settings:manage'))return res.status(403).json({error:'Your account cannot change system settings.'})
    if(!req.body||typeof req.body!=='object'||Array.isArray(req.body))return res.status(400).json({error:'Settings must be an object.'})
    if(Object.prototype.hasOwnProperty.call(req.body,'maintenance')&&req.user.role!=='Super admin'){
      const current=await pool.query("SELECT settings->>'maintenance' AS maintenance FROM app_settings WHERE id=true")
      if(String(req.body.maintenance)!==String(current.rows[0]?.maintenance||'false'))return res.status(403).json({error:'Only the Ministry super admin can change maintenance mode.'})
    }
    const result=await pool.query('UPDATE app_settings SET settings=$1,updated_by=$2,updated_at=now() WHERE id=true RETURNING settings',[req.body,req.user.id]);await audit(req.user.id,'settings_update','app_settings');res.json({settings:result.rows[0].settings})
  }))
  return router
}
