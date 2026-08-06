# Codex | Organizational Inventory System

Codex is a modern, responsive inventory management application built for organizations to track physical assets, manage user roles, and generate AI-powered insights.

## Repository
**[https://github.com/Mitsuozu/Codex-App](https://github.com/Mitsuozu/Codex-App)**

## Tech Stack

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

## Getting Started

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Mitsuozu/Codex-App.git
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up Environment Variables**:
   Create a `.env` file with your `GEMINI_API_KEY` and Firebase configuration details.

4. **Run the development server**:
   ```bash
   npm run dev
   ```

## Push to GitHub
If you are initializing this locally for the first time, run these commands in your terminal:

```bash
git init
git add .
git commit -m "Initial commit: Codex Inventory System"
git remote add origin https://github.com/Mitsuozu/Codex-App.git
git branch -M main
git push -u origin main
```

## Firebase Security Rules
This project uses Role-Based Access Control (RBAC) enforced via Firestore Security Rules. Ensure your `roles_admins`, `roles_inventory_officers`, and `roles_viewers` collections are configured to grant appropriate permissions.