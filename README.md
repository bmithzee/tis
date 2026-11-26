# Tertiary Management Systems Portal (TMS)

A polished React + TypeScript + Vite starter based on the Tertiary Management Systems Portal concept note.

## Included screens
- Public landing page
- Sign-in page that clearly reports authentication is not configured; it does not authenticate or redirect users
- Dashboard prototype with admission, enrolment, graduation, GPA, student-loan and scholarship funding views, filters, and course-level drill-down
- Institution directory with CSV import, review labels, CSV template and filtered CSV export
- Local prototype workspaces for KPI definitions, policy workflow, report scheduling, user roles and integration setup
- PDF print, filtered CSV export, and chart PNG export actions

## Run locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite.

## Production build
```bash
npm run build
npm run preview
```

## Important implementation notes
- Dashboard figures and institution records are illustrative sample data, not official Ministry statistics.
- Prototype workspace edits are saved in the current browser only. They are not shared across users or devices.
- CSV import supports prototype review; Excel workbook import, institutional APIs, NELFUND, authoritative KPI calculations, server-enforced role permissions, OAuth/SSO, scheduled report generation/delivery, and automated data refresh require backend services.
- The user-role screen is not an access-control boundary. Do not load sensitive data into this frontend until authenticated APIs enforce authorization.
- See [TOR implementation status](docs/TOR-IMPLEMENTATION-STATUS.md) for the requirement-by-requirement comparison and production prerequisites.
- The concept note does not prescribe a brand palette. This starter uses a restrained navy, blue and teal palette as a design choice.
- Replace the sample support email address (`tms-support@example.gov.ng`) with an approved address.
