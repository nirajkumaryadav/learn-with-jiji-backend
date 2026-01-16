# Learn with Jiji - Backend Service

An AI-powered learning companion backend service built for VeidaLabs. This service powers Jiji's search and respond flow, providing structured learning content responses.

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account ([supabase.com](https://supabase.com))

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd learn-with-jiji-backend
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and add your Supabase credentials:

   ```env
   SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_ANON_KEY=your-anon-key-here
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
   PORT=3000
   NODE_ENV=development
   ```

4. **Set up Supabase database**

   - Go to your Supabase project dashboard
   - Navigate to SQL Editor
   - Run the schema from `supabase/schema.sql`

5. **Create Storage bucket**

   - In Supabase Dashboard, go to Storage
   - Create a bucket named `resources`
   - Set it to public
   - Upload sample PPT and video files

6. **Start the server**

   ```bash
   # Development mode (with hot reload)
   npm run dev

   # Production mode
   npm start
   ```

The server will start on `http://localhost:3000`

---

## API Endpoints

### Main Endpoint: Ask Jiji

**`POST /api/ask-jiji`**

Query Jiji for learning content.

#### Request

```json
{
  "query": "Explain RAG",
  "sessionId": "optional-uuid-for-conversation-threading"
}
```

#### Response

```json
{
  "success": true,
  "message": "Query processed successfully",
  "data": {
    "queryId": "uuid",
    "answer": {
      "text": "**Retrieval-Augmented Generation (RAG)** combines search with large language models...",
      "generatedAt": "2026-01-16T10:30:00.000Z"
    },
    "resources": {
      "presentations": [
        {
          "id": "uuid",
          "title": "Introduction to RAG",
          "description": "A comprehensive presentation explaining RAG",
          "url": "https://...",
          "type": "PowerPoint Presentation",
          "action": "Open"
        }
      ],
      "videos": [
        {
          "id": "uuid",
          "title": "What is RAG? Retrieval-Augmented Generation Explained",
          "description": "Video tutorial explaining RAG concepts",
          "url": "https://...",
          "type": "Video",
          "action": "Watch"
        }
      ],
      "other": []
    },
    "metadata": {
      "resourceCount": 2,
      "processingTime": 1705401000000
    }
  },
  "timestamp": "2026-01-16T10:30:00.000Z"
}
```

#### Headers

- `Authorization: Bearer <token>` (optional - for personalized queries)

---

### Authentication Endpoints

**`POST /api/auth/signup`** - Register new user

```json
{
  "email": "user@example.com",
  "password": "securepassword",
  "fullName": "John Doe"
}
```

**`POST /api/auth/signin`** - Sign in existing user

```json
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

**`POST /api/auth/signout`** - Sign out (requires auth)

**`GET /api/auth/me`** - Get current user profile (requires auth)

---

### Other Endpoints

**`GET /api/resources/:resourceId`** - Get a specific resource

**`POST /api/queries/:queryId/feedback`** - Submit feedback (requires auth)

```json
{
  "rating": 5
}
```

**`GET /api/health`** - Health check

---

## Authentication & Row Level Security (RLS)

### How Authentication Works

1. **Supabase Auth Integration**: The backend uses Supabase Auth for user management
2. **JWT Tokens**: Upon successful signin, users receive a JWT access token
3. **Bearer Token**: Include the token in the `Authorization` header for authenticated requests
4. **Optional Auth**: The `/api/ask-jiji` endpoint works for both authenticated and anonymous users

### Authentication Flow

```
User → POST /api/auth/signin → Receive JWT token
User → POST /api/ask-jiji (with Bearer token) → Personalized response
```

### Row Level Security (RLS) Policies

RLS is enabled on all tables to ensure data security at the database level:

#### Profiles Table

| Policy                         | Description                             |
| ------------------------------ | --------------------------------------- |
| `Users can view own profile`   | Users can only SELECT their own profile |
| `Users can update own profile` | Users can only UPDATE their own profile |
| `Enable insert for auth users` | New profiles created on signup          |

#### Resources Table

| Policy                                     | Description                                         |
| ------------------------------------------ | --------------------------------------------------- |
| `Anyone can view public resources`         | Public resources visible to all authenticated users |
| `Users can view own resources`             | Users can view resources they created               |
| `Users can update own resources`           | Only creators can modify resources                  |
| `Users can delete own resources`           | Only creators can delete resources                  |
| `Authenticated users can create resources` | Any authenticated user can add resources            |

#### Queries Table

| Policy                         | Description                         |
| ------------------------------ | ----------------------------------- |
| `Users can view own queries`   | Query history only visible to owner |
| `Users can insert own queries` | Users can log their queries         |
| `Users can update own queries` | Users can add feedback to queries   |

### Security Features

- ✅ JWT token validation
- ✅ Row Level Security (RLS) on all tables
- ✅ Environment variables for secrets (no hardcoded keys)
- ✅ Input validation & sanitization
- ✅ Request body size limits
- ✅ Helmet.js security headers
- ✅ CORS configuration

---

## Database Schema

### Tables

**profiles**

- `id` (UUID, PK) - Links to auth.users
- `email` (TEXT, unique)
- `full_name` (TEXT)
- `avatar_url` (TEXT)
- `organization` (TEXT)
- `role` (TEXT) - learner, instructor, admin
- `created_at`, `updated_at` (TIMESTAMP)

**resources**

- `id` (UUID, PK)
- `title` (TEXT)
- `description` (TEXT)
- `type` (TEXT) - ppt, video, image, text
- `storage_path` (TEXT) - Path in Supabase Storage
- `url` (TEXT) - Public URL
- `tags` (TEXT[]) - Array for searching
- `keywords` (TEXT[]) - For content matching
- `content_summary` (TEXT) - For AI matching
- `created_by` (UUID, FK)
- `is_public` (BOOLEAN)
- `created_at`, `updated_at` (TIMESTAMP)

**queries**

- `id` (UUID, PK)
- `user_id` (UUID, FK)
- `query_text` (TEXT)
- `response_text` (TEXT)
- `matched_resource_ids` (UUID[])
- `session_id` (UUID)
- `feedback_rating` (INTEGER, 1-5)
- `created_at` (TIMESTAMP)

---

## Project Structure

```
learn-with-jiji-backend/
├── src/
│   ├── config/
│   │   ├── supabase.js      # Supabase client setup
│   │   └── constants.js     # App constants
│   ├── middleware/
│   │   ├── auth.js          # Authentication middleware
│   │   ├── errorHandler.js  # Error handling
│   │   └── validation.js    # Request validation
│   ├── routes/
│   │   ├── index.js         # Route aggregator
│   │   ├── jiji.js          # Main Jiji endpoints
│   │   └── auth.js          # Auth endpoints
│   ├── services/
│   │   ├── jijiService.js   # Core business logic
│   │   └── authService.js   # Auth operations
│   ├── utils/
│   │   ├── errors.js        # Custom error classes
│   │   └── responseHelper.js # Response formatting
│   └── index.js             # App entry point
├── supabase/
│   └── schema.sql           # Database schema & RLS
├── .env.example             # Environment template
├── .gitignore
├── package.json
└── README.md
```

---

## Testing the API

### Using cURL

```bash
# Health check
curl http://localhost:3000/api/health

# Ask Jiji (no auth)
curl -X POST http://localhost:3000/api/ask-jiji \
  -H "Content-Type: application/json" \
  -d '{"query": "Explain RAG"}'

# Sign up
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "password123", "fullName": "Test User"}'

# Sign in
curl -X POST http://localhost:3000/api/auth/signin \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "password123"}'

# Ask Jiji (with auth)
curl -X POST http://localhost:3000/api/ask-jiji \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{"query": "What is machine learning?"}'
```

---

## Improvement Ideas (Given More Time)

1. **Real AI Integration**

   - Integrate with OpenAI/Claude API for actual response generation
   - Implement vector embeddings for semantic search
   - Add conversation context/memory

2. **Advanced Search**

   - Implement full-text search with pgvector for semantic matching
   - Add search result ranking and relevance scoring
   - Enable faceted search and filters

3. **Caching Layer**

   - Add Redis caching for frequent queries
   - Cache resource metadata to reduce DB calls

4. **Rate Limiting**

   - Implement per-user rate limiting
   - Add request throttling for API protection

5. **Analytics & Monitoring**

   - Add query analytics dashboard
   - Implement usage metrics tracking
   - Integrate APM tools (Sentry, DataDog)

6. **Content Management**

   - Admin API for resource CRUD operations
   - Bulk upload support for resources
   - Content moderation workflow

7. **Testing**
   - Add comprehensive unit tests
   - Integration tests with test database
   - E2E API tests

---
