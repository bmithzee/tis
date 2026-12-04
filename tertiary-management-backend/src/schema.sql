CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS institutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  type text NOT NULL,
  state text NOT NULL,
  address text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE institutions ADD COLUMN IF NOT EXISTS address text NOT NULL DEFAULT '';
ALTER TABLE institutions ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';
ALTER TABLE institutions DROP CONSTRAINT IF EXISTS institutions_status_check;
ALTER TABLE institutions ADD CONSTRAINT institutions_status_check CHECK (status IN ('Pending approval','Active','Review needed','Suspended','Rejected'));

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  role text NOT NULL,
  institution_id uuid REFERENCES institutions(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Invited',
  permissions jsonb NOT NULL DEFAULT '[]'::jsonb,
  auth_subject text UNIQUE,
  password_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('Super admin','Ministry administrator','Administrator','Institution administrator','Institution staff','Institution analyst','Policymaker','Faculty','Public viewer'));
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_status_check;
ALTER TABLE users ADD CONSTRAINT users_status_check CHECK (status IN ('Active','Invited','Pending approval','Suspended'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS permissions jsonb NOT NULL DEFAULT '[]'::jsonb;
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_uidx ON users(lower(email));
UPDATE users SET role='Institution administrator',permissions='["admissions:write","students:read","students:write","academics:write","loans:write","scholarships:write","support:write","users:manage"]'::jsonb WHERE role='Institution analyst' AND institution_id IS NOT NULL;
UPDATE users SET role='Ministry administrator',permissions='["institutions:read","institutions:approve","institutions:manage","users:manage","settings:manage","admissions:write","students:read","students:write","academics:write","loans:write","scholarships:write","support:write"]'::jsonb WHERE role='Administrator' AND institution_id IS NULL;
UPDATE users SET role='Institution administrator',permissions='["admissions:write","students:read","students:write","academics:write","loans:write","scholarships:write","support:write","users:manage"]'::jsonb WHERE role='Administrator' AND institution_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  student_number text NOT NULL,
  full_name text NOT NULL,
  date_of_birth date,
  gender text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  state_of_origin text NOT NULL DEFAULT '',
  admission_year integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(institution_id,student_number)
);
CREATE INDEX IF NOT EXISTS students_institution_name_idx ON students(institution_id,full_name);
CREATE INDEX IF NOT EXISTS students_institution_name_cursor_idx ON students(institution_id,full_name,id);
CREATE INDEX IF NOT EXISTS students_name_cursor_idx ON students(full_name,id);
CREATE INDEX IF NOT EXISTS students_admission_year_idx ON students(institution_id,admission_year);

CREATE TABLE IF NOT EXISTS student_academic_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year integer NOT NULL,
  academic_level text NOT NULL DEFAULT '',
  faculty text NOT NULL DEFAULT '',
  department text NOT NULL DEFAULT '',
  programme text NOT NULL DEFAULT '',
  gpa numeric(5,2) NOT NULL DEFAULT 0 CHECK(gpa>=0),
  academic_status text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(student_id,academic_year,programme)
);
CREATE INDEX IF NOT EXISTS student_academics_scope_idx ON student_academic_records(institution_id,academic_year);
CREATE INDEX IF NOT EXISTS student_academics_cursor_idx ON student_academic_records(student_id,academic_year DESC,id);

CREATE TABLE IF NOT EXISTS student_loan_disbursements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year integer NOT NULL,
  provider text NOT NULL DEFAULT '',
  amount numeric(18,2) NOT NULL DEFAULT 0 CHECK(amount>=0),
  currency text NOT NULL DEFAULT 'NGN',
  disbursement_date date,
  reference text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Disbursed',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(student_id,academic_year,provider,reference)
);
CREATE INDEX IF NOT EXISTS student_loans_scope_idx ON student_loan_disbursements(institution_id,academic_year);
CREATE INDEX IF NOT EXISTS student_loans_cursor_idx ON student_loan_disbursements(student_id,academic_year DESC,id);

CREATE TABLE IF NOT EXISTS student_scholarships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year integer NOT NULL,
  scheme text NOT NULL,
  amount numeric(18,2) NOT NULL DEFAULT 0 CHECK(amount>=0),
  currency text NOT NULL DEFAULT 'NGN',
  award_date date,
  status text NOT NULL DEFAULT 'Awarded',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(student_id,academic_year,scheme)
);
CREATE INDEX IF NOT EXISTS student_scholarships_scope_idx ON student_scholarships(institution_id,academic_year);
CREATE INDEX IF NOT EXISTS student_scholarships_cursor_idx ON student_scholarships(student_id,academic_year DESC,id);

CREATE TABLE IF NOT EXISTS student_support_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year integer NOT NULL,
  support_type text NOT NULL,
  provider text NOT NULL DEFAULT '',
  amount numeric(18,2) NOT NULL DEFAULT 0 CHECK(amount>=0),
  status text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(student_id,academic_year,support_type,provider)
);
CREATE INDEX IF NOT EXISTS student_support_scope_idx ON student_support_records(institution_id,academic_year);
CREATE INDEX IF NOT EXISTS student_support_cursor_idx ON student_support_records(student_id,academic_year DESC,id);

-- Student attributes stay optional except for identifiers, names and institution links.
ALTER TABLE students ALTER COLUMN gender DROP NOT NULL;
ALTER TABLE students ALTER COLUMN email DROP NOT NULL;
ALTER TABLE students ALTER COLUMN phone DROP NOT NULL;
ALTER TABLE students ALTER COLUMN state_of_origin DROP NOT NULL;
ALTER TABLE students ALTER COLUMN admission_year DROP NOT NULL;
ALTER TABLE student_academic_records ALTER COLUMN academic_year DROP NOT NULL;
ALTER TABLE student_academic_records ALTER COLUMN academic_level DROP NOT NULL;
ALTER TABLE student_academic_records ALTER COLUMN faculty DROP NOT NULL;
ALTER TABLE student_academic_records ALTER COLUMN department DROP NOT NULL;
ALTER TABLE student_academic_records ALTER COLUMN programme DROP NOT NULL;
ALTER TABLE student_academic_records ALTER COLUMN gpa DROP NOT NULL;
ALTER TABLE student_academic_records ALTER COLUMN academic_status DROP NOT NULL;
ALTER TABLE student_loan_disbursements ALTER COLUMN academic_year DROP NOT NULL;
ALTER TABLE student_loan_disbursements ALTER COLUMN provider DROP NOT NULL;
ALTER TABLE student_loan_disbursements ALTER COLUMN amount DROP NOT NULL;
ALTER TABLE student_loan_disbursements ALTER COLUMN currency DROP NOT NULL;
ALTER TABLE student_loan_disbursements ALTER COLUMN reference DROP NOT NULL;
ALTER TABLE student_loan_disbursements ALTER COLUMN status DROP NOT NULL;
ALTER TABLE student_scholarships ALTER COLUMN academic_year DROP NOT NULL;
ALTER TABLE student_scholarships ALTER COLUMN scheme DROP NOT NULL;
ALTER TABLE student_scholarships ALTER COLUMN amount DROP NOT NULL;
ALTER TABLE student_scholarships ALTER COLUMN currency DROP NOT NULL;
ALTER TABLE student_scholarships ALTER COLUMN status DROP NOT NULL;
ALTER TABLE student_support_records ALTER COLUMN academic_year DROP NOT NULL;
ALTER TABLE student_support_records ALTER COLUMN support_type DROP NOT NULL;
ALTER TABLE student_support_records ALTER COLUMN provider DROP NOT NULL;
ALTER TABLE student_support_records ALTER COLUMN amount DROP NOT NULL;
ALTER TABLE student_support_records ALTER COLUMN status DROP NOT NULL;
ALTER TABLE student_support_records ALTER COLUMN notes DROP NOT NULL;

CREATE TABLE IF NOT EXISTS student_custom_columns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dataset text NOT NULL CHECK(dataset IN ('profiles','academics','loans','scholarships','support')),
  column_name text NOT NULL CHECK(column_name ~ '^[a-z][a-z0-9_]{0,47}$'),
  label text NOT NULL,
  created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(dataset,column_name)
);
CREATE INDEX IF NOT EXISTS student_custom_columns_dataset_idx ON student_custom_columns(dataset,created_at);

CREATE TABLE IF NOT EXISTS student_view_tabs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope text NOT NULL CHECK(scope IN ('ministry','institution')),
  institution_id uuid REFERENCES institutions(id) ON DELETE CASCADE,
  creator_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  dataset text NOT NULL CHECK(dataset IN ('profiles','academics','loans','scholarships','support')),
  columns jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK((scope='ministry' AND institution_id IS NULL) OR (scope='institution' AND institution_id IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS student_view_tabs_scope_idx ON student_view_tabs(scope,institution_id,created_at);

CREATE TABLE IF NOT EXISTS admission_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  academic_year integer NOT NULL,
  department text NOT NULL DEFAULT 'Unspecified',
  programme text NOT NULL DEFAULT 'Unspecified',
  demographic text NOT NULL DEFAULT 'Not stated',
  enrolment integer NOT NULL DEFAULT 0 CHECK (enrolment >= 0),
  applications integer NOT NULL DEFAULT 0 CHECK (applications >= 0),
  admitted integer NOT NULL DEFAULT 0 CHECK (admitted >= 0),
  graduation_rate numeric(6,2) NOT NULL DEFAULT 0,
  gpa numeric(5,2) NOT NULL DEFAULT 0,
  loan_disbursed numeric(18,2) NOT NULL DEFAULT 0,
  scholarship_disbursed numeric(18,2) NOT NULL DEFAULT 0,
  data_status text NOT NULL DEFAULT 'Not verified',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(institution_id, academic_year, department, programme, demographic)
);
CREATE INDEX IF NOT EXISTS admission_records_year_idx ON admission_records(academic_year);
CREATE INDEX IF NOT EXISTS admission_records_institution_idx ON admission_records(institution_id);
ALTER TABLE admission_records ALTER COLUMN data_status SET DEFAULT 'Not verified';
UPDATE admission_records SET data_status='Not verified' WHERE data_status NOT IN ('Not verified','Verified');

CREATE TABLE IF NOT EXISTS kpi_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, definition text NOT NULL DEFAULT '',
  target numeric NOT NULL DEFAULT 0, unit text NOT NULL DEFAULT '%', owner text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, objective text NOT NULL DEFAULT '', owner text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Draft' CHECK(status IN ('Draft','Under review','Approved')),
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS scheduled_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, frequency text NOT NULL, format text NOT NULL,
  recipient text NOT NULL DEFAULT '', enabled boolean NOT NULL DEFAULT true, created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(), next_run_at timestamptz, last_run_at timestamptz
);
ALTER TABLE scheduled_reports ADD COLUMN IF NOT EXISTS next_run_at timestamptz;
ALTER TABLE scheduled_reports ADD COLUMN IF NOT EXISTS last_run_at timestamptz;
CREATE TABLE IF NOT EXISTS report_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), schedule_id uuid REFERENCES scheduled_reports(id) ON DELETE SET NULL,
  report_name text NOT NULL, content_type text NOT NULL DEFAULT 'text/csv; charset=utf-8', content bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS app_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id), settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL, updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO app_settings(id,settings) VALUES(true,'{"name":"Tertiary Management System","shortName":"TMS","organisation":"Federal Ministry of Education","supportEmail":"tms-support@example.gov.ng","sessionTimeout":"30 minutes","maintenance":false}'::jsonb) ON CONFLICT(id) DO NOTHING;

CREATE TABLE IF NOT EXISTS workspace_data (
  resource_key text PRIMARY KEY,
  payload jsonb NOT NULL,
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id bigserial PRIMARY KEY, actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL, resource text NOT NULL, resource_id text, details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON audit_logs(created_at DESC);
