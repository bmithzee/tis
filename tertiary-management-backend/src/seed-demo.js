import 'dotenv/config'
import pg from 'pg'

if(process.env.NODE_ENV==='production')throw Error('Demo records cannot be seeded in production.')
const {Pool}=pg
const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.PGSSL==='true'?{rejectUnauthorized:true}:undefined})
const institutions=[
  {name:'University of Lagos',type:'Federal University',state:'Lagos'},
  {name:'Ahmadu Bello University',type:'Federal University',state:'Kaduna'},
  {name:'Federal Polytechnic, Ilaro',type:'Federal Polytechnic',state:'Ogun'},
  {name:'Yaba College of Technology',type:'Federal College of Technology',state:'Lagos'},
  {name:'University of Nigeria, Nsukka',type:'Federal University',state:'Enugu'},
]
const records=[
  {institution:'University of Lagos',year:2022,department:'Engineering',programme:'Computer Engineering',gender:'Female',enrolment:310,applications:720,admitted:410,graduationRate:68,gpa:3.2,loanDisbursed:18500000,scholarshipDisbursed:4200000},
  {institution:'University of Lagos',year:2023,department:'Engineering',programme:'Computer Engineering',gender:'Male',enrolment:390,applications:840,admitted:490,graduationRate:71,gpa:3.4,loanDisbursed:24100000,scholarshipDisbursed:5600000},
  {institution:'University of Lagos',year:2024,department:'Engineering',programme:'Computer Engineering',gender:'Female',enrolment:360,applications:910,admitted:535,graduationRate:74,gpa:3.5,loanDisbursed:29200000,scholarshipDisbursed:7400000},
  {institution:'Ahmadu Bello University',year:2022,department:'Medicine',programme:'Medicine and Surgery',gender:'Male',enrolment:520,applications:1150,admitted:610,graduationRate:66,gpa:3.1,loanDisbursed:31700000,scholarshipDisbursed:6900000},
  {institution:'Ahmadu Bello University',year:2023,department:'Medicine',programme:'Medicine and Surgery',gender:'Female',enrolment:470,applications:1090,admitted:590,graduationRate:70,gpa:3.3,loanDisbursed:34600000,scholarshipDisbursed:8300000},
  {institution:'Ahmadu Bello University',year:2024,department:'Science',programme:'Computer Science',gender:'Male',enrolment:610,applications:1380,admitted:805,graduationRate:73,gpa:3.6,loanDisbursed:42800000,scholarshipDisbursed:10100000},
  {institution:'Federal Polytechnic, Ilaro',year:2023,department:'Engineering',programme:'Electrical Engineering',gender:'Male',enrolment:490,applications:970,admitted:580,graduationRate:65,gpa:3.1,loanDisbursed:20900000,scholarshipDisbursed:3900000},
  {institution:'Federal Polytechnic, Ilaro',year:2022,department:'Engineering',programme:'Electrical Engineering',gender:'Female',enrolment:420,applications:850,admitted:525,graduationRate:62,gpa:3.0,loanDisbursed:17600000,scholarshipDisbursed:3100000},
  {institution:'Yaba College of Technology',year:2024,department:'Business',programme:'Accountancy',gender:'Female',enrolment:330,applications:690,admitted:430,graduationRate:69,gpa:3.4,loanDisbursed:14300000,scholarshipDisbursed:2800000},
  {institution:'University of Nigeria, Nsukka',year:2024,department:'Science',programme:'Biochemistry',gender:'Male',enrolment:570,applications:1210,admitted:730,graduationRate:72,gpa:3.5,loanDisbursed:35400000,scholarshipDisbursed:7700000},
]
const kpis=[
  ['Admission rate','Admitted applicants divided by total applications',70,'%','Planning & Statistics'],
  ['Graduation rate','Graduates divided by the eligible graduating cohort',75,'%','Academic Affairs'],
  ['Student loan coverage','Eligible students with a recorded loan disbursement',60,'%','Student Finance'],
  ['Scholarship coverage','Students with recorded scholarship support divided by eligible students',25,'%','Scholarships & Student Finance'],
]
const policies=[
  ['Equitable access to tertiary education','Track admissions by state, institution type, programme, and gender.','Policy & Planning','Under review'],
  ['Student financing and loan access','Monitor loan disbursement and coverage across eligible institutions.','Student Finance','Draft'],
]
const client=await pool.connect()
try{
  await client.query('BEGIN')
  const ids=new Map()
  for(const institution of institutions){const result=await client.query(`INSERT INTO institutions(name,type,state,status) VALUES($1,$2,$3,'Active') ON CONFLICT(name) DO UPDATE SET type=EXCLUDED.type,state=EXCLUDED.state,updated_at=now() RETURNING id`,[institution.name,institution.type,institution.state]);ids.set(institution.name,result.rows[0].id)}
  for(const row of records){await client.query(`INSERT INTO admission_records(institution_id,academic_year,department,programme,demographic,enrolment,applications,admitted,graduation_rate,gpa,loan_disbursed,scholarship_disbursed,data_status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'Demo - not verified') ON CONFLICT(institution_id,academic_year,department,programme,demographic) DO NOTHING`,[ids.get(row.institution),row.year,row.department,row.programme,row.gender,row.enrolment,row.applications,row.admitted,row.graduationRate,row.gpa,row.loanDisbursed,row.scholarshipDisbursed])}
  const adminResult=await client.query("SELECT id FROM users WHERE lower(email)=lower($1) AND role='Super admin' ORDER BY created_at LIMIT 1",[process.env.BOOTSTRAP_ADMIN_EMAIL||'admin@tms.gov.ng'])
  const adminId=adminResult.rows[0]?.id||null
  const demoUsers=[
    ['demo.analyst@tms.gov.ng','Amina Okafor','Institution analyst',ids.get('University of Lagos')],
    ['demo.policy@tms.gov.ng','Chidi Nwosu','Policymaker',null],
  ]
  for(const [email,name,role,institutionId] of demoUsers){await client.query("INSERT INTO users(email,full_name,role,institution_id,status) VALUES($1,$2,$3,$4,'Invited') ON CONFLICT(email) DO NOTHING",[email,name,role,institutionId])}
  const kpiCount=await client.query('SELECT count(*)::int AS count FROM kpi_definitions')
  if(!kpiCount.rows[0].count)for(const kpi of kpis)await client.query('INSERT INTO kpi_definitions(name,definition,target,unit,owner) VALUES($1,$2,$3,$4,$5)',kpi)
  const policyCount=await client.query('SELECT count(*)::int AS count FROM policies')
  if(!policyCount.rows[0].count)for(const policy of policies)await client.query('INSERT INTO policies(name,objective,owner,status) VALUES($1,$2,$3,$4)',policy)
  const schedule=await client.query(`INSERT INTO scheduled_reports(name,frequency,format,recipient,enabled,created_by,next_run_at)
    SELECT 'National admissions summary (demo)','Monthly','CSV','reports@tms.gov.ng',true,$1,now()+interval '30 days'
    WHERE NOT EXISTS(SELECT 1 FROM scheduled_reports WHERE name='National admissions summary (demo)')
    RETURNING id`,[adminId])
  const scheduleId=schedule.rows[0]?.id||(await client.query("SELECT id FROM scheduled_reports WHERE name='National admissions summary (demo)' ORDER BY created_at LIMIT 1")).rows[0]?.id||null
  const csv=Buffer.from('institution,academic_year,enrolment,admitted,data_status\nUniversity of Lagos,2024,360,535,Demo - not verified\nAhmadu Bello University,2024,610,805,Demo - not verified\n','utf8')
  await client.query(`INSERT INTO report_runs(schedule_id,report_name,content) SELECT $1,'National admissions snapshot (demo)',$2
    WHERE NOT EXISTS(SELECT 1 FROM report_runs WHERE report_name='National admissions snapshot (demo)')`,[scheduleId,csv])
  await client.query(`INSERT INTO app_settings(id,settings) VALUES(true,'{"name":"Tertiary Management System","shortName":"TMS","organisation":"Federal Ministry of Education","supportEmail":"tms-support@example.gov.ng","sessionTimeout":"30 minutes","maintenance":false}'::jsonb) ON CONFLICT(id) DO NOTHING`)
  await client.query(`INSERT INTO workspace_data(resource_key,payload,updated_by) VALUES('integrations',$1::jsonb,$2) ON CONFLICT(resource_key) DO NOTHING`,[JSON.stringify({source:'NELFUND',status:'Not connected',endpoint:'',demo:true}),adminId])
  await client.query(`INSERT INTO audit_logs(actor_id,action,resource,details)
    SELECT $1,'demo_seed_completed','system','{"source":"seed-demo"}'::jsonb
    WHERE NOT EXISTS(SELECT 1 FROM audit_logs WHERE action='demo_seed_completed' AND resource='system' AND details @> '{"source":"seed-demo"}'::jsonb)`,[adminId])
  await client.query('COMMIT')
  console.log(`Development sample data is ready (${institutions.length} institutions, ${records.length} admissions records, and linked examples across the remaining tables).`)
}catch(error){await client.query('ROLLBACK');console.error('Demo data setup failed:',error.message);process.exitCode=1}
finally{client.release();await pool.end()}
