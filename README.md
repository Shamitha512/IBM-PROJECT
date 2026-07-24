# IBM Project

A full-stack productivity workspace with a React + Vite frontend, an Express + MongoDB backend, and an ML service workspace for future processing pipelines.

## Project Structure

- `client/` - React frontend that talks to the backend API
- `server/` - Express API with authentication, dashboard, tasks, and meeting uploads
- `ml-service/` - Python/ML utilities and future transcription/summarization workflows

## Features

- User registration and login with bearer token auth
- Protected route-based frontend with redirects and guarded pages
- Dashboard with live task metrics and upcoming work
- Task create, update, delete, and list flows
- Meeting upload support through multipart form data
- AI workspace page for insights and planning signals
- Cloudinary-backed file storage for meeting uploads

## Requirements

- Node.js 18 or newer
- npm 9 or newer
- MongoDB Atlas or a local MongoDB instance
- Cloudinary account for meeting uploads

## Setup

### 1. Install dependencies

Install dependencies separately in the backend and frontend folders.

```bash
cd server
npm install

cd ../client
npm install
```

### 2. Configure environment variables

Create the environment files shown below before starting the app.

### 3. Start the backend

```bash
cd server
npm run dev
```

The backend runs on `http://localhost:5000` or the port defined in `server/.env`.

### 4. Start the frontend

```bash
cd client
npm run dev
```

The frontend uses `VITE_API_URL` to reach the backend. If it is not set, it defaults to `http://localhost:5000`.

## Environment Variables

### Server: `server/.env`

```env
# MongoDB
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/database_name
# or
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database_name

# Auth
JWT_SECRET=replace_with_a_long_random_secret

# Server
PORT=5000

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Mistral chat bot
MISTRAL_API_KEY=your_mistral_api_key
MISTRAL_MODEL=mistral-small-latest
```

Notes:
- The backend accepts either `MONGO_URI` or `MONGODB_URI`.
- Meeting uploads require valid Cloudinary credentials.

### Client: `client/.env`

```env
VITE_API_URL=http://localhost:5000
```

### ML service: `ml-service/.env`

```env
# Add ML-related secrets or model settings here when the service is implemented.
# Example placeholders:
# OPENAI_API_KEY=
# HF_TOKEN=
# TRANSCRIPTION_MODEL=
```

## Backend API

### Authentication

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/user`

### Tasks

All task routes are protected with a bearer token.

- `POST /tasks`
- `GET /tasks`
- `GET /tasks/:id`
- `PUT /tasks/:id`
- `DELETE /tasks/:id`

### Dashboard

- `GET /dashboard`

### Meetings

All meeting routes are protected with a bearer token.

- `POST /meetings`
- `GET /meetings`
- `GET /meetings/:id`
- `DELETE /meetings/:id`

## Frontend Usage

1. Open `/auth` to register or log in.
2. The app redirects authenticated users to `/app/dashboard`.
3. Use `/app/tasks` to create, edit, filter, and delete tasks.
4. Use `/app/meetings` to upload recordings and manage meeting entries.
5. Use `/app/ai` to review planning signals and AI-style insights.
6. Use `/app/profile` to refresh the session or sign out.

## Build Checks

- Frontend: `cd client && npm run build`
- Backend type-check: `cd server && npx tsc --noEmit`

## Notes

- The frontend stores the JWT in localStorage.
- The backend expects the `Authorization: Bearer <token>` header for protected routes.
- Meeting file uploads are sent as multipart form data using the `meeting` field name.
