# Advanced Mathematics Teaching System (Grade 4–7)

A full-stack, bilingual (**Khmer & English**) Mathematics Learning Management System built for Grades 4–7, supporting Cambodian National and International curriculum alignments, 20-section structured lessons, a searchable Formula Library with a verified calculation engine, timed examinations with auto/manual grading, 15 interactive mathematics visualization tools, an AI Mathematics Tutor, and PowerPoint (`.pptx`) + A4 PDF + Excel (`.xlsx`) generation.

## System Architecture

```
React + TypeScript + Vite + Tailwind CSS + KaTeX + Recharts (Frontend)
        │ REST API (/api/v1) + JWT + RBAC
        ▼
Node.js + Express + TypeScript (Backend)
  ├── Authentication & RBAC (bcrypt + JWT access/refresh + Zod + Helmet + Rate Limit)
  ├── Learning Management (4 Grades × 30 Topics = 120 Chapters & 120 Bilingual Lessons)
  ├── Formula Library & Verified Math Engine (Arithmetic, Fractions, %, Geometry, Stats, Algebra, Finance)
  ├── Quiz & Examination Engine (7 Question Types, 5 Difficulties, Anti-Cheat, Auto + Manual Grading)
  ├── Teaching Studio (PPTXGenJS 15-Slide Decks + PDFKit A4 Khmer Unicode PDFs + ExcelJS Reports)
  └── AI Mathematics Tutor (External Gemini/OpenAI API when configured + Verified Math Engine Fallback)
        │
        ▼
PostgreSQL Database (27 normalized tables; supports standard PostgreSQL & embedded PGlite)
```

## Quick Start on Windows

### Prerequisites
- Node.js 20+ (verified on Node v24.19.0)
- npm (`npm.cmd` in Windows PowerShell)
- Optional: PostgreSQL 15+ (if omitted, the backend runs on the embedded `@electric-sql/pglite` PostgreSQL engine stored in `backend/data/pgdata`)

### Installation & Setup
```powershell
# 1. Install backend & frontend dependencies
cd backend
npm.cmd install
cd ..\frontend
npm.cmd install
cd ..

# 2. Configure environment variables
copy backend\.env.example backend\.env
# For zero-install local PostgreSQL, set DATABASE_URL=pglite://./data/pgdata in backend\.env

# 3. Run database migrations & seed Grade 4-7 bilingual data
cd backend
npm.cmd run migrate
npm.cmd run seed
```

### Running the Application
Open two terminals:
```powershell
# Terminal 1 — Backend API (http://localhost:4000)
cd backend
npm.cmd run dev

# Terminal 2 — Frontend App (http://localhost:5173)
cd frontend
npm.cmd run dev
```

## Seeded Demo Accounts

| Role | Email | Password | Notes |
|---|---|---|---|
| **Admin** | `admin@mathschool.edu.kh` | `Admin123!` | Full user, curriculum, settings & audit access |
| **Teacher** | `teacher.sokha@mathschool.edu.kh` | `Teacher123!` | Classes, PPTX/PDF studio, grading queue |
| **Teacher** | `teacher.dara@mathschool.edu.kh` | `Teacher123!` | Grade 6–7 classes & exams |
| **Student (G4)** | `student.g4@mathschool.edu.kh` | `Student123!` | Grade 4 bilingual learner |
| **Student (G5)** | `student.g5@mathschool.edu.kh` | `Student123!` | Grade 5 bilingual learner |
| **Student (G6)** | `student.g6@mathschool.edu.kh` | `Student123!` | Grade 6 bilingual learner |
| **Student (G7)** | `student.g7@mathschool.edu.kh` | `Student123!` | Grade 7 bilingual learner |

## External Services Note
- **AI Mathematics Tutor**: If `GEMINI_API_KEY` or `OPENAI_API_KEY` is set in `backend/.env` (never exposed to the frontend), the AI Tutor uses that provider. If neither key is set, the platform automatically uses its built-in **Verified Math Engine Fallback** to solve fractions, linear equations, percentages, expressions, and formula queries step-by-step or in hint-first mode without hallucinating formulas.

## Automated Tests
```powershell
# Backend tests (Math Engine, Auth/RBAC, Curriculum/Lessons, Exams/Grading, PPTX/PDF/Excel & AI Tutor)
cd backend
npm.cmd test

# Frontend tests (KaTeX rendering, Bilingual Login, Interactive Math Lab)
cd ..\frontend
npm.cmd test
```

## Documentation
- [Admin Guide](docs/ADMIN_GUIDE.md)
- [Teacher Guide](docs/TEACHER_GUIDE.md)
- [Student Guide](docs/STUDENT_GUIDE.md)
- [API Reference](docs/API.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
