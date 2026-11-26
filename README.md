# Foundry — App Builder Agent UI

A production-oriented React and TypeScript control surface for the App Builder Agent backend. It covers the complete v1 API: project lifecycle, build creation and history, live run monitoring, run actions, workflow steps, dynamic tasks and attempts, durable events, readable logs, artifacts, GitHub delivery, and service health.

## Local development

The backend should be running on `http://127.0.0.1:8080`.

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/health` to the backend, avoiding a cross-origin setup during development. Change `VITE_DEV_BACKEND_URL` if the control plane is elsewhere.

If `CONTROL_API_KEY` is set on the backend, open **Connection** in the bottom-left navigation and save the same key. The key stays in tab-scoped browser session storage and is sent as `X-API-Key`, including for the fetch-based SSE stream and artifact downloads.

## Quality checks

```bash
npm run lint
npm run test
npm run build
```

## Production container

The included multi-stage image builds static assets and serves them through nginx. nginx also reverse-proxies API, health, artifact, and streaming requests so the browser uses a single origin.

```bash
docker build -t app-builder-agent-ui .
docker run --rm -p 3000:80 \
  -e BACKEND_URL=http://host.docker.internal:8080 \
  app-builder-agent-ui
```

For a container-to-container deployment, set `BACKEND_URL` to the backend service name, for example `http://control-plane:8080`. The frontend connection URL should remain blank when using this proxy.

## Structure

```text
src/
  app/          providers, routing, application composition
  components/   reusable layout and UI primitives
  features/     project, run, and connection workflows
  lib/api/      typed transport, endpoint map, authenticated SSE
  pages/        route-level composition
  styles/       shared visual system and responsive behavior
  types/        backend contract types
```

Server state is managed with TanStack Query. All transport logic is isolated behind `ApiClient` and the typed endpoint adapter, while route pages focus on orchestration and feature components own user workflows.
