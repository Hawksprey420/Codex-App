# Codex | Organizational Inventory System

Codex is a modern, responsive inventory management application built for organizations to track physical assets, manage user roles, and generate AI-powered insights.

## Original developer

[Daven Villar (@Mitsuozu)](https://github.com/Mitsuozu), former Property Custodian
of the PalSU University Student Government, developed the [original Codex inventory system](https://github.com/Mitsuozu/Codex-App).

## Development and releases

[Hawksprey420](https://github.com/Hawksprey420/Codex-App) is the development and
alpha preview fork. [PalSU-USG](https://github.com/PalSU-USG/Codex-App) is the
official production repository. Review each release candidate separately.

Start with [engineering instructions](AGENTS.md), the [contribution and release
workflow](docs/engineering-workflow.md) and [current checkpoint](plans/current.md).

## Engineering tools

The [task guide](docs/agents/skills.md) maps 17 repository skills to their supporting
files. Start a new session with the [phase index](plans/INDEX.md). Run
`python scripts/check_skills.py` to check discovery and references.

## Current stack

Provider changes are planned separately. See the [transition checklist](docs/provider-transition.md).

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **UI Components**: [Shadcn UI](https://ui.shadcn.com/)
- **Backend/Database**: [Firebase Firestore](https://firebase.google.com/products/firestore)
- **Authentication**: [Firebase Authentication](https://firebase.google.com/products/auth)
- **AI Integration**: [Genkit](https://firebase.google.com/docs/genkit) (Gemini 2.5)
- **Reporting**: [html2pdf.js](https://github.com/eKoopmans/html2pdf.js) for Audit PDF generation

## Key Features

- **Inventory Management**: Full CRUD operations for organizational assets.
- **Role-Based Access Control**: Admins, Inventory Officers, and Viewers.
- **AI Advisor**: Smart recommendations for reordering points and disposal.
- **Reporting & Analytics**: Real-time activity logs and formal PDF audit sheets grouped by category.
- **Mobile Optimized**: Fully responsive interface for on-the-go inventory checks.

## Local development

```sh
git clone https://github.com/Hawksprey420/Codex-App.git
cd Codex-App
npm ci
```

Before using the app, verify the Firebase project selected by
`src/firebase/index.ts` and its fallback in `src/firebase/config.ts`.
Use an isolated development project with synthetic data. Cloning this fork
does not provision a separate backend. Keep any required AI key in local
configuration. Never commit credentials.

Run `npm run dev` to start the app on port 9002. See the workflow for checks.
