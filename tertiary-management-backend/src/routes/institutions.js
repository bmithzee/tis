import express from 'express'
import {asyncRoute} from './shared.js'

export default function institutionRoutes({pool,authenticate,allowRoles,audit}){
  const router=express.Router()
  router.get('/',authenticate,asyncRoute(async(_req,res)=>{const result=await pool.query('SELECT id,name,type,state,status,created_at,updated_at FROM institutions ORDER BY name');res.json({institutions:result.rows})}))
  router.post('/',authenticate,allowRoles('Super admin','Administrator'),asyncRoute(async(req,res)=>{
    const {name,type,state}=req.body||{}
    if(!String(name||'').trim()||!String(type||'').trim()||!String(state||'').trim())return res.status(400).json({error:'Institution name, type, and state are required.'})
    const result=await pool.query('INSERT INTO institutions(name,type,state) VALUES($1,$2,$3) RETURNING id,name,type,state,status',[String(name).trim(),String(type).trim(),String(state).trim()]);await audit(req.user.id,'institution_created','institutions',result.rows[0].id);res.status(201).json({institution:result.rows[0]})
  }))
  router.patch('/:id',authenticate,allowRoles('Super admin','Administrator'),asyncRoute(async(req,res)=>{
    const {name,type,state,status}=req.body||{}
    if(status!==undefined&&!['Active','Review needed','Suspended'].includes(status))return res.status(400).json({error:'Unknown institution status.'})
    const result=await pool.query('UPDATE institutions SET name=COALESCE($1,name),type=COALESCE($2,type),state=COALESCE($3,state),status=COALESCE($4,status),updated_at=now() WHERE id=$5 RETURNING id,name,type,state,status',[name??null,type??null,state??null,status??null,req.params.id])
    if(!result.rowCount)return res.status(404).json({error:'Institution not found.'})
    await audit(req.user.id,'institution_updated','institutions',req.params.id);res.json({institution:result.rows[0]})
  }))
  router.delete('/:id',authenticate,allowRoles('Super admin','Administrator'),asyncRoute(async(req,res)=>{const result=await pool.query('DELETE FROM institutions WHERE id=$1 RETURNING id',[req.params.id]);if(!result.rowCount)return res.status(404).json({error:'Institution not found.'});await audit(req.user.id,'institution_removed','institutions',req.params.id);res.status(204).end()}))
  return router
}
