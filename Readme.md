# MicroservicesUber — README

Short overview
- This workspace implements a simple microservices demo (User, Captain, Ride) plus an HTTP gateway. See service entry points: [gateway/app.js](gateway/app.js), [user/app.js](user/app.js), [captain/app.js](captain/app.js), [ride/app.js](ride/app.js).

Architecture and concepts
- Microservices: small independent services that own their domain data (models under each service: [user/models/user.model.js](user/models/user.model.js), [captain/models/captain.model.js](captain/models/captain.model.js), [ride/models/ride.model.js](ride/models/ride.model.js)).
- Synchronous communication: HTTP requests proxied by the gateway ([gateway/app.js](gateway/app.js)) and direct REST calls (e.g., [ride/routes/ride.routes.js](ride/routes/ride.routes.js)).
- Asynchronous communication: RabbitMQ (amqplib) for events between services. Each service exposes helpers: [`rabbitMq.connect`](user/services/rabbitmq.js) / [`publishToQueue`](user/services/rabbitmq.js) / [`subscribeToQueue`](user/services/rabbitmq.js) — see [user/services/rabbitmq.js](user/services/rabbitmq.js), [captain/services/rabbitmq.js](captain/services/rabbitmq.js), [ride/services/rabbitmq.js](ride/services/rabbitmq.js).

RabbitMQ / amqplib usage (event flow)
- Ride service publishes events:
  - New ride: [`ride.controllers.createRide`](ride/controllers/ride.controllers.js) publishes to "new-ride" via [`publishToQueue`](ride/services/rabbitmq.js).
  - Ride accepted: [`ride.controllers.acceptRide`](ride/controllers/ride.controllers.js) publishes to "ride-accepted".
  - Files: [ride/controllers/ride.controllers.js](ride/controllers/ride.controllers.js), [ride/services/rabbitmq.js](ride/services/rabbitmq.js).
- Captain service consumes "new-ride" and pushes to waiting captains:
  - Consumer uses [`subscribeToQueue`](captain/services/rabbitmq.js) and the logic lives in [`captain.controllers.waitForNewRide`](captain/controllers/captain.controllers.js). Files: [captain/controllers/captain.controllers.js](captain/controllers/captain.controllers.js), [captain/services/rabbitmq.js](captain/services/rabbitmq.js).
- User service consumes "ride-accepted" and completes user long-poll:
  - Consumer uses [`subscribeToQueue`](user/services/rabbitmq.js) and emits events handled by [`user.controllers.acceptedRide`](user/controllers/user.controllers.js). Files: [user/controllers/user.controllers.js](user/controllers/user.controllers.js), [user/services/rabbitmq.js](user/services/rabbitmq.js).

Long-polling pattern
- Users wait for ride acceptance: endpoint [`user.controllers.acceptedRide`](user/controllers/user.controllers.js) exposed at [user/routes/user.routes.js](user/routes/user.routes.js) GET /accepted-ride.
- Captains poll for new rides: endpoint [`captain.controllers.waitForNewRide`](captain/controllers/captain.controllers.js) exposed at [captain/routes/captain.routes.js](captain/routes/captain.routes.js) GET /new-ride.
- Implementation: pending HTTP responses are stored (captain) or an EventEmitter is used (user) and completed when RabbitMQ events arrive.

Authentication
- User auth middleware: [`authMiddleware.authUser`](user/middlewares/authMiddleware.js) — [user/middlewares/authMiddleware.js](user/middlewares/authMiddleware.js). Routes: [user/routes/user.routes.js](user/routes/user.routes.js).
- Captain auth middleware: [`authCaptain`](captain/middlewares/authMiddleware.js) — [captain/middlewares/authMiddleware.js](captain/middlewares/authMiddleware.js).
- Ride service validates tokens by proxying to profile endpoints: see [`userAuth`, `captainAuth`](ride/middlewares/authMiddleware.js) — [ride/middlewares/authMiddleware.js](ride/middlewares/authMiddleware.js).

Routes (quick reference)
- Gateway (proxies):
  - [gateway/app.js](gateway/app.js)
- User:
  - [user/routes/user.routes.js](user/routes/user.routes.js) — POST /register, POST /login, GET /logout, GET /profile (protected), GET /accepted-ride (long-poll).
  - Controller: [user/controllers/user.controllers.js](user/controllers/user.controllers.js)
- Captain:
  - [captain/routes/captain.routes.js](captain/routes/captain.routes.js) — POST /register, POST /login, GET /logout, GET /profile (protected), PATCH /toggle-availability, GET /new-ride (long-poll).
  - Controller: [captain/controllers/captain.controllers.js](captain/controllers/captain.controllers.js)
- Ride:
  - [ride/routes/ride.routes.js](ride/routes/ride.routes.js) — POST /create-ride (protected user), PUT /accept-ride (protected captain).
  - Controller: [ride/controllers/ride.controllers.js](ride/controllers/ride.controllers.js)

Tools and recommendations
- morgan (request logging)
  - Present in service package.json files. Add middleware to log requests in each app before routes. Example insertion point files: [user/app.js](user/app.js), [captain/app.js](captain/app.js), [ride/app.js](ride/app.js).
- autocannon (load testing)
  - Install/use from CLI: npx autocannon -c 50 -d 20 http://localhost:3000/ride/create-ride
- express-http-proxy
  - Gateway uses [express-http-proxy](gateway/package.json) and is implemented in [gateway/app.js](gateway/app.js).
- os & cluster (scaling)
  - To utilize multiple CPUs, wrap server startup (e.g., [user/server.js](user/server.js), [ride/server.js](ride/server.js), [captain/server.js](captain/server.js)) in a cluster worker pattern using Node's `cluster` + `os` modules.

Databases
- Each service connects to its own MongoDB database via helpers:
  - [user/db/db.js](user/db/db.js), [captain/db/db.js](captain/db/db.js), [ride/db/db.js](ride/db/db.js).

How to run (basic)
- Start RabbitMQ and MongoDB, then run services:
  - User: node user/server.js (listens 3001) — [user/server.js](user/server.js)
  - Captain: node captain/server.js (listens 3002) — [captain/server.js](captain/server.js)
  - Ride: node ride/server.js (listens 3003) — [ride/server.js](ride/server.js)
  - Gateway: node gateway/app.js (listens 3000) — [gateway/app.js](gateway/app.js)

Files of interest
- RabbitMQ helpers: [user/services/rabbitmq.js](user/services/rabbitmq.js), [captain/services/rabbitmq.js](captain/services/rabbitmq.js), [ride/services/rabbitmq.js](ride/services/rabbitmq.js)
- Controllers & routes: [user/controllers/user.controllers.js](user/controllers/user.controllers.js), [captain/controllers/captain.controllers.js](captain/controllers/captain.controllers.js), [ride/controllers/ride.controllers.js](ride/controllers/ride.controllers.js)
- Auth middlewares: [user/middlewares/authMiddleware.js](user/middlewares/authMiddleware.js), [captain/middlewares/authMiddleware.js](captain/middlewares/authMiddleware.js), [ride/middlewares/authMiddleware.js](ride/middlewares/authMiddleware.js)

## Concepts — short explanations

- Microservices
  - Definition: small, independently deployable services that own their data and API. In this workspace each service owns its DB and models (see [user/models/user.model.js](user/models/user.model.js), [captain/models/captain.model.js](captain/models/captain.model.js), [ride/models/ride.model.js](ride/models/ride.model.js)).
  - Benefit: independent scaling, clear ownership, technology isolation.

- Synchronous vs Asynchronous communication
  - Synchronous (HTTP): request/response immediately handled by the target service. Example: the gateway proxies HTTP to services in [gateway/app.js](gateway/app.js).
  - Asynchronous (message broker): producer publishes events and consumers process them later. Example: [`ride.controllers.createRide`](ride/controllers/ride.controllers.js) publishes "new-ride" via [`publishToQueue`](ride/services/rabbitmq.js); captains subscribe with [`subscribeToQueue`](captain/services/rabbitmq.js).

- Message broker / RabbitMQ (amqplib)
  - Role: decouples services by delivering messages between producers and consumers. Implementations live in [ride/services/rabbitmq.js](ride/services/rabbitmq.js), [user/services/rabbitmq.js](user/services/rabbitmq.js), [captain/services/rabbitmq.js](captain/services/rabbitmq.js).
  - Key functions: [`publishToQueue`](ride/services/rabbitmq.js) to send events, [`subscribeToQueue`](captain/services/rabbitmq.js) to receive events.

- Long-polling
  - Pattern: client opens HTTP request that stays open until server has data or times out. Implemented for users in [`user.controllers.acceptedRide`](user/controllers/user.controllers.js) and for captains in [`captain.controllers.waitForNewRide`](captain/controllers/captain.controllers.js).
  - Use-case: near-real-time notifications without WebSocket.

- morgan (request logging)
  - Use: middleware that logs incoming HTTP requests. Add `app.use(require('morgan')('dev'))` early in [user/app.js](user/app.js), [captain/app.js](captain/app.js), [ride/app.js](ride/app.js).

- autocannon (load testing)
  - Use: CLI tool to stress endpoints. Example: `npx autocannon -c 50 -d 20 http://localhost:3000/ride/create-ride` to test gateway -> ride flow.

- express-http-proxy
  - Role: gateway uses [express-http-proxy](gateway/package.json) in [gateway/app.js](gateway/app.js) to forward /user, /captain, /ride to service ports.

- Practical notes
  - Ensure each service has correct env vars (see `.env` files in services).
  - Start RabbitMQ and MongoDB before services.
  - Inspect rabbitmq helpers for reconnect and retry logic: [user/services/rabbitmq.js](user/services/rabbitmq.js), [ride/services/rabbitmq.js](ride/services/rabbitmq.js).
