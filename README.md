# API Gateway & Authentication Kit

**A NestJS starter architecture for centralized API routing, identity management and role-based authorization across backend services.**

Authentication, user management and client-facing request handling are separated into three independently organized services. The gateway establishes a consistent entry point; the authentication service owns credential validation and token issuance, while the user service manages account operations and resource-level access.

## Key Capabilities

- **API Gateway:** REST forwarding, JWT verification on protected routes, request logging and rate limiting.
- **Authentication:** email/password registration and login, bcrypt password hashing, access and refresh token issuance.
- **Session lifecycle:** persisted refresh tokens, refresh-token rotation and Redis-backed logout token records.
- **Authorization:** JWT guards, ADMIN-only user listing and self-or-admin account lookup.
- **Identity integration:** Google OAuth strategy and callback in the authentication service.
- **Infrastructure:** PostgreSQL and Redis provisioned through Docker Compose; Swagger documentation across all three services.

## High-Level Design (HLD)

```mermaid
%%{init: {"theme":"neutral"}}%%
flowchart TB
    C["Client / API consumer"]
    subgraph Edge["Ingress boundary"]
        G["API Gateway :3000<br/>Helmet · Throttling · Logging · JWT middleware"]
        P["ProxyService / Axios"]
        G --> P
    end
    subgraph Services["Application services"]
        A["Auth Service :3001<br/>Credentials · JWT issuance · Refresh lifecycle"]
        U["User Service :3002<br/>Profiles · Account state · Role checks"]
    end
    subgraph Data["Shared development infrastructure"]
        DB[("PostgreSQL<br/>users · refresh_tokens")]
        R[("Redis<br/>Access-token logout records")]
    end
    C -->|"REST / JSON"| G
    P -->|"/auth/*"| A
    P -->|"/users/*"| U
    A --> DB
    A --> R
    U --> DB
    A -->|"OAuth strategy"| Google["Google Identity"]
```

| Service | Responsibility |
|---|---|
| API Gateway | Central ingress, middleware, authentication checks and downstream HTTP proxying |
| Auth Service | User registration, credential verification, token creation and refresh orchestration |
| User Service | Profile access, profile updates, account deactivation and role/ownership checks |

The gateway does not own identity records. Both backend services access a shared PostgreSQL user model in the development topology, and the authentication service owns refresh-token persistence.

## Low-Level Design (LLD)

```mermaid
%%{init: {"theme":"neutral"}}%%
classDiagram
    class AuthMiddleware {
        +use(req, res, next)
    }
    class ProxyService {
        +forward(serviceUrl, path, method, body, headers)
    }
    class AuthController
    class AuthService {
        +register(dto)
        +login(dto)
        +logout(token)
        +refreshToken(token)
        +googleLogin(user)
        -generateTokens(userId, email, role)
    }
    class IdentityUsersService {
        +create(name, email, password)
        +findByEmail(email)
        +saveRefreshToken(userId, token, expiresAt)
        +revokeRefreshToken(token)
    }
    class UsersController
    class ProfileUsersService {
        +getProfile(userId)
        +updateProfile(userId, dto)
        +deleteAccount(userId)
        +findAll()
        +findOne(id, requestingUser)
    }
    class JwtService
    class ConfigService
    class UserRepository
    class RefreshTokenRepository
    class RolesGuard
    class JwtAuthGuard
    class GoogleStrategy
    AuthMiddleware --> ConfigService
    ProxyService --> ConfigService
    AuthController --> AuthService
    AuthService --> IdentityUsersService
    AuthService --> JwtService
    AuthService --> ConfigService
    IdentityUsersService --> UserRepository
    IdentityUsersService --> RefreshTokenRepository
    GoogleStrategy --> IdentityUsersService
    UsersController --> ProfileUsersService
    UsersController ..> JwtAuthGuard
    UsersController ..> RolesGuard
    ProfileUsersService --> UserRepository
```

IdentityUsersService and ProfileUsersService denote the distinct UsersService classes in the authentication and user applications. Repository nodes represent TypeORM injection tokens, not custom repository implementations.

**Module composition:** AuthModule imports UsersModule, PassportModule, ConfigModule and JwtModule; UsersModule registers the User and RefreshToken repositories. The user application's UsersModule registers its own User repository and JWT strategy. Gateway ProxyModule registers both proxy controllers and attaches authentication and logging middleware.

Source: [gateway module](api-gateway/src/proxy/proxy.module.ts) · [auth module](auth-service/src/auth/auth.module.ts) · [user module](user-service/src/users/users.module.ts).

## Authentication & Authorization Workflows

### Credential login and protected resource access

```mermaid
%%{init: {"theme":"neutral"}}%%
sequenceDiagram
    autonumber
    actor C as Client
    participant G as Gateway
    participant A as Auth Service
    participant DB as PostgreSQL
    participant U as User Service
    C->>G: POST /auth/login
    G->>A: Forward credentials
    A->>DB: Find account by email
    A->>A: Compare password with bcrypt hash
    alt Invalid credentials
        A-->>G: 401 Unauthorized
        G-->>C: Authentication failed
    else Valid credentials
        A->>A: Sign access and refresh JWTs
        A->>DB: Persist refresh token and expiry
        A-->>G: User summary + token pair
        G-->>C: Login response
    end
    C->>G: GET /users/profile + Bearer access token
    G->>G: Verify JWT signature and expiry
    G->>U: Forward Authorization header
    U->>U: Passport JWT validation
    U->>DB: Resolve user identity and profile
    DB-->>U: Selected profile fields
    U-->>G: Profile response
    G-->>C: Return result
```

Registration creates a user with a bcrypt hash (cost factor 10) and issues the same token pair. Protected user routes validate identity at both the gateway and downstream service. ADMIN authorization is enforced for user listing; lookup by ID checks self-or-admin ownership.

### Refresh-token lifecycle

```mermaid
%%{init: {"theme":"neutral"}}%%
sequenceDiagram
    autonumber
    actor C as Client
    participant G as Gateway
    participant A as Auth Service
    participant DB as PostgreSQL
    C->>G: POST /auth/refresh
    G->>A: Forward refresh token
    A->>DB: Find non-revoked token and expiry
    alt Missing or expired record
        A-->>G: 401 Unauthorized
        G-->>C: Refresh rejected
    else Valid persisted record
        A->>DB: Resolve user
        A->>DB: Mark old refresh record revoked
        A->>A: Generate new access/refresh pair
        A->>DB: Persist new refresh token
        A-->>G: New token pair
        G-->>C: Refresh response
    end
```

Access and refresh JWTs use separately configured signing secrets and lifetimes. Refresh-token record expiry is set to seven days. The logout handler records an access-token blacklist entry in Redis with TTL derived from the token's remaining lifetime. End-to-end enforcement of revocation is covered in the hardening notes below.

## Data Model

```mermaid
%%{init: {"theme":"neutral"}}%%
erDiagram
    USERS ||--o{ REFRESH_TOKENS : owns
    USERS {
        uuid id PK
        string email UK
        string password
        string name
        enum role
        boolean isActive
        string googleId
        string avatar
        timestamp createdAt
        timestamp updatedAt
    }
    REFRESH_TOKENS {
        uuid id PK
        string token
        string userId
        timestamp expiresAt
        boolean isRevoked
        timestamp createdAt
    }
```

The refresh-token entity also declares a ManyToOne user relation with cascade deletion, using a separate user_id join column. The user service's account deletion method marks isActive false rather than physically deleting the account. Redis stores short-lived logout records and does not replace PostgreSQL as the identity store.

## API Contracts

Gateway base URL: http://localhost:3000. Protected routes expect an Authorization: Bearer header.

| Method | Route | Access |
|---|---|---|
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| POST | /auth/refresh | Refresh token in body |
| POST | /auth/logout | Authenticated |
| GET | /auth/me | Authenticated |
| GET | /users/profile | Authenticated |
| PUT | /users/profile | Authenticated |
| DELETE | /users/account | Authenticated |
| GET | /users | ADMIN |
| GET | /users/:id | Self or ADMIN |
| GET | /health | Public |

The Google OAuth entry point and callback are exposed directly by the Auth Service on port 3001.

**Example:** registration request body to POST /auth/register (synthetic data; use a unique local password):

```json
{
  "name": "Demo User",
  "email": "demo@example.test",
  "password": "<local-password>"
}
```

A successful registration/login response includes message, a user summary, accessToken and refreshToken. A refresh request accepts a JSON object containing refreshToken.

## Security & Request Handling

| Control | Implementation |
|---|---|
| JWT verification | Gateway authentication middleware and downstream Passport JWT strategies |
| Password storage | bcrypt hashing with cost factor 10 |
| Access control | JwtAuthGuard, RolesGuard and resource ownership checks |
| Rate limiting | Gateway and User Service: 10 requests/second and 100 requests/minute |
| Request validation | NestJS ValidationPipe with whitelisting, transformation and rejection of non-whitelisted fields |
| HTTP headers | Helmet with content security policy disabled for the demo API setup |
| Observability | Gateway logs request method, route, HTTP status, duration and client IP |
| Error handling | Downstream HTTP error propagation; service unavailability maps to 503 |

**Architectural decisions:** separate gateway routing from identity management; keep role and resource authorization close to the user service; persist refresh-token state to support lifecycle management independently of JWT signature verification.

## Deployment & Quick Start

| Component | Local port |
|---|---:|
| API Gateway | 3000 |
| Auth Service | 3001 |
| User Service | 3002 |
| PostgreSQL | 5432 |
| Redis | 6379 |

Docker Compose provisions PostgreSQL and Redis with named volumes. The three NestJS services run as local Node.js processes through root npm scripts.

```bash
git clone https://github.com/rupalitaneja-3009/api-gateway-auth-kit.git
cd api-gateway-auth-kit
docker compose up -d
npm install
npm run install:all
```

Create local .env files in each service before starting. Use the same strong access-token JWT_SECRET across all three services and a separate JWT_REFRESH_SECRET for the authentication service. Configure the following variables according to the local Compose setup:

| Service | Configuration |
|---|---|
| Gateway | PORT, AUTH_SERVICE_URL, USER_SERVICE_URL, JWT_SECRET |
| Auth | PORT, DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_NAME, REDIS_HOST, REDIS_PORT, JWT_SECRET, JWT_EXPIRES_IN, JWT_REFRESH_SECRET, JWT_REFRESH_EXPIRES_IN, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL |
| User | PORT, DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_NAME, JWT_SECRET |

Use local service URLs http://localhost:3001 and http://localhost:3002. Configure valid Google OAuth application credentials and callback when initializing the registered Google strategy. Keep local credentials out of version control.

```bash
npm run start:all
curl http://localhost:3000/health
```

Swagger: [Gateway](http://localhost:3000/api/docs) · [Auth](http://localhost:3001/api/docs) · [User](http://localhost:3002/api/docs).

## Production Hardening

This repository is an architectural starter kit rather than a production identity provider. Before external deployment, the next priorities are:

- Complete revocation enforcement across protected paths, ensure logout revokes the correct refresh session and verify active account status.
- Store refresh tokens securely, use atomic rotation with replay detection, and return explicit user response projections without credential fields.
- Restrict CORS, replace development credentials, introduce managed secrets, TLS and database migrations.
- Add centralized rate-limit storage, dependency-aware readiness, request timeouts and automated delivery.

No production security certification or measured performance claims are made.

## Tech Stack

**NestJS · TypeScript · PostgreSQL · TypeORM · Redis · JWT · Passport.js · bcrypt · Axios · Swagger · Docker Compose**

## Author

**Rupali Taneja** — Backend Engineer  
[GitHub](https://github.com/rupalitaneja-3009) · [LinkedIn](https://www.linkedin.com/in/rupali-taneja3009/)
