# CareClinic - Clinic Appointment Booking & AI Management System

A full-stack MERN application where patients book appointments with doctors,
clinic staff manage the daily patient queue, and Google Gemini summarizes
medical notes for quick reading.

> This is a learning / interview project. It uses **dummy data only**. Do not enter real patient information.

## Features

**Patients**
- Register, log in and log out
- View doctors, pick a date, see free time slots, book an appointment
- View upcoming and previous appointments and appointment details

**Clinic staff**
- Log in to a staff dashboard (staff accounts are created by the seed script, never by public sign-up)
- Daily statistics: total, waiting, checked in, completed
- Daily patient queue with status updates (Waiting, Checked In, Completed, Cancelled)
- Patient details with appointment history
- Write medical notes and generate / regenerate an AI summary

**Important rules built in**
- A time slot can never be booked twice (MongoDB compound unique index)
- Patients cannot see staff notes or AI summaries
- The Gemini API key stays on the server

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React (Vite), JavaScript, Tailwind CSS, React Router, Axios, Context API |
| Backend | Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs |
| AI | Google Gemini through the official `@google/genai` SDK |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

## Project structure

```
clinic-app/
├── README.md
├── INTERVIEW_NOTES.md        <- questions and simple answers for interviews
├── server/
│   ├── config/db.js          connects to MongoDB
│   ├── controllers/          the logic behind each API (auth, doctor, appointment, staff, ai)
│   ├── middleware/           protectRoute (login check) and allowRoles (role check)
│   ├── models/               User, Doctor, Appointment schemas
│   ├── routes/               which URL goes to which controller
│   ├── scripts/              test scripts (API test, double-booking test)
│   ├── utils/                token, date helpers, Gemini helper
│   ├── seed.js               demo staff, patient and doctors
│   ├── server.js             starts everything
│   └── .env.example
└── client/
    ├── src/
    │   ├── components/       small reusable pieces (Navbar, Alert, Spinner, ...)
    │   ├── context/          AuthContext (the logged-in user)
    │   ├── layouts/          MainLayout (navbar + footer)
    │   ├── pages/            one file per screen
    │   ├── services/         all API calls (Axios)
    │   └── utils/            helper functions
    ├── vercel.json
    └── .env.example
```

## Prerequisites

- Node.js 18 or newer (`node -v` to check)
- A MongoDB database: local MongoDB or a free MongoDB Atlas cluster
- (Optional) A Gemini API key from Google AI Studio, only needed for the AI summary

## Run it on your computer

### 1. Backend

```bash
cd server
npm install
```

Create the settings file:

```bash
# Windows:      copy .env.example .env
# Mac / Linux:  cp .env.example .env
```

Open `server/.env` and fill in the values (see the table below), then:

```bash
npm run seed     # adds demo doctors, staff and a patient (safe to run again)
npm run dev      # starts the API on http://localhost:5000
```

Check it: open http://localhost:5000/api/health

### 2. Frontend (a second terminal)

```bash
cd client
npm install
# Windows:      copy .env.example .env
# Mac / Linux:  cp .env.example .env
npm run dev      # opens on http://localhost:5173
```

The frontend must run on port **5173**, because the backend only allows requests from the address in `CLIENT_URL`.

### Demo accounts (created by `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Staff | staff@clinic.com | Staff@123 |
| Patient | patient@clinic.com | Patient@123 |

You can also register your own patient on the Register page.

## Environment variables

### server/.env

| Name | Meaning |
|---|---|
| `PORT` | Port of the API (default 5000). Render sets this for you. |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random text used to sign login tokens |
| `GEMINI_API_KEY` | Your Gemini API key (server only) |
| `GEMINI_MODEL` | Gemini model name (default `gemini-3.8-flash`). If you see "model not found", pick a current model name in Google AI Studio and change this. |
| `CLIENT_URL` | Address of the frontend. Several addresses can be separated by commas. |

### client/.env

| Name | Meaning |
|---|---|
| `VITE_API_URL` | Address of the API, for example `http://localhost:5000/api` |

Never put secrets in the client `.env`: everything in it becomes visible in the browser.

## Database design

```
User (patient or staff)            Doctor
  name, email, password,             name, specialization,
  role, createdAt                    availableDays, availableSlots, isActive
        ^                                  ^
        | patientId (ref)                  | doctorId (ref)
        +--------------- Appointment ------+
                         appointmentDate, timeSlot, status,
                         medicalNotes, aiSummary, createdAt

Unique index on Appointment: doctorId + appointmentDate + timeSlot
```

- One patient has many appointments. One doctor has many appointments.
- An appointment stores only the `_id` of the patient and the doctor. `populate()` fetches their details when needed.
- Dates are stored as midnight UTC (from text like `2026-12-15`) so time zones never shift the day.

## How double booking is prevented

1. The frontend greys out taken slots (a convenience only).
2. The backend checks the slot (a polite early check with a friendly message).
3. The real protection: MongoDB has a **unique compound index** on `doctorId + appointmentDate + timeSlot`. If two requests arrive at the same moment, MongoDB saves one and rejects the other with duplicate-key error `11000`. The controller turns it into a `409` response with a friendly message.

Test it: `npm run test:booking` (sends 6 simultaneous bookings for one slot; exactly 1 must succeed).

Known limitation: a cancelled appointment still holds its slot, because the index treats every appointment the same.

## API documentation

All routes start with `/api`. Send the login token as `Authorization: Bearer <token>`.
Errors always look like `{ "message": "..." }`.

### Auth

| Method | URL | Access | Body | Result |
|---|---|---|---|---|
| POST | `/auth/register` | public | `name, email, password` | 201 `{ token, user }` (role is always patient) |
| POST | `/auth/login` | public | `email, password` | 200 `{ token, user }` |
| GET | `/auth/me` | logged in | - | 200 `{ user }` |

### Doctors

| Method | URL | Access | Notes |
|---|---|---|---|
| GET | `/doctors` | logged in | Active doctors: `{ doctors }` |
| GET | `/doctors/:id` | logged in | One doctor |
| GET | `/doctors/:id/slots?date=YYYY-MM-DD` | logged in | `{ date, dayName, isWorkingDay, slots: [{ time, isAvailable }] }` |
| POST | `/doctors` | staff | `name, specialization, availableDays[], availableSlots[]` |

### Appointments (patients)

| Method | URL | Access | Notes |
|---|---|---|---|
| POST | `/appointments` | patient | Body: `doctorId, appointmentDate (YYYY-MM-DD), timeSlot`. 201 on success, 409 if the slot is taken |
| GET | `/appointments/my` | patient | `{ upcoming, previous }` (staff notes are hidden) |
| GET | `/appointments/:id` | owner or staff | One appointment |

### Staff

| Method | URL | Access | Notes |
|---|---|---|---|
| GET | `/staff/stats?date=YYYY-MM-DD` | staff | `{ stats: { total, waiting, checkedIn, completed, cancelled } }` |
| GET | `/staff/appointments?date=YYYY-MM-DD` | staff | The daily queue, earliest first |
| PATCH | `/staff/appointments/:id/status` | staff | Body: `status` (Waiting, Checked In, Completed, Cancelled) |
| PATCH | `/staff/appointments/:id/notes` | staff | Body: `medicalNotes` (max 5000 characters) |
| GET | `/staff/patients/:id` | staff | `{ patient, appointments }` |

### AI

| Method | URL | Access | Notes |
|---|---|---|---|
| POST | `/ai/summary/:appointmentId` | staff | Body: `medicalNotes`. Saves the notes, asks Gemini, saves and returns the summary. Call it again to regenerate. |

Status codes used: 200 OK, 201 Created, 400 bad input, 401 not logged in, 403 not allowed, 404 not found, 409 conflict (slot taken), 429 AI busy, 500 server error, 502 AI service problem.

## AI summary notes

- Calls go from the backend to Gemini. The key never reaches the browser.
- The system instructions tell the model to summarize only: no diagnosis, no treatment advice.
- If Gemini fails, the notes are still saved and the staff sees a clear message.
- We use the `generateContent` method of the SDK. Google now recommends its newer Interactions API for new projects, but `generateContent` is still fully supported. It was chosen because it is simpler to explain and stateless (nothing is stored on Google's side by the API for later turns).
- Free API tiers may use submitted text to improve Google's products, which is one more reason to use dummy data only.

## Testing

Start the backend (with seed data), then in `server`:

```bash
npm run test:api       # ~45 checks across auth, doctors, booking, staff, notes, AI
npm run test:booking   # simultaneous bookings: exactly 1 must succeed
```

Each run creates a few dummy "Test Patient" users and appointments. You can delete them in MongoDB Compass.

### Manual checklist (browser)

1. Register a patient: validation errors appear for bad input, success lands on the patient dashboard.
2. Book an appointment: doctor, date, slot, confirm. A success message appears.
3. Open a second browser (or private window), log in as another patient, and try the same slot: it shows as taken.
4. My Appointments shows the booking under Upcoming; the empty states show when there is nothing.
5. Log out. Log in as staff. Pick the booking date: the stats and queue show the appointment.
6. Change the status in the dropdown: the cards update.
7. Open "Notes & AI", type dummy notes, press Generate. A summary appears. Press Regenerate.
8. As a patient, open `/staff` by typing the address: you are sent back to the patient dashboard.
9. Resize the browser to phone width: the navbar becomes a menu and the queue becomes cards.

## Deployment

Order: database, then backend, then frontend, then connect them.

### 1. MongoDB Atlas (database)

1. Create a free cluster and a database user (remember the password).
2. Network Access: allow `0.0.0.0/0` (Render's addresses are not fixed).
3. Copy the connection string, replace `<password>`, and add the database name before the `?`:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/clinic-app?retryWrites=true&w=majority`

### 2. Push the code to GitHub

Check that `.env` files are not in the commit (`.gitignore` already excludes them).

### 3. Backend on Render

1. New, then Web Service, then pick your GitHub repo.
2. **Root Directory:** `server`
3. **Build Command:** `npm install`
4. **Start Command:** `npm start`
5. **Environment variables:** `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and `CLIENT_URL` (you will fill this in step 5; use `http://localhost:5173` for now). Render provides `PORT` itself.
6. Optional: set the health check path to `/api/health`.
7. After deploying, open `https://YOUR-SERVICE.onrender.com/api/health`. You should see the "running" message.

Free Render services go to sleep when idle, so the first request after a pause can take a while.

### 4. Add the demo data to the live database

On your computer, put the **Atlas** connection string in `server/.env` as `MONGO_URI`, run `npm run seed` once, then change `.env` back if you want to keep using a local database.

### 5. Frontend on Vercel

1. Add New Project, then pick the same repo.
2. **Root Directory:** `client` (Vercel detects Vite).
3. **Environment variable:** `VITE_API_URL` = `https://YOUR-SERVICE.onrender.com/api`
4. Deploy. `client/vercel.json` makes page refreshes work with React Router.

Vite reads `VITE_API_URL` while building, so if you change it later you must redeploy.

### 6. Connect them

In Render, set `CLIENT_URL` to your Vercel address (for example `https://clinic-app.vercel.app`, no trailing slash, several addresses can be separated by commas). Render restarts the service. Then open the Vercel site and log in.

## Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| "Cannot connect to the server" in the browser | Backend not running, or `VITE_API_URL` is wrong |
| CORS error in the browser console | `CLIENT_URL` on the server does not exactly match the frontend address (check `http` vs `https` and the port) |
| `MongoDB connection failed` | Wrong `MONGO_URI`, wrong password, or Atlas Network Access blocks you |
| Server stops with "Could not build the appointment index" | Old duplicate bookings exist; delete the duplicates in Compass and restart |
| AI says "model was not found" | Change `GEMINI_MODEL` in `server/.env` to a current model name |
| AI says "API key" problem | `GEMINI_API_KEY` is missing or wrong in `server/.env` |
| Refreshing a page on Vercel gives 404 | Make sure `client/vercel.json` is deployed |
| Logged out unexpectedly | The login token lasts 7 days, then you must log in again |

## Future improvements

- Let cancelled appointments free their slot (partial unique index)
- Let patients cancel their own appointments
- Block slots earlier today that have already passed
- Email or SMS reminders
- Store the login token in an httpOnly cookie
