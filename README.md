<div align="center">

# MacroMeal

**Meals, worked out to the gram.**

A nutrition planner that works backwards from your calorie and macro targets: it searches real food
combinations, scores how closely each one fits, and portions a plate that hits your numbers.

**[Live site → macro-meal-planner-one.vercel.app](https://macro-meal-planner-one.vercel.app/)**

[Open the app](https://macro-meal-planner-one.vercel.app/app) ·
[API health](https://macro-meal-planner-qr3t.onrender.com/api/health) ·
[Repository](https://github.com/Coder-Akash77/macro-meal-planner)

![React](https://img.shields.io/badge/React_18-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite_6-646CFF?style=flat-square&logo=vite&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-000000?style=flat-square&logo=threedotjs&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-0AE448?style=flat-square&logo=greensock&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js_20-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB_Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)

</div>

---

## Contents

- [Overview](#overview)
- [Live deployment](#live-deployment)
- [Screenshots](#screenshots)
- [Features](#features)
- [How the meal search works](#how-the-meal-search-works)
- [Project structure](#project-structure): what lives in **CE1**, **CE2** and **FE**
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [API reference](#api-reference)
- [Deployment](#deployment)
- [Data storage](#data-storage)
- [Limitations](#limitations)
- [Authors](#authors)

---

## Overview

Most calorie calculators stop at a number. MacroMeal takes the next step: given a target of calories,
protein, carbs, fat and fibre, it searches a 192-item food catalogue for combinations that land on that
target, then ranks them by how close they get.

That turns nutrition planning into a search problem: generate candidate meals, portion them, score each
one against the target vector, and keep the best. The landing page walks through that process in 3D, using
the same engine the app runs.

---

## Live deployment

| Part | Hosted on | URL |
|---|---|---|
| Frontend (`FE/`) | Vercel | https://macro-meal-planner-one.vercel.app |
| App and login | Vercel | https://macro-meal-planner-one.vercel.app/app |
| Backend API (`CE2/`) | Render | https://macro-meal-planner-qr3t.onrender.com |
| API health check | Render | https://macro-meal-planner-qr3t.onrender.com/api/health |

> The backend runs on Render's free plan, so the first request after a quiet period can take 30–60 seconds
> while the service wakes up.

**Demo admin login** (client-side demo workspace, no backend needed):

```text
Username: admin
Password: admin123
```

Regular users register with an email and password; those accounts, favourites and daily logs are stored in
MongoDB through the API.

---

## Screenshots

### Landing page: a 3D, scroll-driven walkthrough

The landing page tells the story of one meal. Every number on it is computed live in the browser by the
real planner engine.

<p align="center"><img src="screenshots/landing-hero.png" alt="Landing page hero with a 3D plate and floating ingredients" width="900"/></p>

| Your targets | The search |
|---|---|
| <img src="screenshots/landing-targets.png" alt="Interactive targets with a macro ring around the plate" width="440"/> | <img src="screenshots/landing-search.png" alt="Search chapter showing the match score climbing" width="440"/> |
| Drag your weight and pick a goal; the ring around the plate shows where one meal's calories come from. | Scroll through real ranked combinations while the score climbs to the best match. |

| The plate | The pantry |
|---|---|
| <img src="screenshots/landing-plate.png" alt="Final plate with gram labels and target table" width="440"/> | <img src="screenshots/landing-pantry.png" alt="192 foods as a 3D bar chart by category" width="440"/> |
| The winning meal, labelled in grams, against your per-meal targets. | All 192 foods drop into a 3D bar chart; hover a block to read its values. |

### The app

| Login | Today |
|---|---|
| <img src="screenshots/login.png" alt="Login page with 3D plate" width="440"/> | <img src="screenshots/home.png" alt="Today dashboard with progress against daily targets" width="440"/> |

| Calculator | Planner with live 3D preview |
|---|---|
| <img src="screenshots/calorie-calculator.png" alt="Calorie calculator" width="440"/> | <img src="screenshots/meal-planner.png" alt="Meal planner with 3D plate preview" width="440"/> |

| Food database | Mobile |
|---|---|
| <img src="screenshots/food-database.png" alt="Food database table with filters" width="440"/> | <img src="screenshots/mobile-landing.png" alt="Landing page on a phone" width="220"/> |

---

## Features

| Feature | What it does |
|---|---|
| **Calorie calculator** | Turns height, weight, activity, goal and meals per day into daily calories, protein, carbs, fat and fibre, plus a per-meal split and a suggested day of meals. |
| **Meal planner** | Finds the five best food combinations for one meal's target. Each meal can be edited (swap foods, change grams, add or remove items), and a 3D plate preview rebuilds as you edit. |
| **Today dashboard** | Shows what you've logged today against your daily targets. |
| **Food database** | 192 foods with per-100 g values from USDA FoodData Central; search plus diet and category filters. |
| **Favourites and daily log** | Save meals and log what you eat; stored per user in MongoDB. |
| **Accounts** | Registration and login with hashed passwords and JWT-protected API routes. |
| **Admin workspace** | Add or remove foods (stored locally) and restore the original catalogue. |
| **3D landing page** | Scroll-driven three.js scene, choreographed with GSAP, that runs the real engine live. |
| **Accessibility** | Keyboard-usable controls, visible focus states, and a reduced-motion mode that turns off smooth scrolling and idle animation. |

---

## How the meal search works

The engine lives in `FE/src/nutrition.js` and `FE/src/suggestions.js` and runs entirely in the browser
(about 30 ms per search).

```
Daily targets (calculator)  ──►  per-meal target: kcal, protein, carbs, fat, fibre
                                        │
                                        ▼
       Candidates: protein × carb × fat × vegetable × fibre source
       (first 7 proteins, 5 carbs, 4 fats, 4 vegetables, 3 highest-fibre foods,
        after the diet filter; duplicate combinations removed)
                                        │
                                        ▼
       Portion each food at a typical serving, then scale the whole meal toward
       the calorie target (0.5×–2.5×, rounded to 5 g steps)
                                        │
                                        ▼
       Score = 100 × (1 − weighted relative error)
       weights: protein 25% · carbs 25% · fat 20% · calories 15% · fibre 15%
                                        │
                                        ▼
       Rank best first; for a multi-meal day, penalise repeated foods so the
       meals don't all share one protein
```

- Calories are computed from macros (4 kcal/g protein and carbs, 9 kcal/g fat, 2 kcal/g fibre).
- Fibre is estimated by food type, because the catalogue does not include fibre values.
- In the planner, a nutrient counts as "on target" within ±5% for calories and ±10% for macros.

> These figures are estimates for planning, not medical advice.

---

## Project structure

The repository holds three stages of the project side by side.

| Folder | What it is | Role today |
|---|---|---|
| **`CE1/`** | **First complete version.** Vanilla HTML/CSS/JavaScript frontend plus the original Express + MongoDB backend, preserved from commit `e592b3f` (the last commit before the move to React). | Reference and coursework evaluation; runs on its own. |
| **`CE2/`** | **The backend as a standalone API.** CE1's backend reorganised into an API-only Express service (no frontend files), with stricter date validation for daily logs, an immutable meal owner, CORS for the Vercel frontend and Render health checks. | **Live backend** on Render. |
| **`FE/`** | **The current frontend.** React 18 + Vite rewrite of the app, with a 3D scroll-driven landing page (three.js, GSAP, Lenis, anime.js) and a redesigned workspace. | **Live frontend** on Vercel. |

```text
macro-meal-planner/
├── README.md
├── render.yaml                  # Render blueprint for the CE2 backend service
├── screenshots/                 # Images used in this README
│
├── CE1/                         # Stage 1: vanilla JS app + original backend (snapshot of e592b3f)
│   ├── frontend/
│   │   ├── index.html           # Landing page
│   │   ├── app.html             # Login + workspace (single page, tab navigation)
│   │   ├── landing.css, style.css
│   │   ├── data/foods.json      # Food catalogue
│   │   ├── assets/              # Logo and original screenshots
│   │   └── scripts/
│   │       ├── app-init.js, app-core.js, navigation.js, config.js
│   │       ├── auth.js              # Login / register against the API
│   │       ├── calorie-calculator.js
│   │       ├── nutrition.js         # Nutrition maths and match scoring
│   │       ├── meal-planner.js, meal-planner-events.js
│   │       ├── food-data.js, food-database.js
│   │       ├── meal-tracking.js     # Favourites and daily log
│   │       └── admin.js             # Admin food management
│   └── backend/                 # Original Express API (same layout as CE2 below)
│
├── CE2/                         # Stage 2: standalone Express API (deployed)
│   ├── server.js                # App setup, MongoDB connection, health/status routes
│   ├── routes/                  # auth, meals, favorites, daily-logs, foods
│   ├── controllers/             # Request handlers for each route group
│   ├── models/                  # Mongoose schemas: User, Meal, Favorite, LoggedMeal
│   ├── middleware/
│   │   ├── authMiddleware.js    # JWT verification
│   │   └── corsOptions.js       # Allowed frontend origins
│   ├── services/usdaService.js  # USDA FoodData Central search
│   ├── test/                    # node:test suites (auth, CORS, DB availability)
│   ├── .env.example
│   └── package.json
│
└── FE/                          # Stage 3: React + Vite frontend (deployed)
    ├── index.html
    ├── vite.config.js
    ├── vercel.json              # SPA rewrites (asset requests excluded)
    ├── data/foods.json          # 192-food catalogue used by the planner
    ├── public/assets/           # Logo and static images
    └── src/
        ├── main.jsx             # Entry: fonts + design tokens
        ├── App.jsx              # Chooses the landing page or the app by URL (/ vs /app)
        ├── theme.css            # Shared colours, type and spacing
        ├── ui.jsx               # Shared UI: count-up numbers, segmented controls, 3D plate panel
        │
        ├── LandingPage.jsx      # Scroll-driven landing page (GSAP timeline, Lenis, anime.js)
        ├── landing/
        │   ├── world.js         # three.js scene: plate, macro dial, pantry chart, camera rig
        │   ├── food3d.js        # Procedural 3D models for every food in the catalogue
        │   └── landing.css
        │
        ├── Workspace.jsx        # App shell: session, tabs, toast messages
        ├── app.css              # App styles
        ├── Login.jsx            # Login / register / demo admin, with 3D plate
        ├── Home.jsx             # "Today": progress against daily targets
        ├── Calculator.jsx       # Daily targets and a suggested day of meals
        ├── Planner.jsx          # Ranked meals, editing, live 3D preview
        ├── FoodDatabase.jsx     # Food table, filters, admin add/remove
        ├── Meals.jsx            # Totals, progress bars, favourites and log lists
        │
        ├── nutrition.js         # Targets, nutrition maths, scoring, diversity selection
        ├── suggestions.js       # Candidate generation and ranking
        ├── storage.js           # API client and localStorage helpers
        └── useTracking.js       # Favourites and daily log (API, or localStorage for admin)
```

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend (FE) | React 18, Vite 6 |
| 3D and motion | three.js, GSAP + ScrollTrigger, Lenis (smooth scroll), anime.js |
| Typography | Young Serif, Familjen Grotesk, JetBrains Mono (self-hosted via Fontsource) |
| Frontend (CE1) | HTML5, CSS3, vanilla JavaScript |
| Backend (CE2) | Node.js 20+, Express 4, Mongoose 8 |
| Database | MongoDB Atlas |
| Auth | bcryptjs password hashing, JSON Web Tokens |
| Food data | USDA FoodData Central (bundled catalogue + optional search endpoint) |
| Hosting | Vercel (frontend), Render (backend) |

---

## Getting started

### Prerequisites

- **Node.js 20 or newer** and npm
- A **MongoDB Atlas** connection string (needed for accounts, favourites and logs)
- Optional: a free **USDA FoodData Central API key**, for the `/api/foods/search` endpoint

### 1. Clone

```bash
git clone https://github.com/Coder-Akash77/macro-meal-planner.git
cd macro-meal-planner
```

### 2. Run the backend (CE2)

```bash
cd CE2
npm install
cp .env.example .env        # on Windows: copy .env.example .env
```

Fill in `CE2/.env` (never commit this file):

```env
PORT=5000
FRONTEND_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/macromeal?retryWrites=true&w=majority
JWT_SECRET=a_long_random_string
USDA_API_KEY=your_usda_key            # optional
```

```bash
npm run dev       # development, restarts on change (nodemon)
# or
npm start         # plain node
```

Check it's up: http://localhost:5000/api/health and http://localhost:5000/api/db/status.

Run the backend tests:

```bash
npm test
```

### 3. Run the frontend (FE)

In a second terminal:

```bash
cd FE
npm install
npm run dev
```

- Landing page: http://localhost:5173/
- App and login: http://localhost:5173/app

On `localhost` the frontend calls the API at `http://127.0.0.1:5000`. Anywhere else it uses the deployed
Render API, unless you set `VITE_API_BASE_URL` (the backend origin, without `/api`) before building.

Other scripts:

```bash
npm run build     # production build into FE/dist
npm run preview   # serve the production build locally
```

> Use `npm run dev`, not VS Code Live Server: the React entry point has to be compiled by Vite.

### 4. Run CE1 (optional, the original version)

```bash
cd CE1/backend
npm ci
cp .env.example .env      # same variables as CE2
npm start                 # API on port 5000

# in another terminal
cd CE1/frontend
python -m http.server 5500
```

Open http://localhost:5500/. CE1 and CE2 both use port 5000, so run one backend at a time.

### 5. Try the main flow

1. Open `/app`, choose **Create an account**, register, then log in.
2. **Calculator:** enter your details and press **Calculate**, then **Plan meals with these targets**.
3. **Planner:** press **Find meals**, hover the cards to see each plate in 3D, edit one, then **Log meal**
   and **Save favourite**.
4. **Today** shows your logged total against your targets; **Favourites** and **Log** list what you saved.
5. Refresh the page: favourites and logs reload from MongoDB.

---

## API reference

Base URL: `http://localhost:5000` locally, `https://macro-meal-planner-qr3t.onrender.com` in production.
Protected routes need `Authorization: Bearer <token>` from login.

| Endpoint | Methods | Access |
|---|---|---|
| `/`, `/api/health`, `/api/db/status` | GET | Public |
| `/api/auth/register`, `/api/auth/login` | POST | Public |
| `/api/auth/me` | GET | Bearer token |
| `/api/foods/search?q=rice` | GET | Public; needs `USDA_API_KEY` on the server |
| `/api/meals` | GET, POST | Bearer token |
| `/api/meals/:id` | GET, PUT, DELETE | Meal owner |
| `/api/favorites` | GET, POST | Bearer token |
| `/api/favorites/:id` | DELETE | Favourite owner |
| `/api/daily-logs` | GET (`?date=YYYY-MM-DD`), POST | Bearer token |
| `/api/daily-logs/:id` | DELETE | Log owner |

---

## Deployment

### Frontend on Vercel

| Setting | Value |
|---|---|
| Root directory | `FE` |
| Framework preset | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Environment (optional) | `VITE_API_BASE_URL=https://your-backend.onrender.com` |

`FE/vercel.json` rewrites page routes such as `/app` to `index.html` but leaves `/assets/*` alone, so a
missing file returns a real 404 instead of HTML. Pushing to `main` redeploys automatically.

> **Note for contributors:** `App.jsx` loads the landing page and the app through two separate `lazy()`
> imports. Keep them separate: with a single `cond ? import(a) : import(b)`, Vite's production build
> attaches only one page's CSS, and the app renders unstyled after login.

### Backend on Render

`render.yaml` defines the API as a Render Blueprint:

| Setting | Value |
|---|---|
| Root directory | `CE2` |
| Build command | `npm ci --omit=dev` |
| Start command | `npm start` |
| Health check | `/api/health` |
| Environment | `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_ORIGIN` (the Vercel URL), optional `USDA_API_KEY` |

If you deploy the frontend somewhere new, add its origin to `FRONTEND_ORIGIN` (comma-separated values are
allowed) so CORS accepts it.

---

## Data storage

| Where | What |
|---|---|
| `FE/data/foods.json` | Built-in food catalogue (per-100 g values) used by the planner |
| Browser `localStorage` | Login session and token, planner draft, calculator inputs and daily targets, admin's custom and removed foods, admin's demo favourites and logs |
| MongoDB `users` | Registered accounts (passwords hashed with bcrypt) |
| MongoDB `favorites` | Each user's saved meals |
| MongoDB `loggedmeals` | Each user's logged meals, by date |
| MongoDB `meals` | Saved meal documents from the meals CRUD API |

---

## Limitations

- The planner searches the bundled catalogue only; the USDA search endpoint isn't wired into the UI yet.
- The demo admin login is checked in the browser. It's for demonstration, not real security.
- Fibre values are estimated by food type.
- Foods added by an admin are stored in that browser only.
- The project has not had a production security audit.

---

## Authors

**Akash Anand** · **Bhavya Singla** · **Aayush Madan**

Built as a student project exploring frontend engineering, search-and-ranking logic and nutrition planning.

> **Disclaimer:** MacroMeal is for general planning and education. Calorie and macro figures are estimates
> and are not medical or dietary advice.
