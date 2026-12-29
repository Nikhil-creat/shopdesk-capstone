# ShopDesk: Capstone web application

Catalog manager built with semantic HTML, CSS and ES modules.

## Features
- Simulated login and registration (salted SHA-256 in the browser)
- Catalog with search, category filter and price sort
- Create, read, update and delete products
- Cart per user, data persists in localStorage
- Sample products when the API is unreachable

## Architecture
```mermaid
flowchart LR
  UI[index.html + style.css] --> App[js/app.js]
  App --> Auth[js/auth.js]
  App --> API[js/api.js]
  App --> Store[js/store.js]
  Auth --> Store
  Store --> LS[(localStorage)]
  API --> REST[FakeStoreAPI]
```

## Setup
`python -m http.server 8000`, then open http://localhost:8000

## Deployment
Static site: import the repository in Vercel, framework "Other", no build command.

## Limitations
Login is a simulation, not real security. Data stays in one browser.

## Version 2
- Stock and description fields, dashboard stats, favourites
- Cart, demo checkout with stock update, order history
- JSON export and import, light/dark theme, installable PWA
- AI product descriptions through a Vercel function (`api/describe.js`)
- Unit tests (`npm test`) and GitHub Actions

### AI setup
Add `GROQ_API_KEY` in Vercel project settings, then redeploy. The endpoint is public in this demo and has no rate limit, so use a free-tier key.
