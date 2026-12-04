# TOR implementation status

This note maps the Tertiary Management System concept note to the current portal prototype. The TOR describes a multi-institution production platform; this repository is a browser-only React application without a backend, authentication provider, institutional data feeds, or deployment configuration. Sample records are illustrative and must not be used as Ministry statistics.

## Requirement map

| TOR requirement                                                          | Current project status | Production work still required |
|--------------------------------------------------------------------------| --- | --- |
| National dashboard and interactive visualisations                        | Implemented as a local prototype with admission trends, institution mix, combined loan and scholarship funding, KPI cards, and course GPA charts. | Replace illustrative data with validated, governed source data and approved metric definitions. |
| Filters by year, department, programme, and demographic                  | Implemented in the overview; state and institution type filters are also available. | Connect filters to the authoritative data API and confirm approved dimensions and terminology. |
| Course-level drill-down                                                  | Implemented from the dashboard course chart and institution/programme rows. | Apply institution-level permissions and use validated academic records. |
| Tertiary institution directory and data management                       | Implemented as a searchable record view with CSV import, review status, and CSV template/export. | Add server-side schema validation, deduplication, approval, versioning, Excel workbook import, and institution API connections. |
| KPI metric setup                                                         | Implemented as a local screen for names, definitions, targets, units, owners, and active state. | Persist centrally, version definitions, calculate metrics from approved data, and require authorized changes. |
| Policy management and workflow                                           | Implemented as local policy drafts with Draft, Under review, and Approved stages. | Add authenticated reviewers, workflow rules, comments, audit trail, notifications, and server-side approval checks. |
| User Administration and role-based access                                | Implemented as a local role-management screen for prototype review only. | Enforce permissions on the server and routes/data APIs; implement invitations, account lifecycle, organization scoping, and audit records. |
| Secure login through OAuth or institutional SSO                          | Not available. The demo sign-in no longer redirects to the dashboard or accepts credentials as authentication. | Select an identity provider, implement OAuth/OIDC or institutional SSO, secure sessions, password recovery, and access policies. |
| CSV, Excel, and API data integration                                     | CSV import/export is implemented for the prototype. Connection details can be recorded locally without contacting the URL. | Add validated Excel parsing, protected server-side API connectors, authentication/secrets management, retry/reconciliation, and import logs. |
| NELFUND and other external sources                                       | Connection configuration screen identifies NELFUND and other source types; no source is connected. | Obtain approved interface specifications, credentials, data-sharing approval, and service ownership. |
| Automated real-time or scheduled refresh                                 | A local refresh action and last-refresh timestamp are shown; they do not fetch external data. | Implement a background sync service, schedules, monitoring, failure handling, and data freshness indicators from actual sync events. |
| PDF, Excel, and image exports                                            | Print-to-PDF, Excel-compatible CSV, and dashboard chart PNG export actions are implemented in the browser UI. | Add server-generated, accessible reports and true XLSX output if required; confirm export permissions and branding. |
| Scheduled reports                                                        | Frequency, format, and recipient setup is saved in this browser as a prototype. | Add server-side scheduling, report generation, secure recipient management, delivery, retries, and audit logs. |
| Admissions, academic outcomes, student loans, scholarships, and finances | Admissions, graduation, GPA, enrolment, and loan views have illustrative data. Scholarship disbursements and combined student funding allocation are included as illustrative data. | Define data owners, schemas, quality rules, official source systems, KPI formulas, and access classifications for each domain. |
| Security, encryption, secure APIs, data protection                       | The UI flags these as backend requirements; no server-side controls exist in this repository. | Design and implement TLS, encryption at rest, secrets storage, least-privilege authorization, audit logging, retention, and security review. |
| Testing, deployment, training, maintenance                               | Not defined by this frontend repository. | Deliver an approved test plan, UAT, deployment model (cloud/on-premises), training materials, support model, and maintenance plan. |

## Prototype data format

The CSV import accepts columns named `institution` and `year` at minimum. Supported columns are `institution_type`, `state`, `department` (or `faculty`), `programme` (or `program`), `gender` (or `demographic`), `enrolment` (or `enrollment`), `applications`, `admitted`, `graduation_rate`, `gpa`, `loan_disbursed` (or `loan_disbursement`), `scholarship_disbursed` (or `scholarships`), and `data_status`. Imported rows are labelled for review and should be validated before interpretation.

## Decisions needed before production

- Confirm the authoritative source and owner for each dataset and KPI.
- Confirm stakeholder roles, data classifications, institution boundaries, and public-data rules.
- Select OAuth/OIDC or institutional SSO and the hosting and database model.
- Obtain API and file specifications for institutions and NELFUND, plus credentials and data-sharing approval.
- Define refresh frequency, report recipients, retention rules, and operational support ownership.
- Approve acceptance criteria and sample UAT data before rollout.
