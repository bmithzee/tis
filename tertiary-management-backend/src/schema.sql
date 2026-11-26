CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS institutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  type text NOT NULL,
  state text NOT NULL,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Review needed','Suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('Super admin','Administrator','Institution analyst','Policymaker','Faculty','Public viewer')),
  institution_id uuid REFERENCES institutions(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Invited' CHECK (status IN ('Active','Invited','Suspended')),
  auth_subject text UNIQUE,
  password_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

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
  data_status text NOT NULL DEFAULT 'Imported - review required',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(institution_id, academic_year, department, programme, demographic)
);
CREATE INDEX IF NOT EXISTS admission_records_year_idx ON admission_records(academic_year);
CREATE INDEX IF NOT EXISTS admission_records_institution_idx ON admission_records(institution_id);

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
