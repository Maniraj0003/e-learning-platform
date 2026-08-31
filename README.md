# EduLearn Platform

A modern e-learning platform built with React + Express + SQLite.

## Features

- Landing page with course catalog
- Student, instructor, and admin dashboards
- Login and registration flow
- Course detail pages
- Enrollment workflow
- SQLite-backed sample data and role-based dashboard views

## Demo accounts

- Admin: admin@edulearn.com / password123
- Instructor: instructor@edulearn.com / password123
- Student: student@edulearn.com / password123

## Run locally

### Backend

```bash
cd server
npm install
npm run dev
```

### Frontend

```bash
cd client
npm install
npm run dev
```

Then open http://localhost:5173

## Project structure

- `client/` — frontend React app
- `server/` — Express API and SQLite database layer

## Stack

- React + Vite
- Express.js
- SQLite3
- JWT authentication
- Recharts for analytics
