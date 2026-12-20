<p align="center">
  <img src="./.idx/icon.png" width="100" height="100" alt="Codex package icon">
</p>

<h1 align="center">Codex</h1>

<p align="center">
  <strong>Inventory system for the PalSU University Student Government</strong><br>
  Track equipment, record loans and returns, and prepare reports for turnover.
</p>

<p align="center">
  <a href="#using-codex">Using Codex</a> ·
  <a href="#local-development">Local setup</a> ·
  <a href="#development-and-releases">Releases</a> ·
  <a href="docs/agents/skills.md">Engineering guide</a>
</p>

## Using Codex

Say an officer borrows a projector for an event. Where was it stored? Who borrowed it? Has it been returned?

1. Open **Inventory** to check the projector’s location, quantity and condition.
2. In **Transactions**, select **Borrow**, enter the quantity and put the borrower’s name and event in **Notes**. The account recording the transaction may belong to a different person.
3. When the full quantity comes back, use **Return** on the original borrowing entry. Codex links the return to that transaction.
4. For turnover, open **Reports**. Export the activity log as CSV to review movements or generate a PDF audit sheet grouped by category.

For supplies the office consumes, use **Issue/Use**. The transaction log also records stock adjustments and disposals.

| Workspace | What you can check |
| --- | --- |
| Dashboard | Stock levels, low-stock items and recent activity |
| Inventory | Item details, acquisition dates, suppliers, costs and warranties |
| Reports | Inventory, activity and low-stock CSV exports, plus PDF audit sheets |
| AI Advisor | Suggestions on when to reorder or consider disposal |
| User Roles | Admin, Inventory Officer and Viewer assignments |

## Original developer

[Daven Villar (@Mitsuozu)](https://github.com/Mitsuozu), former Property Custodian of the University Student Government at Palawan State University, developed [the original Codex inventory system](https://github.com/Mitsuozu/Codex-App). Both forks share [this upstream revision](https://github.com/Mitsuozu/Codex-App/commit/c0c25e772d9e0cc777099e841d95089ff061c138).

## Local development

Use the development fork for local work. You’ll need Git, Node.js and npm.

```sh
git clone https://github.com/Hawksprey420/Codex-App.git
cd Codex-App
npm ci
```

> [!IMPORTANT]
> **Check the Firebase project before starting the app.** A fork still carries the original project configuration. Review [Firebase initialization](src/firebase/index.ts) and the [fallback configuration](src/firebase/config.ts). Use an isolated development project with synthetic records. Keep credentials and AI keys out of Git.

```sh
npm run dev
```

Open [localhost:9002](http://localhost:9002). Run `npm run typecheck` separately when changing TypeScript.

### Current stack

| Area | Implementation |
| --- | --- |
| Web app | Next.js 15 App Router, TypeScript, Tailwind CSS and shadcn/ui |
| Data and sign-in | Cloud Firestore and Firebase Authentication |
| AI Advisor | Genkit with [Gemini 2.5 Flash](src/ai/genkit.ts) |
| Reports | [CSV exports and PDF generation](src/app/reports/page.tsx) using html2pdf.js for audit sheets |

We plan to change providers. The [transition checklist](docs/provider-transition.md) covers how to reconcile balances, outstanding loans and user permissions before switching.

## Development and releases

[Hawksprey420/Codex-App](https://github.com/Hawksprey420/Codex-App) is the scratchpad for development and alpha previews. [PalSU-USG/Codex-App](https://github.com/PalSU-USG/Codex-App) is the official repository.

We select the commits for USG review and keep them on a separate branch. That lets development continue without adding new experiments to a release under review. See the [release and rollback procedure](docs/engineering-workflow.md#integration-and-release).

### Picking up where someone left off

- **Resuming work?** Read the [current checkpoint](plans/current.md) and [phase index](plans/INDEX.md) for the last verified change and the next action.
- **Changing inventory behavior?** Check the [domain questions](docs/agents/domain.md) and [engineering instructions](AGENTS.md) before editing.
- **Setting up an agent?** The [task guide](docs/agents/skills.md) maps all 17 repository skills to their supporting files. Run `python scripts/check_skills.py` to verify discovery.
