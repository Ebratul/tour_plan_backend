# TourPlan BD — Backend API

Express 5 + TypeScript + Prisma (PostgreSQL / Neon). It serves the [frontend](https://github.com/Ebratul/tour_plan_frontend) and the [RAG agent](https://github.com/Ebratul/tour_plan_rag_agent).

## Run locally
```bash
cp .env.example .env        # fill DATABASE_URL, DIRECT_URL, JWT secrets, INTERNAL_API_KEY
npm install
npx prisma migrate deploy
npm run seed                # 64 districts, 32 places across Bangladesh, demo vendors, buses for 10 days (safe to rerun)
npm run dev                 # http://localhost:5000
```

Demo accounts (seed):

| Role | Email | Password |
|---|---|---|
| Admin | admin@tourplan.bd | value of `ADMIN_PASSWORD` |
| Tourist | tourist@tourplan.bd | Tourist@123 |
| Hotel manager | hotel@tourplan.bd | Vendor@123 |
| Restaurant owner | restaurant@tourplan.bd | Vendor@123 |
| Home cook | homecook@tourplan.bd | Vendor@123 |
| Bus operator | bus@tourplan.bd | Vendor@123 |

## Structure
```
src/
├── app.ts / server.ts
├── config/        env (zod), prisma
├── middlewares/   auth, role, validateRequest, upload, rateLimit, requestLogger, globalErrorHandler
├── utils/         AppError, catchAsync, sendResponse, crud factory, crudController, crudRoutes
└── modules/<name>/<name>.router.ts | .controller.ts | .service.ts | .interface.ts | .validation.ts
```
Modules: auth, user, district, destination, attraction, famous-food, hotel, room, hotel-booking, restaurant, menu-item, home-kitchen, dish, food-order, bus-operator, bus, bus-trip, bus-ticket, shop, product, shop-order, tour-plan, travel-map, review, payment, notification, chat-action, knowledge, setting, log, admin, media, chatbot, internal.

## Conventions
- Base path `/api/v1`. Envelope: `{ success, message, data, meta? }`. Errors: `{ success: false, message, errorCode, errors[] }`.
- Every listing module: `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id` (soft), `PATCH /:id/status` (admin).
  `?scope=mine` returns the caller's own records, `?scope=admin` returns everything (admin only).
- Bookings and orders are transactional: room overlap check (serializable), unique `(tripId, seatNo)` for seats, conditional increments for food portions.
- Logs: 4xx, 5xx and write requests go to the `Log` table. Admins read them at `GET /logs`. The frontend posts to `/logs/client` and the RAG agent posts to `/internal/logs`.
- Assistant bookings (`/chat-actions`): the RAG agent can only *propose* a bus ticket, hotel booking or trip plan. Nothing is booked until the traveller presses Confirm; confirm runs the same service as the booking pages, as that user. Requests expire after 15 minutes.
- Uploads: images (JPG/PNG/WEBP/AVIF ≤ 5 MB) and videos (MP4/WEBM ≤ 50 MB) are saved with a random name and an extension taken from the file type.
- Settings (`/settings`): the AI model, API key, embedding model, chunk size, max input and so on are edited from the admin panel. The RAG agent reads them from `/internal/ai-config`.

## Scripts
| Script | Purpose |
|---|---|
| `npm run dev` | watch mode |
| `npm run build && npm start` | production |
| `npm test` | Vitest + Supertest (60 tests, see `docs/test-report.md` in the planning folder) |
| `npm run typecheck` | TypeScript |
| `npm run seed` | demo data |

## Health
`GET /health` → `{ status: "ok", db: "up", uptime, timestamp }`
