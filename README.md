# Ashby & Vale Financial Dashboard v0.9.0

The Ashby & Vale dashboard is a freelancer dashboard app that in its final version will allow users to create an account, log in and view their data in their own personal workspace. 

![Ashby & Vale Dashboard home page](/public/home-page-signup.png "Home Page")
**Home Page**

![Ashby & Vale Dashboard overview page](/public/dashboard-page-revenue-refactor-light.png "Overview Page | Light Theme")
**Overview Page | Light Theme**

![Ashby & Vale Dashboard overview Page - dark Theme](/public/dashboard-page-revenue-refactor-dark.png "Overview Page | Dark Theme")
**Overview Page | Dark Theme**

![Ashby & Vale Dashboard invoices page](/public/invoices-page-overdue-light.png "Invoices Page | Light Theme")
**Invoices Page | Light Theme**

![Ashby & Vale Dashboard clients page](/public/clients-page-light.png "Clients Page | Light Theme")
**Clients Page | Light Theme**

## New Features

v0.9.5 puts the filter and sort controls on the invoices and clients pages. Invoices can be filtered by status and issue date, and clients by balance. Both lists can be sorted from a dropdown or by clicking a column header. A result count and removable filter chips show what's applied. While new results load after a search, filter, sort or page change, the current list stays on screen, dimmed.

v0.9.4 adds the building blocks for the filter and sort controls: a toolbar layout, segmented and dropdown filters, sortable column headers and a row of removable filter chips with a result count. They appear on the invoices and clients pages in a later version.

v0.9.3 makes the invoices and clients lists respond to filters and sorting in the page URL. Invoices can be narrowed by status and issue date and sorted by date, due date, amount or client. Clients can be narrowed by balance (owing, overdue, settled, no invoices) and sorted by name, amount outstanding, total paid, number of invoices or most recent invoice. The on-screen controls come next.

v0.9.2 adds the groundwork for filters, sorting and search on the invoices and clients pages. The app can now read these settings from the page URL and safely ignore values it doesn't recognize. The controls themselves come in a later version.

v0.9.1 documents the URL contract for the upcoming filters, sorting and search on the invoices and clients pages (`docs/ai/filter-and-sort-design/list-url-contract.md`).

v0.9.0 gives the database a recorded history:

- Every stage of the database schema, from the tutorial starter to today, is now a numbered SQL file in `db/migrations/`. Each stage can be rebuilt by replaying the files up to it, and new changes are added as new files.
- `pnpm db:migrate` builds or upgrades the database, and `pnpm db:status` shows which changes it already has. Each database records what has been applied to it, so every change runs exactly once.
- The app now also runs against a PostgreSQL server on your own computer, not only a hosted one.

## Project History 

After completing the Next.js App Router financial dashboard tutorial I sadly realized that it left the app in an incomplete and unsatisfactory state. Originally, I thought of creating a new, more modern dashboard application from scratch. After some thought though, I decided to grab the opportunity to refactor the already existing project in order to modernize its styling, give a more unique character to its brand name and logo presentation, and add extra functionality not implemented in the tutorial project itself. That would not only give me the chance to better internalize and review everything I had learned, but also work in a simulation of real working conditions, where it would often be necessary to refactor an existing codebase rather than creating one yourself anew.

## Portfolio Project Purpose

This project is a portfolio piece meant to demonstrate the following abilities:

- The ability to thoroughly study and get acquainted with an existing codebase, draw conclusions as to what needs to be improved, and make suggestions therein.
- The ability to refactor an existing project and migrate to different tools without compromising the integrity of the given tech stack.
- The ability to organize a complex, multi-step workflow, by breaking it into pieces and follow them to the end.
- The ability to organize resources efficiently and realistically.
- A good grasp of React and Next.js fundamentals.
- Experience with CI/CD operations, deployment workflows and configuration management.

The app's core functionality as left after completing the tutorial (v0.1.0) was as follows:

- Log in with an email and password. The dashboard is only visible to signed-in users, and users can sign out at any time.
- See an overview of the business at a glance: total collected and pending payments, number of invoices and customers, a revenue chart for the past year, and the latest invoices.
- Browse all invoices in a paginated list and search them by customer name, email, amount, date or status.
- Create new invoices, edit existing ones, and delete those no longer needed. Forms point out missing or invalid information before saving.
- Get a friendly message when something goes wrong or an invoice cannot be found, with the option to try again.
- The Customers page exists only as a placeholder and does not show any data yet.

After the end of the refactoring process, my aim is to present the user with the following functionality:

- Sign up for an account and get a personal workspace. Each user sees and manages only their own customers and invoices.
- Try the app straight away with a ready-made demo account, without having to sign up.
- Give invoices a due date. Unpaid invoices past their due date are automatically shown as overdue.
- Mark an invoice as paid with a single click.
- See at a glance who owes money and how late the payment is, grouped into 0–30, 31–60 and 60+ days overdue.
- View a revenue chart based on the payments actually received, and narrow it down to the last 30 days, the last quarter or the last year.

## Skills Demonstrated

My learning goals for this project (and, therefore, the skills it is meant to demonstrate) are mostly focused in the following areas:

- an overall solid grasp of React and Next.js workflows
- overall full-stack design and integration
- implementation of serverless programming patterns
- database integration, data fetching and streaming
- security concerns (authentication, validation, login mechanisms)
- implementation of appropriate business practices
- a solid grasp of frontend and UI/UX skills (even though not my basic priority for this project)
- familiarity with and integration of agentic workflows in the development process
- the ability to efficiently self-organize a project's tasks
- the ability to begin from a basic, generic functionality and gradually provide a more expertized and distinctive application purpose.
- basic CI/CD workflows (GitHub Actions, ci.yaml, PRs, main branch protection rulesets)
- communication and project presentation skills (and excellent English language skills) and attention to detail

## Tech Stack

- ![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
- ![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
- ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
- ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
- ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
- ![Auth.js](https://img.shields.io/badge/Auth.js-5_beta-7C3AED)
- ![Zod](https://img.shields.io/badge/Zod-3-3E67B1?logo=zod&logoColor=white)
- ![ESLint](https://img.shields.io/badge/ESLint-10-4B32C3?logo=eslint&logoColor=white)
- ![pnpm](https://img.shields.io/badge/pnpm-12-F69220?logo=pnpm&logoColor=white)

## AI-Assisted Development

It is impossible in our times to fully separate code written by AI and human hand. Claude Code was used as an AI coding assistant during the development of this project, but my contribution is more acutely felt in the areas highlighted in the **Skills** section. And of course in setting up the project, creating its initial template, defining its purpose and requirements, directing design iterations, reviewing generated code and integrating components into the application.

Since this project's main purpose wasn't so much to demonstrate UI/UX abilities, my strategy was to describe the brand/project aimed aesthetic and target audience (`docs/ai/design-directions/brand-character.md`), create or adjust the necessary skills (as found in the relevant `.claude` folder), set up guidelines and then ask Claude to present me with two or three alternative stylings that I can review and choose from. Then, I may tinker a bit with the code myself to refine them further, using my own sense of styling and appropriateness.

AI-generated code was reviewed and adapted as needed. But the overall responsibility and any possible flaws of the project are mine.

## How to Run

Visit the live site: [https://financial-dashboard-one-bice.vercel.app/](https://financial-dashboard-one-bice.vercel.app/)

### Run locally

You will need Node.js 22.18 or later (the database scripts are TypeScript files that Node runs directly), [pnpm](https://pnpm.io/) and a [Supabase](https://supabase.com/) project, which provides the storage for client photos and can also provide the PostgreSQL database. A PostgreSQL server on your own computer works too: point `POSTGRES_URL` at `localhost` and the app connects to it without SSL.

1. Clone the repository and install the dependencies:

   ```bash
   git clone https://github.com/KostasTopouzis/financial-dashboard.git
   cd nextjs-dashboard
   pnpm install
   ```

2. Create a `.env` file in the project root with the following variables:

   ```env
   # Connection string of your PostgreSQL database
   POSTGRES_URL=postgres://user:password@host:port/database

   # Secret used to sign login sessions (generate one with: npx auth secret)
   AUTH_SECRET=your-secret

   # Base URL of the app
   AUTH_URL=http://localhost:3000/api/auth

   # Supabase project URL and service role key, used to store client photos.
   # Keep the key secret: it is only ever used on the server.
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```

3. Create the database tables:

   ```bash
   pnpm db:migrate
   ```

   The schema is a series of numbered SQL files in `db/migrations/`, applied in order. The database records which ones it already has, so running the command again only applies new ones. `pnpm db:status` lists them.

   **Database from v0.8.0 or earlier:** it was built by the old seed route and has no record of migrations yet. Run `pnpm db:baseline 0006` once first, to record that it already matches migrations 0001 to 0006.

4. Start the development server:

   ```bash
   pnpm dev
   ```

5. Fill the database with sample data by visiting [http://localhost:3000/seed](http://localhost:3000/seed) once. This adds sample users, customers and invoices and creates the photo storage bucket. It also applies any pending migrations first, so on a new database it can replace step 3. Revenue is calculated from the paid invoices, so it needs no data of its own. Visiting it again is safe.

6. Open [http://localhost:3000](http://localhost:3000) and log in with one of the sample accounts. Each has its own workspace:

   - Email: `user@nextmail.com`, password: `123456`
   - Email: `user2@nextmail.com`, password: `123456`

To try a production build instead, run `pnpm build` followed by `pnpm start`.

## Insights

Check the docs folder for material concerning this project: bugs that remain to be fixed, areas that still need improvement, the problems I faced during the project's construction, skills I learned or improved, areas I hope to improve in the future, and general realizations or thoughts I had during this project.

## License

![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

This project is distributed under the MIT License. See the `LICENSE` file for the full text and details.

## How to Reach Me

* You can reach me via the email address on my profile page or through my LinkedIn profile: [Kostas Topouzis | LinkedIn](https://www.linkedin.com/in/kostas-topouzis-03992b410/)
* If you are interested, you can also check my music on my official artist channel. I operate under the name Vayos Avramides: [Vayos Avramides | YouTube](https://www.youtube.com/@vayosavramides). Also, feel free to follow my Facebook channel: [Vayos Avramides | Facebook](https://www.facebook.com/profile.php?id=61594800706567)
