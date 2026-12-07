# Mizan

A real-time trading terminal for the web: live prices, an order book, order entry, a portfolio, watchlists and price alerts, in English and Arabic.

**Everything is simulated.** No real market data, accounts or orders are involved. The tickers resemble Qatar Stock Exchange listings so the screens feel familiar, but every price is generated in the browser.

Built by [Abu Talha](https://shaiktalha.com) · [LinkedIn](https://www.linkedin.com/in/talhasaqib03/)

![The Trade screen: candlestick chart, order book, trade tape and order ticket](docs/screenshots/trade.png)

## Contents

- [What it does](#what-it-does)
- [Screenshots](#screenshots)
- [Stack](#stack)
- [Run it](#run-it)
- [Architecture](#architecture)
- [The real-time layer](#the-real-time-layer)
- [State management](#state-management)
- [Orders](#orders)
- [Security](#security)
- [Arabic and right-to-left](#arabic-and-right-to-left)
- [Accessibility and UX](#accessibility-and-ux)
- [Testing](#testing)
- [Project layout](#project-layout)
- [Connecting a real feed](#connecting-a-real-feed)
- [Deploy](#deploy)
- [Known limits](#known-limits)

## What it does

| Screen | Route | What is on it |
|---|---|---|
| Overview | `/` | Portfolio value, day change, buying power, performance chart, top gainers and losers, allocation by sector, watchlist, recent orders |
| Markets | `/markets` | All 24 symbols in a live data grid: sort, search, sector filters, watchlist filter, day-range bars. Enter on a row opens it for trading |
| Trade | `/trade/[symbol]` | Candlestick chart with volume (1M to 1Y), live order book, trade tape, order ticket |
| Portfolio | `/portfolio` | Holdings with live value and profit or loss, sortable; value-over-time chart |
| Orders | `/orders` | Open orders and order history; cancel with undo |
| Alerts | `/alerts` | Price alerts that fire when the market crosses a level |
| Sign in | `/login` | One-click demo sign-in that issues a signed session |

Across every screen:

- **Command menu** on <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>K</kbd> to jump to any screen or symbol.
- **Watchlist rail** with sparklines, collapsible.
- **Feed status** in the top bar. It opens a panel showing messages received per second against screen updates per second, a speed control (Realistic, Busy, Stress test) and a button to simulate a dropped connection.
- **Light and dark themes**, light by default.
- **English and Arabic**, switched in place without losing your position.
- **Responsive** from phone to wide desktop: the sidebar becomes a bottom bar, the markets grid becomes a list of cards on a phone, and wide tables drop their less important columns.

## Screenshots

**Overview**

![Overview: portfolio value, performance chart, allocation by sector and watchlist](docs/screenshots/overview.png)

**Trade, in Arabic.** The layout mirrors; numbers stay left-to-right.

![The Trade screen in Arabic with a right-to-left layout](docs/screenshots/trade-arabic.png)

**Markets, dark theme**

![The Markets grid in the dark theme](docs/screenshots/markets-dark.png)

**Portfolio**

![Portfolio: totals, performance chart and allocation by holding](docs/screenshots/portfolio.png)

**Phone.** The sidebar becomes a bottom bar and the grid becomes a list.

<img src="docs/screenshots/phone.png" alt="The Markets screen on a phone" width="320">

## Stack

| Area | Choice |
|---|---|
| Framework | Next.js 16 (App Router, server components, route handlers, proxy), React 19, TypeScript in strict mode |
| Client state | Redux Toolkit for orders, portfolio, watchlist, alerts and preferences |
| Server state | TanStack Query (React Query) for price history, performance and order submission |
| Real-time | A WebSocket-shaped feed client with reconnect, heartbeat and per-frame batching |
| Data grid | AG Grid, updated through row transactions |
| Charts | TradingView Lightweight Charts for candles and value; hand-written SVG for sparklines and the donut |
| Internationalisation | next-intl, English and Arabic, full right-to-left layout |
| UI | An in-repo design system on Radix primitives, styled with Tailwind CSS v4 and CSS-variable design tokens |
| Validation | zod, with one schema shared by client and server |
| Tests | Jest and React Testing Library (45 tests), Playwright (17 tests across desktop and phone) |
| CI | GitHub Actions: lint, typecheck, unit tests, end-to-end tests |

## Run it

Requires Node.js 20 or later (CI uses 22).

```bash
npm install
npm run dev
```

Open http://localhost:3000 and choose "Enter the demo".

No environment variables are needed locally. To set them anyway, copy `.env.example` to `.env.local`:

| Variable | Purpose |
|---|---|
| `SESSION_SECRET` | Signs the session cookie. Set a long random value in production (`openssl rand -base64 32`) |
| `NEXT_PUBLIC_MARKET_WS_URL` | Optional. Points the feed at a real WebSocket server instead of the built-in simulation |

Checks:

```bash
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm test            # Jest unit and component tests
npm run test:e2e    # Playwright, against a production build
```

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    T[Transport<br/>simulated or WebSocket] --> F[MarketFeed<br/>reconnect, heartbeat,<br/>per-frame batching]
    F --> Q[QuoteStore<br/>live prices, books, trades]
    Q -->|per-symbol subscription| UI[Grid, book, tape,<br/>tickers, charts]
    R[Redux store<br/>orders, portfolio,<br/>watchlist, alerts] --> UI
    RQ[React Query<br/>history, performance] --> UI
    R <--> LS[(localStorage)]
  end
  subgraph Server[Next.js server]
    P[proxy.ts<br/>session guard, CSP nonce]
    API[Route handlers<br/>/api/session, /api/orders,<br/>/api/history, /api/performance]
  end
  UI -->|page requests| P
  RQ -->|fetch| API
```

Three kinds of state, kept apart on purpose:

1. **Streaming market data** lives in a small store outside React (`src/feed`).
2. **The user's own data** (orders, holdings, watchlist, alerts) lives in Redux and is saved to `localStorage`.
3. **Request-and-response data** (price history, performance) goes through React Query.

Server components do the first render, including the opening prices, so the page arrives with numbers in it rather than spinners. The opening state is derived from a seeded random generator, so the server and the browser compute the same values and hydration matches.

## The real-time layer

`src/feed` is the part most worth reading.

| File | Role |
|---|---|
| `types.ts` | The wire messages (`quote`, `book`, `trade`, `pong`) and the `Transport` interface |
| `transports.ts` | Two transports behind that interface. `SimTransport` generates a market in the browser. `WebSocketTransport` speaks JSON over a real socket |
| `marketSim.ts` | The seeded market simulation: mean-reverting prices, tick sizes, a ±10% daily band, liquidity-weighted activity |
| `marketFeed.ts` | The connection manager |
| `quoteStore.ts` | Holds live quotes, books, trades and sparkline history outside React |
| `FeedProvider.tsx` | React hooks: `useQuote`, `useBook`, `useTrades`, `useAllQuotes`, `useFeedStatus` |

What `MarketFeed` handles:

- **Batching.** Incoming messages are buffered, the newest value per symbol wins, and the buffer is flushed to the store at most once per animation frame. A stock that ticks 40 times in one frame causes one paint.
- **Reference-counted subscriptions.** Two components can share a channel; the unsubscribe is sent only when the last one leaves.
- **Reconnection.** Exponential backoff after a drop, and every active subscription is replayed once the connection is back.
- **Heartbeat.** Periodic pings detect a connection that has died without closing.

How the screen keeps up:

- Components subscribe **per symbol** through `useSyncExternalStore`, so a tick in one stock re-renders only the cells showing that stock.
- The grid is updated with AG Grid's `applyTransactionAsync` rather than by replacing row data.
- Summary widgets (movers, portfolio totals) read on a one-second timer instead of per tick. A calm number is easier to read than a flickering one.

Live prices deliberately stay out of Redux: putting a high-frequency stream through a global store would re-run every selector on every tick.

**Try it:** open the feed status panel and switch to Stress test. The feed takes thousands of messages a second while screen updates stay at the display's frame rate.

## State management

Redux slices (`src/store/slices.ts`):

| Slice | Holds |
|---|---|
| `orders` | Every order and its status (open, filled, cancelled) |
| `portfolio` | Cash and positions with average cost |
| `watchlist` | Starred symbols |
| `alerts` | Price alerts and whether they have fired |
| `prefs` | Interface preferences such as the watchlist rail being open |

Selectors derive the numbers the order ticket depends on: cash reserved by open buy orders, buying power, and shares still available to sell once open sell orders are counted.

The store is saved to `localStorage` under one versioned key, debounced, with a final write when the page is hidden. "Reset demo" in the account menu restores the starting portfolio.

## Orders

1. The **ticket** validates as you type (`src/lib/orderRules.ts`): whole quantities, limit prices on a valid tick (0.001 below 10 QAR, 0.01 from 10 QAR), limit prices within 10% of the previous close, enough buying power to buy, enough free shares to sell.
2. A **review step** shows the order before it is sent.
3. The order is posted to `/api/orders`. The server checks the session, the CSRF token and the origin, validates the body with the same zod schema, and returns an order id.
4. **Market orders** fill at once at the current bid or ask. **Limit orders** rest until the live market trades through their price, then fill.
5. Results are shown as a toast and announced to screen readers. A cancellation can be undone.

Clicking a price in the order book copies it into the ticket as a limit price.

The demo has no matching engine or database: the server validates and acknowledges, and the browser simulates the fill against the live feed.

## Security

| Concern | What the app does | Where |
|---|---|---|
| Session | Cookie is httpOnly, SameSite=Lax, Secure in production, and HMAC-signed with an expiry. Compared in constant time | `src/lib/session.ts` |
| CSRF | State-changing requests need a token that is an HMAC of the session id, sent in a header, plus a same-origin check | `src/lib/apiAuth.ts` |
| XSS | A per-request nonce and a Content Security Policy with `strict-dynamic`, so only scripts Next.js emits can run. No `dangerouslySetInnerHTML` | `src/proxy.ts` |
| Clickjacking | `frame-ancestors 'none'` and `X-Frame-Options: DENY` | `src/proxy.ts` |
| Access control | Every page redirects to sign-in without a valid session; every API route returns 401 | `src/proxy.ts`, `src/lib/apiAuth.ts` |
| Input validation | Request bodies validated with zod on the server. Symbols and chart ranges are checked against allow-lists | `src/lib/orderRules.ts`, `src/lib/ranges.ts` |
| Open redirects | The post-sign-in `next` target must be a path inside the app | `src/app/(auth)/login/page.tsx` |
| Other headers | `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` | `src/proxy.ts` |

The end-to-end tests run against a production build, so the policy is enforced while they run, and one test fails if any CSP violation is reported.

## Arabic and right-to-left

- All text comes from `messages/en.json` and `messages/ar.json`, which have identical keys. Company names have Arabic versions too.
- The locale is stored in a cookie rather than the URL, so switching language keeps you on the same screen.
- Layout uses CSS logical properties (`start`/`end` rather than `left`/`right`), so the whole interface mirrors under `dir="rtl"`, including the sidebar, the grid (AG Grid's `enableRtl`) and pinned columns.
- **Numbers stay left-to-right.** Prices, percentages and quantities use fixed-width digits and keep their direction inside Arabic text, which is the convention on Gulf trading screens.
- Fonts are IBM Plex Sans, IBM Plex Sans Arabic and IBM Plex Mono, self-hosted through `next/font`.

## Accessibility and UX

Accessibility:

- Everything is reachable by keyboard, with a visible focus ring and a skip link past the navigation.
- Gains and losses carry a sign and an arrow as well as colour, so they do not depend on colour vision.
- Order results are announced through a polite live region. Individual price ticks are not, as that would make a screen reader unusable.
- `prefers-reduced-motion` turns off price flashes and transitions.
- Sortable table headers expose `aria-sort`; dialogs and menus use Radix primitives, which manage focus and roles.

Design decisions, and the principle behind each:

| Decision | Principle |
|---|---|
| The same navigation, in the same order, on every screen and both languages | Consistency (Jakob's law) |
| Large touch targets in the bottom bar and on order buttons | Fitts's law |
| Six destinations; the ticket shows only fields the order type needs | Hick's law, progressive disclosure |
| Review step before an order is sent; undo after a cancel or delete | Error prevention, user control |
| Feed status always visible; skeletons while data loads; toasts for results | Visibility of system status |
| Validation messages say what is wrong and what would be accepted | Help users recover from errors |
| Empty states explain what the screen is for and offer the next action | Recognition rather than recall |
| Command menu and Enter-to-trade for people who prefer the keyboard | Flexibility and efficiency |

## Testing

**Unit and component tests** (Jest, React Testing Library), 45 tests:

- `marketFeed.test.ts`: batching, per-symbol notification, shared subscriptions, resubscribe after reconnect, backoff and its cap, heartbeat.
- `marketSim.test.ts`: determinism for a given seed, tick sizes, price bands, book shape, and the WebSocket transport ignoring malformed frames.
- `slices.test.ts`: order lifecycle, average cost, buying power and available shares.
- `orderRules.test.ts`: order costing, when a limit order fills, and the server schema.
- `session.test.ts`: signing, expiry, tampering, CSRF tokens.
- `format.test.ts`: price decimals, signed changes, tick rounding, trading days, candle history.
- `OrderTicket.test.tsx`: the ticket as a user would use it, including error messages, the review step and arrow-key selection.

**End-to-end tests** (Playwright), 17 tests on a desktop and a phone profile:

- Sign-in redirect and return.
- No CSP violations on any screen.
- Prices stream live.
- Place a market order and find it in history.
- Rest a limit order picked from the book, cancel it, undo.
- Orders are rejected without a CSRF token; the API refuses signed-out requests.
- Keyboard-only navigation through the command menu; the skip link.
- Arabic mirrors the layout and keeps numbers left-to-right.
- Theme is remembered across reloads.
- No screen scrolls sideways on a phone; navigation adapts to screen size.

CI (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests and the end-to-end suite on every push to `main` and every pull request, and uploads Playwright traces if a test fails.

## Project layout

```
src/
  app/            routes, API handlers, global styles and design tokens
    (app)/        the signed-in screens
    (auth)/       sign-in
    api/          session, orders, history, performance
  feed/           real-time market data (transport, feed, store, hooks)
  store/          Redux slices, selectors, persistence
  lib/            symbols, formatting, order rules, session, API client
  ui/             design system: Button, Card, Dialog, Field, Toast, ...
  components/
    shell/        sidebar, top bar, watchlist, command menu, feed status
    charts/       candle chart, value chart, sparkline, donut
    market/       grid, order book, trade tape, order ticket, orders table
    views/        one component per screen
  i18n/           locale configuration
  proxy.ts        session guard and security headers
messages/         en.json, ar.json
e2e/              Playwright tests
docs/             screenshots
```

## Connecting a real feed

The data source sits behind one interface, so the screens do not change:

1. Set `NEXT_PUBLIC_MARKET_WS_URL`. The app then uses `WebSocketTransport` instead of the simulation.
2. The server must send the message shapes in `src/feed/types.ts`. For a third-party provider, add a small adapter that translates its messages into those shapes.
3. Keep the provider's API key on a relay server, not in the browser.
4. Add the socket's origin to `connect-src` in `src/proxy.ts`.

Reconnection, batching and per-symbol rendering are the same for both transports.

## Deploy

Deploys to Vercel with no configuration. Set `SESSION_SECRET` in the project's environment variables.

## Known limits

- Prices are simulated and restart from the opening state on a full page reload. Orders, holdings, watchlist and alerts persist.
- Data is stored per browser. There are no user accounts and no database.
- Order fills are simulated in the browser; there is no matching engine.
- The Arabic text has not been reviewed by a native speaker.
