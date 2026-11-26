import express from 'express'
import {asyncRoute} from './shared.js'

const workspaceResources=new Set(['kpis','policies','schedules','integrations'])

export default function workspaceRoutes({pool,authenticate,allowRoles,audit}){
  const router=express.Router()
  router.get('/:resource',authenticate,asyncRoute(async(req,res)=>{
    const key=req.params.resource
    if(!workspaceResources.has(key))return res.status(404).json({error:'Unknown workspace resource.'})
    if(key==='schedules'&&!['Super admin','Administrator'].includes(req.user.role))return res.status(403).json({error:'Scheduled report details are restricted to workspace administrators.'})
    if(key==='kpis'){const result=await pool.query('SELECT id,name,definition,target,unit,owner,active FROM kpi_definitions ORDER BY created_at');return res.json({data:result.rows})}
    if(key==='policies'){const result=await pool.query("SELECT id,name,objective,owner,status,to_char(updated_at,'YYYY-MM-DD') AS updated FROM policies ORDER BY updated_at DESC");return res.json({data:result.rows})}
    if(key==='schedules'){const result=await pool.query('SELECT id,name,frequency,format,recipient,enabled FROM scheduled_reports ORDER BY created_at DESC');return res.json({data:result.rows})}
    const result=await pool.query('SELECT payload FROM workspace_data WHERE resource_key=$1',[key]);res.json({data:result.rows[0]?.payload??null})
  }))

  router.put('/:resource',authenticate,asyncRoute(async(req,res)=>{
    const key=req.params.resource
    if(!workspaceResources.has(key))return res.status(404).json({error:'Unknown workspace resource.'})
    if(!['Super admin','Administrator'].includes(req.user.role))return res.status(403).json({error:'Your account cannot update this resource.'})
    const data=req.body?.data
    if(key!=='integrations'&&!Array.isArray(data))return res.status(400).json({error:'This workspace resource must be an array.'})
    if(key==='integrations'){
      const result=await pool.query('INSERT INTO workspace_data(resource_key,payload,updated_by,updated_at) VALUES($1,$2,$3,now()) ON CONFLICT(resource_key) DO UPDATE SET payload=EXCLUDED.payload,updated_by=EXCLUDED.updated_by,updated_at=now() RETURNING payload',[key,data??null,req.user.id]);await audit(req.user.id,'workspace_update',key);return res.json({data:result.rows[0].payload})
    }
    const client=await pool.connect()
    try{
      await client.query('BEGIN')
      if(key==='kpis'){await client.query('DELETE FROM kpi_definitions');for(const kpi of data)await client.query('INSERT INTO kpi_definitions(name,definition,target,unit,owner,active) VALUES($1,$2,$3,$4,$5,$6)',[String(kpi.name||'Untitled KPI'),String(kpi.definition||''),Number(kpi.target)||0,String(kpi.unit||'%'),String(kpi.owner||''),kpi.active!==false])}
      if(key==='policies'){await client.query('DELETE FROM policies');for(const policy of data)await client.query('INSERT INTO policies(name,objective,owner,status,updated_by) VALUES($1,$2,$3,$4,$5)',[String(policy.name||'Untitled policy'),String(policy.objective||''),String(policy.owner||''),['Draft','Under review','Approved'].includes(policy.status)?policy.status:'Draft',req.user.id])}
      if(key==='schedules'){await client.query('DELETE FROM scheduled_reports');for(const schedule of data){const frequency=['Weekly','Monthly','Quarterly'].includes(schedule.frequency)?schedule.frequency:'Monthly';if(schedule.format==='PDF')throw Object.assign(new Error('Scheduled exports currently support CSV. PDF reports can be exported from the Reports page.'),{statusCode:400});await client.query("INSERT INTO scheduled_reports(name,frequency,format,recipient,enabled,created_by,next_run_at) VALUES($1,$2,'CSV',$3,$4,$5,now()+CASE $2 WHEN 'Weekly' THEN interval '7 days' WHEN 'Quarterly' THEN interval '3 months' ELSE interval '1 month' END)",[String(schedule.name||'Report'),frequency,String(schedule.recipient||''),schedule.enabled!==false,req.user.id])}}
      await client.query('COMMIT');await audit(req.user.id,'workspace_update',key)
    }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
    res.json({data})
  }))
  return router
}
