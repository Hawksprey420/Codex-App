# Codex | Organizational Inventory System

Codex is a modern, responsive inventory management application built for organizations to track physical assets, manage user roles, and generate AI-powered insights.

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
- **AI Advisor**: Smart recommendations for reordering items and disposal.
- **Reporting & Analytics**: Real-time activity logs and formal PDF audit sheets grouped by category.
- **Mobile Optimized**: Fully responsive interface for on-the-go inventory checks.

## Getting Started

1. **Clone the repository**:
   ```bash
   git clone <your-repo-url>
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

## Firebase Security Rules
This project uses Role-Based Access Control (RBAC) enforced via Firestore Security Rules. Ensure your `roles_admins` and `roles_inventory_officers` collections are configured to grant appropriate permissions.
