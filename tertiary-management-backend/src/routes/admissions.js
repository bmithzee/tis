import express from 'express'
import {asyncRoute,hasPermission,ministryRoles} from './shared.js'

export default function admissionRoutes({pool,authenticate,allowRoles,audit}){
  const router=express.Router()
  router.get('/',authenticate,asyncRoute(async(req,res)=>{
    if(req.user.role==='Public viewer')return res.json({records:[]})
    const scoped=!ministryRoles.includes(req.user.role)&&req.user.role!=='Policymaker'
    const result=await pool.query(`SELECT r.id,i.name AS institution,i.type AS "institutionType",i.state,r.academic_year AS year,r.department,r.programme,r.demographic AS gender,r.enrolment,r.applications,r.admitted,r.graduation_rate AS "graduationRate",r.gpa,r.loan_disbursed AS "loanDisbursed",r.scholarship_disbursed AS "scholarshipDisbursed",r.data_status AS "dataStatus" FROM admission_records r JOIN institutions i ON i.id=r.institution_id ${scoped?'WHERE i.id=$1':''} ORDER BY i.name,r.academic_year DESC`,scoped?[req.user.institution_id]:[])
    res.json({records:result.rows})
  }))
  router.patch('/:id/verify',authenticate,asyncRoute(async(req,res)=>{
    if(req.user.role!=='Institution administrator')return res.status(403).json({error:'Only your institution administrator can verify institution records.'})
    if(!req.user.institution_id)return res.status(403).json({error:'Institution scope is required to verify records.'})
    const client=await pool.connect()
    try{
      await client.query('BEGIN')
      const current=await client.query('SELECT id,institution_id,data_status,academic_year,department,programme FROM admission_records WHERE id=$1 FOR UPDATE',[req.params.id])
      if(!current.rowCount){await client.query('ROLLBACK');return res.status(404).json({error:'Institution record not found.'})}
      const record=current.rows[0]
      if(record.institution_id!==req.user.institution_id){await client.query('ROLLBACK');return res.status(403).json({error:'You can only verify records for your own institution.'})}
      if(record.data_status==='Verified'){await client.query('ROLLBACK');return res.status(409).json({error:'This institution record is already verified.'})}
      const updated=await client.query('UPDATE admission_records SET data_status=$1,updated_at=now() WHERE id=$2 RETURNING id,data_status AS "dataStatus"',['Verified',req.params.id])
      await client.query('INSERT INTO audit_logs(actor_id,action,resource,resource_id,details) VALUES($1,$2,$3,$4,$5)',[req.user.id,'admission_record_verified','admission_records',req.params.id,{actorEmail:req.user.email,actorRole:req.user.role,institutionId:record.institution_id,previousStatus:record.data_status,year:record.academic_year,department:record.department,programme:record.programme}])
      await client.query('COMMIT')
      res.json({record:updated.rows[0]})
    }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
  }))
  router.put('/',authenticate,asyncRoute(async(req,res)=>{
    if(!hasPermission(req.user,'admissions:write'))return res.status(403).json({error:'Your account cannot upload institution and programme records.'})
    const records=req.body?.records
    if(!Array.isArray(records)||records.length>10000)return res.status(400).json({error:'Provide up to 10,000 admission records.'})
    const client=await pool.connect()
    try{
      await client.query('BEGIN');let saved=0
      for(const row of records){
        const name=String(row.institution||'').trim();if(!name)continue
        let inst
        if(ministryRoles.includes(req.user.role)||['Policymaker','Public viewer'].includes(req.user.role)){
          const type=String(row.institutionType||'Unspecified'),state=String(row.state||'Unspecified')
          inst=await client.query(`INSERT INTO institutions(name,type,state,status) VALUES($1,$2,$3,'Active') ON CONFLICT(name) DO UPDATE SET type=EXCLUDED.type,state=EXCLUDED.state,updated_at=now() RETURNING id`,[name,type,state])
        }else{
          inst=await client.query('SELECT id FROM institutions WHERE id=$1 AND name=$2',[req.user.institution_id,name])
          if(!inst.rowCount)throw Object.assign(new Error('You can only update records for your assigned institution.'),{statusCode:403})
        }
        await client.query(`INSERT INTO admission_records(institution_id,academic_year,department,programme,demographic,enrolment,applications,admitted,graduation_rate,gpa,loan_disbursed,scholarship_disbursed,data_status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'Not verified') ON CONFLICT(institution_id,academic_year,department,programme,demographic) DO UPDATE SET enrolment=EXCLUDED.enrolment,applications=EXCLUDED.applications,admitted=EXCLUDED.admitted,graduation_rate=EXCLUDED.graduation_rate,gpa=EXCLUDED.gpa,loan_disbursed=EXCLUDED.loan_disbursed,scholarship_disbursed=EXCLUDED.scholarship_disbursed,data_status=CASE WHEN ROW(admission_records.enrolment,admission_records.applications,admission_records.admitted,admission_records.graduation_rate,admission_records.gpa,admission_records.loan_disbursed,admission_records.scholarship_disbursed) IS DISTINCT FROM ROW(EXCLUDED.enrolment,EXCLUDED.applications,EXCLUDED.admitted,EXCLUDED.graduation_rate,EXCLUDED.gpa,EXCLUDED.loan_disbursed,EXCLUDED.scholarship_disbursed) THEN 'Not verified' ELSE admission_records.data_status END,updated_at=now()`,[inst.rows[0].id,Number(row.year)||new Date().getFullYear(),row.department||'Unspecified',row.programme||'Unspecified',row.gender||'Not stated',Number(row.enrolment)||0,Number(row.applications)||0,Number(row.admitted)||0,Number(row.graduationRate)||0,Number(row.gpa)||0,Number(row.loanDisbursed)||0,Number(row.scholarshipDisbursed)||0])
        saved++
      }
      await client.query('COMMIT');await audit(req.user.id,'admissions_import','admission_records',null,{count:saved});res.json({saved})
    }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
  }))
  return router
}
