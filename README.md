# SupportNova
 
Real-time, multi-agent AI customer support platform built with **MongoDB, Express.js, React and Node.js (MERN)** and **Socket.io**. SupportNova pairs a four-stage AI support pipeline with live human handoff, internal staff notes and role-based administration.
 
---
 
## Features
 
- **Four-stage AI pipeline:** classifies intent, retrieves knowledge base articles using MongoDB text search, generates grounded replies through an OpenAI-compatible LLM (Groq by default) and escalates urgent or unanswered requests to staff.
- **Real-time workspaces for three roles:**
  - **Customer (`/chat`):** live chat, typing indicator, conversation history and a request for a human agent.
  - **Support Admin (`/dashboard`):** live conversation queue, agent reasoning steps, takeover, internal notes and resolution.
  - **Super Admin (`/manage`):** knowledge base, basic analytics and user management, plus access to the live desk.
- **Fallback mode:** runs with simple rules when `AI_API_KEY` is empty.
- **Security:** `bcrypt` password hashing, JWT authentication, role guards, Zod validation and rate limiting on sign-in and registration.
 
---
 
## Prerequisites
 
- **Node.js** 18+
- **MongoDB** (local instance or MongoDB Atlas cluster)
- **Groq API key** from [console.groq.com](https://console.groq.com), or an OpenAI-compatible key (optional)
 
---
 
## Quick start
 
### 1. Backend
 
```bash
cd backend
cp .env.example .env
npm install
```
 
Edit `backend/.env`:
 
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/supportnova
CLIENT_URL=http://localhost:5173
JWT_SECRET=replace_with_a_long_random_string
 
# Groq (default). For OpenAI, leave AI_BASE_URL empty and set an OpenAI model.
# Leave AI_API_KEY empty to use rule-based fallback mode.
AI_API_KEY=
AI_BASE_URL=https://api.groq.com/openai/v1
AI_MODEL=openai/gpt-oss-120b
 
# Super Admin, created on first start (password: 8+ characters)
SUPER_ADMIN_EMAIL=owner@example.com
SUPER_ADMIN_PASSWORD=ChangeMe123!
```
 
Generate a strong `JWT_SECRET`:
 
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
 
Start the API server:
 
```bash
npm run dev
```
 
### 2. Frontend
 
In a second terminal:
 
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
 
Open <http://localhost:5173>.
 
---
 
## End-to-end walkthrough
 
1. **Add knowledge:** sign in as the Super Admin, open **Manage** and add a few product or policy FAQs.
2. **Test the AI:** in a private window, register a customer and ask a question covered by your FAQs.
3. **Create support staff:** register another account, then promote it to Support Admin under **Manage**. Sign in with that account in a third browser or profile.
4. **Test escalation:** as the customer, start a new conversation and type "I want a human". The chat shows as **Needs a human** on the live desk, with the agent steps.
5. **Take over:** as the Support Admin, reply, add an internal note and mark the conversation resolved.
 
---
 
## Agent pipeline
 
While a conversation is handled by the AI, each customer message passes through four stages. Staff see each step live.
 
```text
Customer message
  └─► 1. Intent Classifier    (intent, sentiment, request for a human)
  └─► 2. Knowledge Retrieval  (MongoDB text search)
  └─► 3. Response Generation  (LLM reply, or rule-based fallback)
  └─► 4. Escalation Agent     (human requested, upset customer or no answer)
```
 
### Flow chart
 
```mermaid
flowchart TD
    A([Customer sends a message]) --> B[Save and broadcast over Socket.io]
    B --> C{Conversation status}
    C -- waiting or human --> H[Staff handle the chat]
    C -- ai --> D[Intent Classifier]
    D --> E[Knowledge Retrieval]
    E --> F[Response Generation]
    F --> G{Escalation needed?}
    G -- No --> I[Send AI reply]
    G -- Yes --> J[Send reply with handoff note and set status to waiting]
    I --> K([Wait for the next message])
    J --> L[Support Admin takes over, status becomes human]
    L --> H
    H --> M([Mark as resolved])
```
 
If a human takes over while the AI is still drafting, the draft is discarded. Customers can also press **Talk to a human** to move a conversation from `ai` to `waiting`, and staff can resolve any open conversation.
 
### Socket.io events
 
| Event | Direction | Purpose |
|---|---|---|
| `message:send` | Client → server | Send a customer or staff message, with acknowledgement |
| `message:new` | Server → client | New message or reply (internal notes go to staff only) |
| `conversation:update` | Server → client | Status or assignee change |
| `agent:step` | Server → staff | Live agent reasoning step |
| `ai:typing` | Server → customer | AI typing indicator |
 
Conversation statuses are `ai`, `waiting`, `human` and `resolved`.
 
---
 
## Project structure
 
```text
supportnova/
├── backend/
│   ├── server.js            # Entry point and Super Admin seeding
│   └── src/
│       ├── app.js           # Express app
│       ├── config/          # MongoDB connection
│       ├── controllers/     # Auth, conversations, admin
│       ├── middleware/      # Authentication, roles, errors
│       ├── models/          # User, Conversation, Message, KnowledgeBase
│       ├── routes/          # REST endpoints under /api
│       ├── services/
│       │   ├── ai/          # LLM client, agents, pipeline
│       │   └── socket/      # Socket.io events and delivery
│       └── utils/
└── frontend/
    └── src/
        ├── components/      # Chat window, conversation list, agent trace
        ├── context/         # AuthContext
        ├── hooks/           # useSupport (real-time state)
        ├── pages/           # Auth, Chat, Dashboard, Manage
        └── services/        # REST API wrapper
```
 
---
 
## Before production
 
Add automated tests, HTTPS, per-socket rate limiting and pagination. If you run more than one server, add a Socket.io adapter and a shared job queue.
 