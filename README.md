# Login System Setup Guide

## Prerequisites
- Node.js (v14 or higher)
- MySQL Server (v5.7 or higher)
- npm or yarn package manager

## Installation Steps

### 1. Install Dependencies
```bash
npm install
```

### 2. MySQL Setup
- Start your MySQL server
- Update `.env` file with your MySQL credentials:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=login_db
```

### 3. Run the Server
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

The server will run on `http://localhost:5000`

## Database Configuration

The system will automatically create:
- Database: `login_db`
- Table: `users` with fields:
  - id (auto-increment)
  - email (unique)
  - password (hashed)
  - firstName
  - lastName
  - createdAt
  - updatedAt

## API Endpoints

### Register User
**POST** `/api/register`
```json
{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe"
}
```

### Login
**POST** `/api/login`
```json
{
  "email": "user@example.com",
  "password": "password123",
  "rememberMe": true
}
```

Response:
```json
{
  "message": "Login successful",
  "token": "jwt_token_here",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

### Verify Token
**GET** `/api/verify`
Header: `Authorization: Bearer token_here`

### Health Check
**GET** `/api/health`

## File Structure
```
.
├── Home.html           # Login page frontend
├── server.js           # Express server & API routes
├── database.js         # Database connection
├── package.json        # Dependencies
├── .env               # Environment variables
└── README.md          # This file
```

## Security Features
- Password hashing with bcrypt
- JWT token authentication
- CORS protection
- Environment variable protection
- SQL injection prevention (using parameterized queries)

## Frontend Usage

The HTML login form automatically:
- Makes API calls to the backend
- Stores JWT token in localStorage
- Remembers email if "Remember me" is checked
- Redirects on successful login

## Testing

You can test the API using Postman or cURL:

```bash
# Test health
curl http://localhost:5000/api/health

# Register
curl -X POST http://localhost:5000/api/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Login
curl -X POST http://localhost:5000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

## Troubleshooting

**Connection refused error**
- Make sure MySQL server is running
- Check database credentials in `.env`

**Module not found error**
- Run `npm install` again
- Delete `node_modules` folder and reinstall

**CORS errors**
- CORS is enabled for all origins (change in production)
- Modify in `server.js`: `app.use(cors());`

## Production Checklist
- [ ] Change JWT_SECRET in `.env`
- [ ] Use strong database password
- [ ] Enable HTTPS
- [ ] Restrict CORS to specific domains
- [ ] Add rate limiting
- [ ] Add input validation
- [ ] Set NODE_ENV=production
