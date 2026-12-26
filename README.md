# TiffinGo – Tiffin Subscription Management System

## Project Overview

TiffinGo is a full-stack web application developed to manage daily tiffin subscriptions. It allows subscribers to register, log in, view available meal plans, subscribe to a plan, and manage their subscriptions.

The system also provides an Admin Dashboard where administrators can manage meal plans and view registered subscribers.

The project is developed using React.js, Node.js, Express.js, and MongoDB.

## Objectives

- Provide an online platform for managing tiffin subscriptions.
- Allow users to register and securely log in.
- Display available tiffin plans.
- Allow subscribers to create and manage subscriptions.
- Allow subscribers to pause and resume their subscriptions.
- Enforce a maximum pause limit of 5 days per calendar month.
- Ensure a subscriber can have only one active or paused subscription at a time.
- Provide administrative access to manage plans and view subscribers.

## Technologies Used

### Frontend
- React.js
- Vite
- JavaScript
- CSS

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- bcryptjs

### Development and Testing Tools
- Visual Studio Code
- MongoDB Atlas
- Postman
- Git and GitHub

## Main Modules

### 1. User Authentication
- User registration
- User login
- Password hashing using bcryptjs
- JWT-based authentication
- Role-based access for subscribers and administrators

### 2. Tiffin Plan Management
- View available plans
- Create new plans (Admin)
- Update existing plans (Admin)
- Delete plans (Admin)
- Activate or deactivate plans (Admin)

### 3. Subscription Management
- Subscribe to a tiffin plan
- View personal subscriptions
- Pause an active subscription
- Resume a paused subscription
- View pause history

### 4. Admin Dashboard
- View registered subscribers
- Search subscriber records
- View subscriber subscription details
- Manage tiffin plans

## Business Rules

1. A subscriber can have only one active or paused subscription at a time.
2. A subscriber can pause only their own subscription.
3. A subscriber can pause a maximum of 5 days per calendar month.
4. Only active subscriptions can be paused.
5. Only paused subscriptions can be resumed.
6. Only administrators can create, update, and delete tiffin plans.
7. A plan that is being used by subscriptions cannot be deleted.

## Database Collections

The project uses MongoDB with the following collections:

| Collection | Purpose |
|---|---|
| subscribers | Stores subscriber and administrator account details |
| plans | Stores tiffin plan information |
| subscriptions | Stores subscription details, status, and pause history |

## Project Folder Structure

```text
tiffin-subscription/
│
├── backend/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── config/
│   ├── server.js
│   ├── .env
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
│
└── README.md
```

## Installation and Execution

### Step 1: Clone the Repository

```bash
git clone https://github.com/nishithamandala09/TiffinGo.git
cd TiffinGo
```

### Step 2: Install Backend Dependencies

```bash
cd backend
npm install
```

### Step 3: Configure Environment Variables

Create a `.env` file inside the backend folder.

```env
PORT=5000
MONGO_URI=YOUR_MONGODB_ATLAS_CONNECTION_STRING
JWT_SECRET=YOUR_SECRET_KEY
```

Replace the placeholder values with your actual configuration. Never upload your `.env` file to GitHub.

### Step 4: Start the Backend

```bash
npm run dev
```

The backend runs on:

`http://localhost:5000`

### Step 5: Install Frontend Dependencies

Open another terminal:

```bash
cd frontend
npm install
```

### Step 6: Start the Frontend

```bash
npm run dev
```

Open the local URL displayed by Vite, usually:

`http://localhost:5173`

## API Routes

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Register a user |
| POST | /api/auth/login | Login |
| GET | /api/plans | View plans |
| POST | /api/plans | Create a plan (Admin) |
| PATCH | /api/plans/:id | Update a plan (Admin) |
| DELETE | /api/plans/:id | Delete a plan (Admin) |
| POST | /api/subscriptions | Create subscription |
| GET | /api/subscriptions/my | View personal subscriptions |
| PATCH | /api/subscriptions/:subscriptionId/pause | Pause subscription |
| PATCH | /api/subscriptions/:subscriptionId/resume | Resume subscription |
| GET | /api/admin/subscribers | View subscribers (Admin) |

## Security Features

- Passwords are hashed before storage.
- JWT tokens are used to authenticate protected requests.
- Middleware checks user authentication and administrator permissions.
- Subscribers can access and manage only their own subscriptions.
- Server-side validation enforces subscription rules.

## Conclusion

TiffinGo provides a digital solution for managing tiffin subscriptions. It combines user authentication, plan management, subscription handling, and administrative features in a single full-stack application.

The project demonstrates the practical application of frontend development, backend API development, database management, authentication, and business-rule implementation.

## Future Enhancements

- Online payment gateway integration.
- Daily meal delivery tracking.
- Email and SMS notifications.
- Subscriber feedback and ratings.
- Monthly revenue and subscription reports.