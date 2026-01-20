# Instagram Web Clone

A full-featured Instagram clone built with Next.js, Prisma, and PostgreSQL.

## Features

- 📸 Post creation with image upload
- ❤️ Like and comment on posts
- 👥 Follow/unfollow users
- 💬 Direct messaging with real-time updates (Socket.IO)
- 🔔 Notifications system
- 📖 Stories feature
- 🔍 User search
- 🎯 Personalized feed algorithm (followed users' posts appear first)

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Docker and Docker Compose installed

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd instagram
```

2. Install dependencies
```bash
npm install
```

3. Start PostgreSQL database
```bash
docker-compose up -d
```

4. Run database migrations
```bash
npx prisma migrate dev
```

5. Start the development server
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser

## Test Accounts

### Main Test Account
- **Username**: `dm_test_user`
- **Password**: `password`

### Fake Accounts (for testing feed algorithm)
All fake accounts use the same password: `password123`

| Username | Name | Bio |
|----------|------|-----|
| `travel_explorer` | Alex Johnson | Travel enthusiast 🌍 |
| `foodie_life` | Sarah Chen | Food blogger 🍕 |
| `fitness_guru` | Mike Rodriguez | Fitness coach 💪 |
| `art_lover` | Emma Williams | Digital artist 🎨 |
| `tech_geek` | David Kim | Tech reviewer 💻 |

### Other Test Accounts
- `dm_user_1` / `password`
- `dm_user_2` / `password`

## Feed Algorithm

The feed prioritizes posts from users you follow:
1. Posts from followed users (most recent first)
2. Posts from unfollowed users (most recent first)

To test: Follow one of the fake accounts and refresh the page to see their posts appear first.

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL with Prisma ORM
- **Real-time**: Socket.IO
- **Styling**: Tailwind CSS
- **Authentication**: Custom implementation with bcrypt

## Project Structure

```
instagram/
├── pages/              # Next.js pages and API routes
├── components/         # React components
├── prisma/            # Database schema and migrations
├── public/            # Static assets
├── scripts/           # Utility scripts
├── services/          # Business logic
├── store/             # Zustand state management
├── styles/            # CSS modules
└── utils/             # Helper functions
```

## License

MIT
