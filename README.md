<p align="center">
  <img src="./.idx/icon.png" width="96" height="96" alt="">
</p>

<h1 align="center">Codex</h1>

<p align="center">
  <strong>Inventory for the PalSU University Student Government</strong><br>
  Track supplies, follow equipment loans and prepare for officer turnover.
</p>

<p align="center">
  <a href="#a-projector-loan">Officer walkthrough</a> ·
  <a href="#local-development">Local setup</a> ·
  <a href="plans/master.md">Architecture</a> ·
  <a href="plans/current.md">Current work</a>
</p>

---

## A projector loan

An officer needs a projector for an event. Where is it stored, who took it and did it come back?

| Step | Where to go | What to record |
| --- | --- | --- |
| **1 · Locate** | [Inventory](src/app/inventory/page.tsx) | Check the location, available quantity and condition. |
| **2 · Lend** | [Transactions](src/app/transactions/page.tsx) → **Borrow** | Enter the quantity. Put the borrower and event in **Notes** so the next officer can distinguish the borrower from the person who logged the loan. |
| **3 · Return** | Original loan → **Return** | Use this when the full quantity comes back. Codex links the return to the original loan. |
| **4 · Hand over** | [Reports](src/app/reports/page.tsx) | Export the activity log as CSV or download the audit PDF grouped by category. |

For supplies that get used up, choose **Issue/Use**. The [dashboard](src/app/dashboard/page.tsx)
shows low stock and recent activity. The [AI Advisor](src/app/advisor/page.tsx)
offers reorder and disposal suggestions.

## What runs today

| Area | Implementation |
| --- | --- |
| Interface | Next.js 15 App Router · TypeScript · Tailwind CSS · shadcn/ui |
| Sign-in and records | [Firebase Authentication](src/app/login/page.tsx) · [Cloud Firestore](firestore.rules) |
| Recommendations | [Genkit and Gemini 2.5 Flash](src/ai/genkit.ts) |
| Reports | CSV exports and PDF audit sheets with html2pdf.js |

### Workspace sign-in · Phase 02

[Workspace mode](docs/workspace-setup.md) uses Google Identity Services, server-side
hosted-domain verification and Supabase Auth. It shows staff access status only.
The features above remain in legacy Firebase mode. See the [verification status](plans/phase-02-handoff.md)
and [inventory migration plan](plans/master.md).

## Local development

Install Git, Node.js 22 and npm. To work from this development branch, run

```sh
git clone --branch dev/local-setup https://github.com/Hawksprey420/Codex-App.git
cd Codex-App
npm ci
```

> [!IMPORTANT]
> **Choose the auth mode before starting the app.** For Workspace development, follow the [isolated setup](docs/workspace-setup.md). Without Workspace mode, check the Firebase project first. The [initializer](src/firebase/index.ts)
> can fall back to the [original project configuration](src/firebase/config.ts).
> Use an isolated development project and synthetic data. Keep credentials and AI keys out of Git.

```sh
npm run dev
```

Open [localhost:9002](http://localhost:9002). Run `npm run typecheck` separately.
The [engineering workflow](docs/engineering-workflow.md) explains the checks for each change.

## Development and releases

[Daven Villar (@Mitsuozu)](https://github.com/Mitsuozu), former Property Custodian of the
PalSU University Student Government, developed the [original Codex application](https://github.com/Mitsuozu/Codex-App).
Both forks share [this upstream revision](https://github.com/Mitsuozu/Codex-App/commit/c0c25e772d9e0cc777099e841d95089ff061c138).

[Hawksprey420](https://github.com/Hawksprey420/Codex-App) hosts development and alpha previews.
[PalSU-USG](https://github.com/PalSU-USG/Codex-App) maintains the official repository.
Promote reviewed revisions through the [release procedure](docs/engineering-workflow.md#integration-and-release).

| For maintainers | Start here |
| --- | --- |
| Resume work | [Checkpoint](plans/current.md) · [Phase index](plans/INDEX.md) |
| Change inventory behavior | [Domain questions](docs/agents/domain.md) · [Provider transition](docs/provider-transition.md) |
| Set up an agent | [Instructions](AGENTS.md) · [Skills and verification](docs/agents/skills.md) |
