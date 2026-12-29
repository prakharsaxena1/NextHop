# NextHop

A bare-bones MERN starter: React + Vite frontend, Express API deployed as a
Vercel serverless function, MongoDB Atlas for storage.

The dashboard renders **dummy data** (see `src/dummyData.js`) while still
firing a real `GET /api/jobs` call on load so you can see the wiring works.

## Prerequisites

- Node.js 18+
- A free MongoDB Atlas account
- A free Vercel account

## 1. Install

    npm install

## 2. Configure MongoDB Atlas

1. Create a free M0 cluster at https://www.mongodb.com/atlas
2. Under Database Access, create a user with read/write access.
3. Under Network Access, add 0.0.0.0/0 (Vercel uses dynamic IPs).
4. Copy the connection string from Connect -> Drivers.

## 3. Local environment

    cp .env.example .env
    # edit .env and paste your real MONGODB_URI

## 4. Run locally

    npm run dev

- Express API on http://localhost:3001
- Vite dev server on http://localhost:5173 (proxies /api -> 3001)

Open http://localhost:5173 — you should see the dummy job data and a green
"API ok" badge in the top-right.

## 5. Deploy to Vercel (free)

1. Push this repo to GitHub.
2. On https://vercel.com/new, import the repo.
3. Framework preset: Vite (auto-detected).
4. Add environment variable: MONGODB_URI = your Atlas connection string.
5. Click Deploy.

## API endpoints

| Method | Path            | Description     |
|--------|-----------------|-----------------|
| GET    | /api/health     | Liveness check  |
| GET    | /api/jobs       | List all jobs   |
| POST   | /api/jobs       | Create a job    |
| GET    | /api/jobs/:id   | Read one job    |
| PUT    | /api/jobs/:id   | Update a job    |
| DELETE | /api/jobs/:id   | Delete a job    |

## Switching to real data

Open `src/App.jsx` and uncomment:

    // setJobs(data.jobs);

## Free-tier limits

- Vercel Hobby: non-commercial, personal use only
- Function timeout: 10 seconds
- Function invocations: 1,000,000 / month
- Atlas M0: 512 MB storage
