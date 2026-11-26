import express from 'express'
import {asyncRoute} from './shared.js'

export default function settingsRoutes({pool,authenticate,allowRoles,audit}){
  const router=express.Router()
  router.get('/',authenticate,asyncRoute(async(_req,res)=>{const result=await pool.query('SELECT settings FROM app_settings WHERE id=true');res.json({settings:result.rows[0]?.settings||{}})}))
  router.put('/',authenticate,allowRoles('Super admin','Administrator'),asyncRoute(async(req,res)=>{
    if(!req.body||typeof req.body!=='object'||Array.isArray(req.body))return res.status(400).json({error:'Settings must be an object.'})
    const result=await pool.query('UPDATE app_settings SET settings=$1,updated_by=$2,updated_at=now() WHERE id=true RETURNING settings',[req.body,req.user.id]);await audit(req.user.id,'settings_update','app_settings');res.json({settings:result.rows[0].settings})
  }))
  return router
}
