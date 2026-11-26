import express from 'express'
import {asyncRoute} from './shared.js'

export default function admissionRoutes({pool,authenticate,allowRoles,audit}){
  const router=express.Router()
  router.get('/',authenticate,asyncRoute(async(req,res)=>{
    if(req.user.role==='Public viewer')return res.json({records:[]})
    const scoped=!['Super admin','Administrator','Policymaker'].includes(req.user.role)
    const result=await pool.query(`SELECT r.id,i.name AS institution,i.type AS "institutionType",i.state,r.academic_year AS year,r.department,r.programme,r.demographic AS gender,r.enrolment,r.applications,r.admitted,r.graduation_rate AS "graduationRate",r.gpa,r.loan_disbursed AS "loanDisbursed",r.scholarship_disbursed AS "scholarshipDisbursed",r.data_status AS "dataStatus" FROM admission_records r JOIN institutions i ON i.id=r.institution_id ${scoped?'WHERE i.id=$1':''} ORDER BY i.name,r.academic_year DESC`,scoped?[req.user.institution_id]:[])
    res.json({records:result.rows})
  }))
  router.put('/',authenticate,allowRoles('Super admin','Administrator','Institution analyst'),asyncRoute(async(req,res)=>{
    const records=req.body?.records
    if(!Array.isArray(records)||records.length>10000)return res.status(400).json({error:'Provide up to 10,000 admission records.'})
    const client=await pool.connect()
    try{
      await client.query('BEGIN');let saved=0
      for(const row of records){
        const name=String(row.institution||'').trim();if(!name)continue
        let inst
        if(['Super admin','Administrator','Policymaker','Public viewer'].includes(req.user.role)){
          const type=String(row.institutionType||'Unspecified'),state=String(row.state||'Unspecified')
          inst=await client.query(`INSERT INTO institutions(name,type,state,status) VALUES($1,$2,$3,'Active') ON CONFLICT(name) DO UPDATE SET type=EXCLUDED.type,state=EXCLUDED.state,updated_at=now() RETURNING id`,[name,type,state])
        }else{
          inst=await client.query('SELECT id FROM institutions WHERE id=$1 AND name=$2',[req.user.institution_id,name])
          if(!inst.rowCount)throw Object.assign(new Error('You can only update records for your assigned institution.'),{statusCode:403})
        }
        await client.query(`INSERT INTO admission_records(institution_id,academic_year,department,programme,demographic,enrolment,applications,admitted,graduation_rate,gpa,loan_disbursed,scholarship_disbursed,data_status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT(institution_id,academic_year,department,programme,demographic) DO UPDATE SET enrolment=EXCLUDED.enrolment,applications=EXCLUDED.applications,admitted=EXCLUDED.admitted,graduation_rate=EXCLUDED.graduation_rate,gpa=EXCLUDED.gpa,loan_disbursed=EXCLUDED.loan_disbursed,scholarship_disbursed=EXCLUDED.scholarship_disbursed,data_status=EXCLUDED.data_status,updated_at=now()`,[inst.rows[0].id,Number(row.year)||new Date().getFullYear(),row.department||'Unspecified',row.programme||'Unspecified',row.gender||'Not stated',Number(row.enrolment)||0,Number(row.applications)||0,Number(row.admitted)||0,Number(row.graduationRate)||0,Number(row.gpa)||0,Number(row.loanDisbursed)||0,Number(row.scholarshipDisbursed)||0,row.dataStatus||'Imported - review required'])
        saved++
      }
      await client.query('COMMIT');await audit(req.user.id,'admissions_import','admission_records',null,{count:saved});res.json({saved})
    }catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
  }))
  return router
}
