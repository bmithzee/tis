import express from 'express'
import {asyncRoute} from './shared.js'

export default function reportRoutes({pool,authenticate,allowRoles}){
  const router=express.Router()
  router.get('/runs',authenticate,allowRoles('Super admin','Administrator','Policymaker'),asyncRoute(async(_req,res)=>{const result=await pool.query('SELECT id,report_name AS name,created_at AS "createdAt" FROM report_runs ORDER BY created_at DESC LIMIT 50');res.json({runs:result.rows})}))
  router.get('/runs/:id/download',authenticate,allowRoles('Super admin','Administrator','Policymaker'),asyncRoute(async(req,res)=>{
    const result=await pool.query('SELECT report_name,content,content_type,created_at FROM report_runs WHERE id=$1',[req.params.id])
    if(!result.rowCount)return res.status(404).json({error:'Report not found.'})
    const row=result.rows[0];res.setHeader('Content-Type',row.content_type);res.setHeader('Content-Disposition',`attachment; filename="${row.report_name.replace(/[^a-z0-9-_ ]/gi,'_')}-${new Date(row.created_at).toISOString().slice(0,10)}.csv"`);res.send(row.content)
  }))
  return router
}
