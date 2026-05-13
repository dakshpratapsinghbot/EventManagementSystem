# Event Management System

A simple full-stack event management system backed by MongoDB.

## Features

- Separate student and admin signup/login
- Token-protected API requests with hashed passwords
- Create events with title, description, location, date, and capacity
- Register logged-in users for events
- Track event registrations and remaining seats
- Admin-only event creation and deletion
- Responsive browser interface served from Express

## Setup

1. Copy `.env.example` to `.env`
2. Install dependencies:

```bash
npm install
```

3. Start MongoDB locally or update `MONGODB_URI` in `.env`
4. Set `TOKEN_SECRET` to a long random value and change `ADMIN_SIGNUP_CODE`
5. Run the app:

```bash
npm run dev
```

6. Open `http://localhost:4000`

Default demo admin signup code: `admin123`. Change it in `.env` before sharing the app.

## API Endpoints

- `GET /api/events` - list all events
- `POST /api/auth/signup` - create a student or admin account
- `POST /api/auth/login` - login as student or admin
- `GET /api/auth/me` - get the current session user
- `POST /api/events` - create a new event, admin only
- `POST /api/events/:id/register` - register the current logged-in user
- `DELETE /api/events/:id` - delete event, admin only

## Notes

- Uses `mongoose` for MongoDB data modeling
- Stores participants inside the event document for event-level tracking
- Uses plain HTML/CSS/JavaScript frontend in `public/`
