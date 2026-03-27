<div align="center">

# instagram\_web

**A production-faithful Instagram clone — real-time DMs, stories, feed ranking, and notifications.**

[Features](#features) · [Tech Stack](#tech-stack) · [Getting Started](#getting-started) · [Architecture](#architecture) · [License](#license)

![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?logo=prisma&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

</div>

---

## Features

<details>
<summary><strong>Feed &amp; Posts</strong></summary>

- Multi-image post creation with in-browser crop (`react-easy-crop`)
- Feed ranking: followed-user posts surface above global posts
- Like and comment on any post
- Post detail modal with full comment thread

</details>

<details>
<summary><strong>Stories</strong></summary>

- 24-hour expiring stories per user
- Full-screen story viewer with progress indicator
- Image upload stored server-side

</details>

<details>
<summary><strong>Direct Messaging</strong></summary>

- Real-time chat over Socket.IO (WebSocket + HTTP long-poll fallback)
- Per-message read receipts (`isRead` flag)
- Text and media message types
- Inbox ordered by most recent activity

</details>

<details>
<summary><strong>Social Graph</strong></summary>

- Follow / unfollow users
- Follower and following counts on profile pages
- Username search
- Suggested accounts sidebar

</details>

<details>
<summary><strong>Notifications</strong></summary>

- In-app notifications for likes, comments, and follows
- Unread badge count
- Mark-as-read on open

</details>

<details>
<summary><strong>Auth &amp; Profiles</strong></summary>

- Username/password registration and login (bcrypt hashing)
- Profile pages with post grid and follower stats
- Avatar upload

</details>

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 15](https://nextjs.org) — Pages Router + API Routes, Turbopack dev server |
| Language | [TypeScript 5](https://www.typescriptlang.org) |
| Database | [PostgreSQL 13](https://www.postgresql.org) |
| ORM | [Prisma 5](https://www.prisma.io) |
| Real-time | [Socket.IO 4](https://socket.io) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) |
| State | [Zustand 5](https://zustand-demo.pmnd.rs) |
| Auth | Custom — bcryptjs password hashing |
| Image crop | [react-easy-crop](https://github.com/ValentinH/react-easy-crop) |
| Dev DB | Docker Compose (postgres:13 image) |
| Testing | Jest 30 + ts-jest |

---

## Getting Started

### Prerequisites

- Node.js 18+
- Docker and Docker Compose

### Environment

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://myuser:mypassword@localhost:5432/instagram"
```

> [!NOTE]
> The credentials above match the defaults in `docker-compose.yml`. Change them in both files before deploying to a shared environment.

### Install and run

```bash
# 1. Clone
git clone https://github.com/UnripePlum/instagram_web
cd instagram_web

# 2. Install dependencies
npm install

# 3. Start PostgreSQL
docker-compose up -d

# 4. Apply migrations and generate Prisma client
npx prisma migrate dev

# 5. (Optional) Seed fake accounts for feed algorithm testing
node scripts/seed.js

# 6. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Test accounts

| Username | Password | Notes |
|---|---|---|
| `dm_test_user` | `password` | Main test account |
| `dm_user_1` | `password` | DM testing |
| `dm_user_2` | `password` | DM testing |
| `travel_explorer` | `password123` | Seeded fake account |
| `foodie_life` | `password123` | Seeded fake account |
| `fitness_guru` | `password123` | Seeded fake account |
| `art_lover` | `password123` | Seeded fake account |
| `tech_geek` | `password123` | Seeded fake account |

Follow a seeded account and refresh the feed to see the ranking algorithm in action.

---

## Architecture

```mermaid
graph TD
    Browser["Browser\n(React 19 + Zustand)"]

    subgraph "Next.js 15 Server"
        Pages["Page Routes\n/ · /profile · /direct · /notifications"]
        API["API Routes\n/api/auth · /api/posts\n/api/users · /api/chat\n/api/stories · /api/notifications"]
        SocketServer["Socket.IO Server\n/api/socket"]
    end

    subgraph "Data Layer"
        Prisma["Prisma ORM"]
        PG["PostgreSQL 13"]
    end

    Browser -- "HTTP / RSC" --> Pages
    Browser -- "REST fetch" --> API
    Browser -- "WebSocket" --> SocketServer
    Pages --> API
    API --> Prisma
    SocketServer --> Prisma
    Prisma --> PG
```

### Key data models

| Model | Purpose |
|---|---|
| `User` | Account, avatar, bcrypt password hash |
| `Post` | Multi-image post (`images String[]`) with optional caption |
| `Story` | 24-hour expiring image; `expiresAt` enforced at query time |
| `Follow` | Unique `(followerId, followingId)` pair; drives feed ranking |
| `ChatRoom` | Many-to-many users; `updatedAt` orders the inbox |
| `Message` | Content, type (`TEXT` / media), `isRead` per message |
| `Notification` | Typed events (like, comment, follow) with actor and optional post reference |

---

## License

[MIT](./LICENSE)
