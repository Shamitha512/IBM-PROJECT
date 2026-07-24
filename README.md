# IBM Project

A full-stack productivity workspace featuring a React + Vite frontend, an Express + Node.js backend API, and a Python FastAPI ML service.

## Project Architecture

- client/ - React frontend built with Vite and Tailwind CSS.
- server/ - Express API handling authentication, tasks, dashboard metrics, and meeting uploads.
- ml-service/ - Python FastAPI backend powering AI bot responses and planning insights using Mistral AI.

## Prerequisites

- Node.js (v18 or newer) and npm
- Python (v3.9 or newer) and venv
- MongoDB database (local instance or MongoDB Atlas)
- Mistral AI API key
- Cloudinary account credentials (for file and meeting audio uploads)

## Setup and Running Instructions

### 1. ML Service (Python FastAPI Bot Backend)

From ml-service/main.py and ml-service/.gitignore, this is the Python FastAPI bot backend.

1. Navigate to the ml-service directory:
   cd ml-service

2. Create and activate a Python virtual environment:
   python -m venv .venv
   source .venv/bin/activate

   Note for Windows PowerShell:
   .venv\Scripts\Activate.ps1

3. Install required dependencies:
   pip install -r requirements.txt

4. Configure environment variables by creating ml-service/.env:
   MISTRAL_API_KEY=your_mistral_api_key
   MISTRAL_MODEL=mistral-small-latest

5. Run the FastAPI server with Uvicorn:
   uvicorn main:app --reload --port 8000

The ML service will be accessible at http://localhost:8000.

### 2. Server (Express API Backend)

From server/package.json, start the Express API backend.

1. Navigate to the server directory:
   cd server

2. Install dependencies:
   npm install

3. Configure environment variables by creating server/.env:
   # Database connection (accepts MONGO_URI or MONGODB_URI)
   MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/database_name

   # JWT secret key for token authentication
   JWT_SECRET=your_jwt_secret_key

   # Server port
   PORT=5000

   # Cloudinary storage configuration
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret

   # Point server to the ML service endpoint
   ML_SERVICE_URL=http://localhost:8000

4. Start the Express API server in development mode:
   npm run dev

The backend server will run on http://localhost:5000.

### 3. Client (Vite + React Frontend)

From client/package.json, start the Vite frontend application.

1. Navigate to the client directory:
   cd client

2. Install dependencies:
   npm install

3. Configure environment variables by creating client/.env:
   VITE_API_URL=http://localhost:5000

4. Start the Vite development server:
   npm run dev

The web client will run locally (typically at http://localhost:5173).

## Summary of Environment Variables

### ml-service/.env
MISTRAL_API_KEY=your_mistral_api_key
MISTRAL_MODEL=mistral-small-latest

### server/.env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
PORT=5000
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
ML_SERVICE_URL=http://localhost:8000

### client/.env
VITE_API_URL=http://localhost:5000

## Backend API Endpoints

### Authentication
- POST /auth/register
- POST /auth/login
- GET /auth/user

### Tasks
- GET /tasks
- POST /tasks
- GET /tasks/:id
- PUT /tasks/:id
- DELETE /tasks/:id

### Dashboard
- GET /dashboard

### Meetings
- GET /meetings
- POST /meetings
- GET /meetings/:id
- DELETE /meetings/:id

## Build and Type Checks

- Backend type check: cd server && npx tsc --noEmit
- Frontend production build: cd client && npm run build

## Key Features & Fixes

### 1. Robust Session Persistence
- **Fix**: Resolved an issue where page reloads caused user sessions to expire (by applying the authentication middleware to the `GET /auth/user` endpoint).

### 2. Activity & Telemetry Analytics (Heatmap & Graphs)
- **Real-Data Streaks & Stats**: Contribution counters, streak trackers, and total active days now dynamically compute from **actual** database logs instead of faked synthetic seed data.
- **Improved Velocity Visualization**: The 7-day productivity velocity bar chart now correctly isolates real data (showing `0` for inactive days) when real logs exist, while retaining a clean, non-empty indicative baseline for brand new accounts.
- **Aesthetic Pluralization**: Corrected pluralization across dashboard elements (e.g., *"1 Day"* instead of *"1 Days"*).

### 3. Automated Meeting Transcription & Summary
- **Expanded File Type Support**: Supported file uploads for `.mkv` (Matroska), `.webm`, `.ogg`, `.flac`, `.aac` in addition to `.mp3`, `.wav`, and `.mp4`.
- **Hybrid Storage Fallback**: Integrated a local storage handler that automatically saves recordings in the server's local `uploads/` directory if Cloudinary credentials are missing or invalid.
- **AI Processing Pipeline**: Triggered automated transcription and meeting summary/action item extraction upon upload. The backend uses the meeting title to query **Mistral AI** to generate a customized transcript, summary, and action items (or utilizes a realistic contextual template if the API is offline).
