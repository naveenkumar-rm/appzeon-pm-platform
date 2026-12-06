# APPZEON — Project Management Platform

A full-stack project and team management platform developed as part of the APPZEON Junior Full Stack Developer interview assessment.

The application enables administrators, project managers and developers to collaborate through secure, role-based project management, task assignment, progress tracking, comments, activity history and analytics.

## Features

### Administrator
- Create and manage user accounts.
- Activate and deactivate users.
- Create, update and delete projects.
- Assign project managers and development teams.
- Manage projects and tasks.
- View organization-wide analytics.

### Project Manager
- View assigned projects.
- Create, update and assign tasks.
- Set task priorities and deadlines.
- Monitor developer progress.
- Approve or reject submitted tasks.
- View project analytics and activity history.

### Developer
- View assigned projects and tasks.
- Update task status and progress.
- Submit completed work for review.
- Participate in task discussions.
- View personal performance statistics.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Charts | Recharts |
| HTTP Client | Axios |
| Backend | Python, FastAPI |
| ORM | SQLAlchemy |
| Database | PostgreSQL |
| Database Driver | Psycopg |
| Authentication | JWT |
| Password Hashing | Argon2 |
| API Documentation | Swagger / OpenAPI |
| Automated Testing | Pytest, FastAPI TestClient |
| Version Control | Git and GitHub |

## System Architecture

```text
Browser
   |
Next.js Frontend
   |
REST API / JWT Authentication
   |
FastAPI Backend
   |
Service Layer
   |
SQLAlchemy ORM
   |
PostgreSQL Database
```

## Project Structure

```text
appzeon-pm-platform/
├── backend/
│   ├── app/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── scripts/
│   ├── tests/
│   ├── reports/
│   ├── .env.example
│   ├── pytest.ini
│   └── requirements.txt
├── frontend/
│   ├── app/
│   ├── components/
│   ├── context/
│   ├── services/
│   ├── types/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── package-lock.json
├── database/
│   └── schema.sql
├── screenshots/
├── .gitignore
├── start.sh
├── stop.sh
└── README.md
```

## Prerequisites

The application was developed and tested on Ubuntu using:

- Python 3.14.4
- Node.js 22.22.1
- npm 9.2.0
- PostgreSQL 18.6
- Git
- Bash
- curl
- Linux utilities including setsid, ss and ps

Python virtual environment support must also be installed.

## Installation and Configuration

### 1. Clone the repository

```bash
git clone https://github.com/naveenkumar-rm/appzeon-pm-platform.git
cd appzeon-pm-platform
```

Replace the repository URL with the actual GitHub repository URL.

### 2. Configure PostgreSQL

Ensure PostgreSQL is installed and running.

```bash
sudo systemctl start postgresql
sudo -u postgres psql
```

Create the application database and user:

```sql
CREATE ROLE appzeon_user WITH LOGIN;
\password appzeon_user
CREATE DATABASE appzeon_db OWNER appzeon_user;
\q
```

Choose a strong database password when prompted.

### 3. Configure environment variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
chmod 600 backend/.env frontend/.env.local
```

Generate a secure JWT secret:

```bash
python3 -c "import secrets; print(secrets.token_hex(32))"
```

Update `backend/.env` with the database password and generated JWT secret.

```dotenv
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=appzeon_db
DB_USER=appzeon_user
DB_PASSWORD=your_database_password
JWT_SECRET_KEY=your_generated_secret
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

Frontend configuration:

```dotenv
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

Never commit private environment files.

### 4. Start the application

```bash
chmod +x start.sh stop.sh
./start.sh
```

The startup script checks configuration, prepares dependencies, verifies PostgreSQL connectivity, creates missing database tables, builds the frontend and starts both application servers.

### 5. Create the initial administrator

Open another terminal from the project root:

```bash
cd backend
source .venv/bin/activate
python -m scripts.create_admin
```

Follow the prompts to create an administrator account.

Additional project manager and developer accounts can be created through the administrator dashboard.

### 6. Access the application

| Service | URL |
|---|---|
| Frontend | http://127.0.0.1:3000 |
| Backend | http://127.0.0.1:8000 |
| Swagger UI | http://127.0.0.1:8000/docs |
| OpenAPI Schema | http://127.0.0.1:8000/openapi.json |
| Database Health | http://127.0.0.1:8000/health/db |

### 7. Stop the application

From the project root:

```bash
./stop.sh
```

The shutdown script uses recorded process IDs and process-group checks to gracefully stop the application services. PostgreSQL remains running.

Runtime logs are available in `.runtime/`.

## Database Design

The PostgreSQL database contains six primary tables:

| Table | Purpose |
|---|---|
| users | User accounts, roles and authentication |
| projects | Project information and manager assignments |
| project_members | Developer membership in projects |
| tasks | Task assignments, priorities and progress |
| comments | Task discussions |
| activity_logs | Application activity and change history |

The database uses primary keys, foreign keys, unique constraints, check constraints and enumerated types to maintain data integrity.

A schema-only PostgreSQL export is available at `database/schema.sql`.

The startup script initializes missing tables automatically. Alternatively, the SQL schema can be imported into an empty database before starting the application.

### Database Indexing

The exported schema contains 22 explicit indexes, including the unique user email index.

Important indexed columns include:

- `users.email` — authentication and unique account identification.
- `projects.manager_id` — manager-specific project retrieval.
- `projects.status` — project status filtering.
- `projects.deadline` — deadline filtering.
- `tasks.assigned_to` — developer-specific task retrieval.
- `tasks.project_id` — project-specific task retrieval.
- `tasks.status` — task filtering and dashboard analytics.
- `tasks.priority` — priority filtering.
- `tasks.deadline` — deadline sorting and overdue tasks.
- `comments.task_id` — task comment retrieval.
- `activity_logs.created_at` — chronological activity retrieval.
- `project_members.project_id` and `user_id` — membership lookups.

These indexes support common filtering, sorting, authentication and relationship queries. Actual performance depends on data volume and PostgreSQL query plans.

## API Overview

| API Group | Base Endpoint |
|---|---|
| Authentication | /api/auth |
| Users | /api/users |
| Projects | /api/projects |
| Tasks | /api/tasks |
| Comments | /api/comments |
| Activity History | /api/activity |
| Dashboard | /api/dashboard |

Interactive API documentation is available through Swagger UI.

## Task Workflow

```text
Pending
   |
In Progress
   |
In Review
   |
   +-- Approved --> Completed
   |
   +-- Rejected --> In Progress
```

Developers must reach 100% progress before submitting tasks for review. Authorized managers or administrators can approve or reject submitted tasks.

## Security

- JWT-based authentication.
- Argon2 password hashing.
- Backend-enforced role-based access control.
- Project membership and task ownership validation.
- Protection against unauthorized resource access.
- Input validation using Pydantic.
- Centralized exception handling.
- Sanitized validation error responses.
- Environment-based secret configuration.
- Restricted local CORS configuration.
- Database constraints and integrity checks.

## Dashboard Analytics

Dashboard statistics are calculated from PostgreSQL data according to the authenticated user's permissions.

The dashboards include:

- Total projects and tasks.
- Pending tasks.
- In-progress tasks.
- Tasks awaiting review.
- Completed tasks.
- Overdue tasks.
- Task completion percentage.
- Task status distribution chart.
- Task priority distribution chart.
- Recent activity history.

## Automated Testing

The backend contains 168 automated tests covering authentication, authorization, project management, task management, comments, activity history, dashboards, input validation and centralized exception handling.

### Latest Test Results

| Metric | Result |
|---|---|
| Total tests | 168 |
| Passed | 168 |
| Failed | 0 |
| Warnings | 1 |
| Pass rate | 100% |
| Execution time | 92.85 seconds |

The remaining warning concerns the HTTPX integration with Starlette TestClient.

### Run Tests

Create a dedicated testing database:

```bash
sudo -u postgres psql
```

```sql
CREATE DATABASE appzeon_test_db OWNER appzeon_user;
\q
```

Then run:

```bash
cd backend
source .venv/bin/activate
python -m pytest
```

The test configuration uses the dedicated `appzeon_test_db` database and recreates its tables during testing. Never use this database for important application data.

### Generate Test Reports

```bash
mkdir -p reports
set -o pipefail
python -m pytest --junitxml=reports/test-results.xml --color=no 2>&1 | tee reports/test-results.txt
```

## Frontend Quality Checks

```bash
cd frontend
npx tsc --noEmit
npx eslint app components context services types utils --max-warnings 0
npm run build
```

TypeScript checking, scoped ESLint checking and the production build were completed successfully during development.

## Screenshots

Application screenshots and testing evidence are maintained in the `screenshots/` directory.

## Known Limitations and Future Improvements

- JWT tokens are stored in browser session storage for the assessment implementation. Secure HttpOnly cookies could provide additional production protection.
- Database migrations could be managed using Alembic.
- Automated browser-based end-to-end testing could be added.
- Production deployment would require HTTPS, deployment-specific CORS configuration and additional operational security controls.
- Startup and shutdown scripts currently target Linux environments.

## Assessment Deliverables

- Full-stack application source code.
- PostgreSQL database schema.
- Environment configuration templates.
- Startup and shutdown scripts.
- API documentation.
- Automated backend tests.
- Test reports and screenshots.
- Project documentation.

## Author

Naveen Kumar

Developed for the APPZEON Junior Full Stack Developer interview assessment.

## Final Assessment Evidence

### GitHub Repository

[APPZEON Project Management Platform](https://github.com/naveenkumar-rm/appzeon-pm-platform)

### Demo Video

[Watch the Application Demonstration](https://drive.google.com/file/d/1XN-rzoGr9zsYHg9CGbjpkWfJBCIXRZoS/view?usp=drive_link)

### Application Screenshots

#### Authentication
- [Login Page](screenshots/login.png)

#### Administrator
- [Admin Dashboard](screenshots/Administrator/admin-dashboard.png)
- [User Management](screenshots/Administrator/user-management.png)
- [Create User](screenshots/Administrator/create-user.png)
- [Project Management](screenshots/Administrator/project-management.png)
- [Project Details](screenshots/Administrator/project-details.png)
- [Task Management](screenshots/Administrator/task-management.png)
- [Task Details - Top](screenshots/Administrator/task-details-top.png)
- [Task Details - Bottom](screenshots/Administrator/task-details-bottom.png)

#### Project Manager
- [Manager Dashboard](screenshots/Project%20Manager/manager-dashboard.png)
- [Create Task](screenshots/Project%20Manager/create-task.png)
- [Task Assignment](screenshots/Project%20Manager/task-assignment.png)
- [Task Review](screenshots/Project%20Manager/task-review.png)

#### Developer
- [Developer Dashboard](screenshots/Developer/developer-dashboard.png)
- [Assigned Tasks](screenshots/Developer/assigned-tasks.png)
- [Task Progress](screenshots/Developer/task-progress.png)
- [Task Comments](screenshots/Developer/task-comments.png)

#### Additional Features
- [Activity History](screenshots/activity-history.png)
- [User Profile](screenshots/user-profile.png)
- [Mobile Responsive Interface](screenshots/mobile-responsive.png)

#### Technical Evidence
- [Swagger API Documentation](screenshots/swagger-api.png)
- [PostgreSQL Database Tables](screenshots/database-tables.png)
- [Application Startup](screenshots/startup-success.png)
- [Application Shutdown](screenshots/shutdown-success.png)
- [Automated Test Results](screenshots/automated-test-results.png)

### Final Verification Results

| Verification | Result |
|---|---|
| Automated backend tests | 168 passed |
| Manual integration checks | 171 passed |
| Fresh installation acceptance checks | 18 passed |
| TypeScript validation | Passed |
| ESLint validation | Passed |
| Frontend production build | Passed |
| Database schema restoration | Passed |
| Backend database health | Healthy |
| Frontend availability | HTTP 200 OK |
| Startup script | Passed |
| Shutdown script | Passed |
| Screenshot collection | 25 images |
| Demo video | Recorded and uploaded |

Manual and fresh installation checks were performed on the development machine.

### Database Schema Restoration

To restore the database schema into an existing empty PostgreSQL database, run the following command from the project root:

```bash
psql -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -U appzeon_user -d appzeon_db -W -f database/schema.sql
```

Use this command only with an empty database. The schema contains table definitions, indexes, constraints and enumeration types, without demonstration data.

### Test Reports

- [Automated Test Report](backend/reports/test-results.txt)
- [JUnit XML Report](backend/reports/test-results.xml)

### API Documentation

After starting the application:

- Frontend: http://127.0.0.1:3000
- Backend: http://127.0.0.1:8000
- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc
- Database Health: http://127.0.0.1:8000/health/db

### Assessment Deliverables

- [x] Frontend source code
- [x] Backend source code
- [x] PostgreSQL database schema
- [x] JWT authentication
- [x] Role-based access control
- [x] Automated backend tests
- [x] Environment configuration templates
- [x] Startup and shutdown scripts
- [x] Project documentation
- [x] Application screenshots
- [x] Demo video
- [x] GitHub repository
