
# FreelanceFinder Deployment Guide

## Recommended setup
- **Backend**: Render Web Service (Node + Express)
- **Database**: MongoDB Atlas
- **Frontend**: Vercel (Create React App)

---

## 1) Deploy MongoDB (Atlas)
1. Create a free cluster in MongoDB Atlas.
2. Create a DB user and password.
3. In Network Access, allow your backend host (or temporarily `0.0.0.0/0` while testing).
4. Copy the connection string.

Use this format:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/freelancefinder?retryWrites=true&w=majority
```

---

## 2) Deploy backend on Render
1. Push this repository to GitHub.
2. In Render, create a **New Web Service** from your repo.
3. Configure:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Add environment variables:
   - `PORT` = `5000` (optional; Render sets one automatically)
   - `MONGODB_URI` = your Atlas URI
   - `JWT_SECRET` = long random string
   - `CORS_ORIGIN` = your frontend URL (e.g. `https://your-app.vercel.app`)
5. Deploy and copy backend URL (example: `https://freelancefinder-api.onrender.com`).

Health check URL:
- `https://<your-backend>/api/projects`

---

## 3) Deploy frontend on Vercel
1. Import your repo in Vercel.
2. Set:
   - **Root Directory**: `frontend`
   - Framework preset: Create React App (usually auto-detected)
3. Add environment variable:

```env
REACT_APP_API_BASE_URL=https://<your-backend-domain>
```

4. Deploy.

---

## 4) Final CORS + env sync
After frontend is deployed:
1. Copy your real Vercel URL.
2. Update backend `CORS_ORIGIN` on Render to that URL.
3. Redeploy backend.

If needed, you can allow multiple origins as CSV:

```env
CORS_ORIGIN=https://app.vercel.app,https://www.app.vercel.app
```

---

## Local production-like test

### Backend
```bash
cd backend
npm install
npm start
```

### Frontend
```bash
cd frontend
npm install
npm run build
```

---

## Environment templates
- Backend template: `backend/.env.example`
- Frontend template: `frontend/.env.example`
