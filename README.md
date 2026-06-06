# 🏗️ API Gateway + Auth Service — Microservices Starter Kit

A production-ready microservices boilerplate built with **NestJS**, **PostgreSQL**, **Redis**, and **Docker**. Features a central API Gateway, JWT authentication, role-based access control, rate limiting, and security hardening.

## 🏛️ Architecture

Client (Postman / Web App)
        ↓
   API Gateway :3000
   ├── Rate Limiting (100 req/min)
   ├── JWT Verification
   ├── Request Logging
   └── Security Headers (Helmet)
        ↓
   Auth Service :3001        User Service :3002
   ├── Register              ├── Get Profile
   ├── Login                 ├── Update Profile
   ├── Logout                └── Admin Routes
   └── Refresh Token
        ↓
   PostgreSQL + Redis

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | NestJS + TypeScript |
| API Gateway | Custom NestJS + Axios |
| Authentication | JWT + Passport.js |
| Database | PostgreSQL + TypeORM |
| Cache | Redis |
| Security | Helmet + Rate Limiting + bcrypt |
| Containerization | Docker + Docker Compose |
| API Docs | Swagger |

## ✨ Features

- ✅ Microservices Architecture — 3 independent services
- ✅ JWT Authentication — Access + Refresh tokens
- ✅ Token Blacklisting — Redis-based secure logout
- ✅ Role Based Access — USER and ADMIN roles
- ✅ Rate Limiting — 10 req/sec, 100 req/min per IP
- ✅ Security Headers — Helmet.js integration
- ✅ Password Hashing — bcrypt with salt rounds
- ✅ Input Validation — class-validator on all DTOs
- ✅ API Documentation — Swagger on all services
- ✅ Docker Support — One command startup

## 📦 Prerequisites

- Node.js v20+
- Docker Desktop
- npm

## 🛠️ Installation

### 1. Clone the repository
git clone https://github.com/rupalitaneja-3009/api-gateway-auth-kit.git
cd api-gateway-auth-kit

### 2. Install dependencies
npm run install:all

### 3. Start PostgreSQL + Redis
docker-compose up -d

### 4. Start all services
npm run start:all

## 📡 API Endpoints

### Auth Endpoints (via Gateway :3000)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /auth/register | Register new user | ❌ |
| POST | /auth/login | Login with credentials | ❌ |
| POST | /auth/logout | Logout and blacklist token | ✅ |
| POST | /auth/refresh | Refresh access token | ❌ |
| GET | /auth/me | Get current user | ✅ |

### User Endpoints (via Gateway :3000)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | /users/profile | Get own profile | ✅ |
| PUT | /users/profile | Update profile | ✅ |
| DELETE | /users/account | Delete account | ✅ |
| GET | /users | List all users | ✅ Admin |
| GET | /users/:id | Get user by ID | ✅ |

## 📚 Swagger Docs

| Service | URL |
|---------|-----|
| API Gateway | http://localhost:3000/api/docs |
| Auth Service | http://localhost:3001/api/docs |
| User Service | http://localhost:3002/api/docs |

## 🔒 Security Features

| Feature | Implementation |
|---------|---------------|
| Password Hashing | bcrypt (10 salt rounds) |
| JWT Signing | HS256 algorithm |
| Token Blacklisting | Redis with auto-expiry |
| Rate Limiting | 10 req/sec per IP |
| Security Headers | Helmet.js |
| Input Validation | class-validator |
| Role Based Access | USER / ADMIN guards |

## 🐳 Docker Commands

docker-compose up -d       # Start containers
docker-compose down        # Stop containers
docker-compose down -v     # Remove all data

## 👩‍💻 Author

Rupali Taneja — Backend Engineer
- LinkedIn: https://www.linkedin.com/in/rupali-taneja3009/
- GitHub: https://github.com/rupalitaneja-3009