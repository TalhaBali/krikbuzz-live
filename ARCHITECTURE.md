# 🏏 Krikbuzz Live – System Architecture

## 1. Project Overview

Krikbuzz Live is a full-stack real-time cricket platform that provides match updates, ball-by-ball information, fan interaction, predictions, leaderboards, and AI-powered match insights.

The system follows a frontend-backend architecture with PostgreSQL as its primary database and Socket.IO for real-time communication.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | NestJS, Node.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Real-time Communication | Socket.IO |
| AI Integration | Google Gemini |
| Cricket Data | CricketData API |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Database Hosting | Neon |

## 3. High-Level Architecture

```text
                  USER / BROWSER
                        |
                        v
               NEXT.JS FRONTEND
                   (Vercel)
                        |
              HTTP REST API
                + Socket.IO
                        |
                        v
                 NESTJS BACKEND
                    (Render)
                        |
          +-------------+-------------+
          |             |             |
          v             v             v
       AUTH MODULE  MATCH MODULE   CHAT MODULE
          |             |             |
          +-------------+-------------+
                        |
                        v
                  PRISMA ORM
                        |
                        v
                 POSTGRESQL DB
                     (Neon)
                        |
          +-------------+-------------+
          |                           |
          v                           v
     CRICKETDATA API              GEMINI AI
     External Scores              AI Insights
```

## 4. Frontend Architecture

**Technology:** Next.js, React, TypeScript, Tailwind CSS.

The frontend provides the user interface and communicates with the NestJS backend.

### Main Responsibilities

- Display live, upcoming, and completed matches.
- Show match details and scoreboards.
- Display ball-by-ball match updates.
- Provide user registration and login.
- Support match-based chat.
- Allow users to submit predictions.
- Display prediction leaderboards.
- Provide AI-powered Ask Match functionality.

### API Communication

The frontend uses REST APIs for regular data operations and Socket.IO Client for real-time updates.

The backend URL is configured through the `NEXT_PUBLIC_API_URL` environment variable.

## 5. Backend Architecture

**Technology:** NestJS, Node.js, TypeScript.

The backend manages business logic, authentication, database operations, and external integrations.

### Main Modules

**Authentication Module**
- User registration.
- User login.
- JWT-based authentication.

**Matches Module**
- Match listing and details.
- Match status management.
- Ball-by-ball records.
- Demo match simulation.

**Chat Module**
- Match-based chat.
- Message handling.
- Ask Match integration.

**Predictions Module**
- Over-based predictions.
- Prediction processing.
- Leaderboard functionality.

**Cricket Module**
- External cricket data integration.
- Current match information.
- Match details retrieval.

**AI Module**
- Gemini API integration.
- AI-powered cricket questions.
- Match context-based responses.

## 6. Database Architecture

**Database:** PostgreSQL  
**ORM:** Prisma

The database stores application data and maintains relationships between users, matches, balls, chats, and predictions.

### Main Database Models

| Model | Purpose |
|---|---|
| User | Stores user account information |
| Match | Stores cricket match information |
| Ball | Stores ball-by-ball records |
| ChatMessage | Stores match chat messages |
| Prediction | Stores user predictions |

### Relationships

- A Match can contain multiple Ball records.
- A Match can have multiple ChatMessage records.
- A User can send multiple ChatMessage records.
- A User can create multiple Prediction records.
- A Match can have multiple Prediction records.

Prisma ORM handles database queries, relationships, and migrations.

## 7. Real-Time Communication

**Technology:** Socket.IO

Socket.IO enables real-time communication between the frontend and backend.

### Main Use Cases

- Live ball updates.
- Match feed synchronization.
- Real-time match chat.
- Updates without manually refreshing the page.

The backend broadcasts match events to connected clients through WebSocket connections.

## 8. External Integrations

### CricketData API

Used to retrieve external cricket information, including:
- Current matches.
- Match details.
- Available score information.

### Google Gemini AI

Used to provide:
- AI-powered cricket question answering.
- Match-related insights.
- Context-aware responses.

## 9. Deployment Architecture

The application is deployed using separate hosting services.

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| PostgreSQL Database | Neon |
| Source Code | GitHub |

### Production Request Flow

1. Users access the frontend through Vercel.
2. The frontend sends API requests to the Render backend.
3. NestJS processes requests and communicates with PostgreSQL through Prisma.
4. Socket.IO handles real-time communication.
5. External integrations provide cricket data and AI responses.

Environment variables manage database credentials, API keys, JWT secrets, and production API URLs.

## 10. Security Considerations

- JWT-based user authentication.
- Password hashing.
- Environment-based secret management.
- CORS configuration for approved frontend origins.
- Database credentials are not stored in source code.
- API keys are kept outside the public frontend.

## 11. Future Enhancements

- Detailed batting and bowling scorecards.
- Player profiles and statistics.
- Improved live cricket data synchronization.
- Enhanced AI match analytics.
- Push notifications.
- Better real-time scalability.
- Additional fan engagement features.

---

**Project:** Krikbuzz Live  
**Developer:** Talha Mohammed Anwar Bali  
**Repository:** https://github.com/TalhaBali/krikbuzz-live