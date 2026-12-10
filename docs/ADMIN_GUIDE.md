# Administrator Guide — Advanced Mathematics Teaching System

## 1. Control Center (`/admin`)
View school-wide KPIs (total users, lessons, formulas, question bank, exams), grade-level exam score charts, and recent security audit logs.

## 2. User Management (`/users`)
- **Create Accounts**: Create Admin, Teacher, or Student accounts with English and Khmer names and assigned grade level (Grades 4–7).
- **Search & Filter**: Filter by role (`admin`, `teacher`, `student`) or search by name/email.
- **Activate / Deactivate / Delete**: Toggle account status (`is_active`) or remove accounts safely (the active admin cannot delete their own account).

## 3. Curriculum & Review Workflow (`/curriculum`)
- Inspect the 30-topic × Grade 4–7 progression matrix mapped across **Cambodian National**, **International**, and **Shared Core** pathways.
- Curriculum alignments include an explicit non-official-endorsement notice and a qualified teacher review workflow.

## 4. System Settings, Audit Logs & Backups (`/settings`)
- Update bilingual school name, academic year, default curriculum, and curriculum alignment disclaimer.
- Toggle AI Mathematics Tutor availability.
- Review security audit logs (`USER_LOGIN`, `ADMIN_CREATE_USER`, `GENERATE_PPTX`, `MANUAL_GRADE_ANSWER`, etc.).
- Click **Export DB Backup (JSON)** to download a full JSON snapshot of curriculum, lessons, formulas, questions, and settings.
