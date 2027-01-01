# TeleGuard

**Finds the cause of mobile service complaints and sends them to the right team.**

A customer reports a problem such as slow data or a missing balance. TeleGuard
checks it, names the likely cause, and passes it on.

```mermaid
flowchart LR
    A["Customer complaint"] --> C["Case builder"]
    B["Cell site alarms"] --> C
    C --> D["Five checks:<br/>coverage, signal, usage,<br/>billing, device"]
    D --> E["Likely cause"]
    E --> F["Fix, outage notice<br/>or field ticket"]
```

## Five portals

| Portal | Used for |
| --- | --- |
| Customer | Report a problem and run a speed test |
| Network operations | Watch cell sites and alarms, send engineers |
| Field engineer | See jobs and close them |
| Support agent | Follow up complaints |
| Admin | Give credits and simulate network events |

## Run it

You need [Node.js](https://nodejs.org).

```bash
git clone https://github.com/Mogith-Code/TeleGuard.git
cd TeleGuard
npm install
npm run install:all
cd server
npx prisma db push
cd ..
npm run seed
npm run dev
```

Open <http://localhost:3000>. The server runs on port 5000.

All customers and sites are sample data. To use Gemini for the AI checks, set
`GEMINI_API_KEY` in `server/.env`. Keep your real key out of Git.

## Built with

React, TypeScript, Vite and Tailwind CSS in `client`. Express, Prisma and
SQLite in `server`.
