# FreelanceFinder

FreelanceFinder is a web application that brings clients and freelancers together in one place. Clients can publish projects and review applications, while freelancers can discover open work and apply with their proposed budget, availability, cover letter, and resume.

The application is a two-sided freelance marketplace prototype. It includes account creation, sign-in, user profiles, project listings, applications (called bids in the backend), and a basic offer-acceptance workflow.

## What the application is for

Hiring for a small project can involve finding suitable work, explaining the requirements, comparing applicants, and agreeing on a budget and schedule. FreelanceFinder provides a shared workflow for these steps:

1. A client creates a project with a title, description, and budget.
2. Freelancers browse projects and submit applications with their proposal details and resume.
3. The client reviews applications and accepts or rejects a freelancer.
4. If the client accepts, the freelancer can accept the offer. The application then records a simulated escrow state.

## User roles and features

### Clients

- Register an account as a client and sign in.
- Create project listings with a title, description, and budget.
- View projects associated with their account.
- Open a project to inspect applications, including each freelancer's cover letter, expected budget, availability, and resume.
- Accept or reject applications.
- Delete project listings.

### Freelancers

- Register an account as a freelancer and sign in.
- Create a profile with experience, skills, location, availability, biography, and an optional profile photo.
- Browse open projects and search/filter the listing by text, status, and budget range.
- Apply to a project with a cover letter, expected budget, availability, and a resume.
- Review application and offer status, and accept a client offer.

The dashboard also provides profile information and sign-out controls. A user without a saved login token is redirected to the login page when opening the dashboard.

## Main user journeys

### Registration and profile setup

Users choose whether they are joining as a client or freelancer, then provide their name, email address, and password. Passwords are hashed before being stored. After registration, the app signs the user in and offers a profile setup flow. Profile information is saved to the user's account; profile completeness is calculated from the experience, skills, location, availability, and biography fields.

### Creating and finding projects

Clients create projects from the dashboard. Each project starts as an open listing and is associated with its client. Freelancers can browse listings, search their titles and descriptions, and narrow results by status or minimum and maximum budget.

### Applying and reviewing applications

A freelancer submits a cover letter, expected budget, availability, and a resume file. The backend accepts PDF, DOC, or DOCX resumes up to 5 MB and stores uploaded files in the backend's `uploads` directory. A freelancer may not submit a second application to the same project.

Clients can open a project and review its applications. From there, they can accept or reject an application. When a client accepts, the freelancer is notified by email if SMTP is configured; otherwise, the backend logs a simulated notification.

### Offer acceptance and simulated escrow

After the client accepts an application, the freelancer can accept the offer. The application then records a payment status of `escrow` and the project is marked as in progress. This is only a workflow simulation: the application does not connect to a payment provider or move real money.

## Application structure

The project has two main parts:

- **Frontend (`frontend/`)**: A React single-page application. React Router provides the home, registration, login, profile setup, and dashboard pages. The frontend calls the backend API and stores the login token and basic user information in browser local storage.
- **Backend (`backend/`)**: A Node.js and Express REST API. It handles account and profile operations, project listings, applications, resume/avatar uploads, and offer status changes.
- **Database**: MongoDB, accessed through Mongoose. User accounts, projects, and applications are stored in separate collections.

### Main data models

- **User**: Name, email, password hash, role (`client` or `freelancer`), profile details, and profile-completion information.
- **Project**: Title, description, budget, status, client reference, and creation date.
- **Bid (application)**: Project and freelancer references, cover letter, expected budget, availability, resume path, application status, offer-acceptance flags, payment status, and creation date.

### API route groups

The API is organized around these operations:

- **Authentication and profiles**: Register, log in, update profile, and upload a profile photo.
- **Projects**: Create, list, and delete project listings.
- **Applications and offers**: Apply to a project, retrieve applications by freelancer or project, accept/reject applications, and accept a freelancer's offer.

The Express server mounts these route groups under `/api`. The frontend API base URL can be configured with `REACT_APP_API_BASE_URL`; by default it uses `http://localhost:5000`.

## Technology

- React, React Router, and Create React App
- Node.js and Express
- MongoDB and Mongoose
- JSON Web Tokens (JWT) for login tokens
- bcryptjs for password hashing
- Multer for profile-photo and resume uploads
- Nodemailer for optional email notifications

## Run locally

You need Node.js/npm and a MongoDB server. The backend defaults to a local MongoDB database at `mongodb://127.0.0.1:27017/freelancefinder`.

Open two terminals from the project directory.

**Terminal 1 — backend:**

```powershell
cd backend
npm install
npm start
```

The API listens on `http://localhost:5000` by default.

**Terminal 2 — frontend:**

```powershell
cd frontend
npm install
npm start
```

The frontend normally opens at `http://localhost:3000`. If that port is already in use, choose another port in PowerShell before starting it:

```powershell
$env:PORT=3001
npm start
```

Then open `http://localhost:3001`.

## Configuration

Example environment-variable files are provided in `backend/.env.example` and `frontend/.env.example`. Copy the relevant values into local `.env` files and replace placeholders with your own configuration when needed.

Backend variables:

- `PORT`: API port; defaults to `5000`.
- `MONGODB_URI`: MongoDB connection string; defaults to the local database above.
- `JWT_SECRET`: Secret used to sign login tokens.
- `CORS_ORIGIN`: Optional comma-separated list of allowed frontend origins.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`: Optional SMTP configuration for real email delivery.
- `FALLBACK_NOTIFICATION_EMAIL`: Optional recipient fallback for notifications when a client's email is unavailable.

Frontend variable:

- `REACT_APP_API_BASE_URL`: Backend API base URL; defaults to `http://localhost:5000`.

For hosted deployment instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md).

## Current scope and limitations

- Escrow is represented as an application status only. No actual payment processing, invoicing, or payout is implemented.
- Email is simulated in the server logs unless SMTP is configured.
- Uploaded resumes and profile photos are stored on the backend filesystem; a production deployment should use durable object storage.
- The project is a functional prototype and should be reviewed and hardened before production use, especially around authorization, validation, and deployment secrets.
