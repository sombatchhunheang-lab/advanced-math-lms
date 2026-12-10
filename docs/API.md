# API Documentation (`/api/v1`)

All endpoints return JSON (except binary file downloads). Protected routes require `Authorization: Bearer <accessToken>`.

## Health & Docs
- `GET /api/v1/health` — Service health check
- `GET /api/v1/docs` — Endpoint summary

## Authentication (`/api/v1/auth`)
- `POST /register` — Register student or teacher account
- `POST /login` — Authenticate and receive `accessToken` + `refreshToken`
- `POST /refresh` — Refresh expired access token
- `GET /me` — Current authenticated user profile
- `PUT /profile` — Update name, grade, or preferred language
- `PUT /change-password` — Change password
- `POST /logout` — Log audit event

## Users (`/api/v1/users`) — Admin & Teacher (read students)
- `GET /` — Paginated user list with role, grade, search filters
- `POST /` — Create user (Admin)
- `PUT /:id` — Update user / activate / deactivate (Admin)
- `DELETE /:id` — Delete user (Admin)

## Curriculum & Lessons (`/api/v1/curriculum`, `/api/v1/lessons`)
- `GET /curriculum/overview` — Grades, curricula, subjects, disclaimer
- `GET /curriculum/chapters` — Filterable chapters
- `GET /curriculum/matrix` — 30-topic × Grade 4–7 progressive matrix
- `POST /curriculum/chapters/:id/review` — Teacher/Admin curriculum review
- `GET /lessons` — Search/filter lessons with student progress
- `GET /lessons/:idOrSlug` — Full 20-section bilingual lesson
- `POST /lessons` — Create lesson (Teacher/Admin)
- `POST /lessons/:id/progress` — Save student lesson progress
- `POST /lessons/:id/quiz-submit` — Submit end-of-lesson quiz

## Formulas (`/api/v1/formulas`)
- `GET /` — Search/filter formulas + worked examples
- `POST /calculate` — Run deterministic verified math calculation
- `POST /`, `PUT /:id`, `DELETE /:id` — Manage formulas (Teacher/Admin)

## Questions & Examinations (`/api/v1/questions`, `/api/v1/exams`)
- `GET /questions` — Filterable question bank (answers stripped for students)
- `POST /questions/:id/check` — Check single practice question
- `GET /exams`, `POST /exams`, `POST /exams/generate`
- `POST /exams/:id/start` — Start timed attempt (no answer keys leaked)
- `POST /exams/attempts/:attemptId/submit` — Submit & auto-grade attempt
- `GET /exams/attempts/my` — Student exam history
- `GET /exams/grading-queue` — Pending manual written answers (Teacher/Admin)
- `POST /exams/answers/:answerId/grade` — Manual grade & recompute score

## Studio, AI Tutor & Analytics
- `POST /studio/pptx/generate`, `GET /studio/slides`, `GET /studio/slides/:id/download`
- `POST /studio/pdf/generate`, `GET /studio/resources`, `POST /studio/resources/upload`, `GET /studio/resources/:id/download`
- `GET/POST /ai-tutor/sessions`, `POST /ai-tutor/sessions/:id/message`
- `GET /analytics/admin`, `/analytics/teacher`, `/analytics/student`, `/analytics/export/pdf`, `/analytics/export/excel`
- `GET/PUT /settings/school`, `GET /settings/audit-logs`, `GET /settings/notifications`, `GET /settings/backup/export`
