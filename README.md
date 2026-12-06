# Flaunt Berries

A modern React application built with Vite, TypeScript, Tailwind CSS, and Radix UI. The project appears to be a multi-page wellness/fashion site with support for health, healing, fashion, blog, contact, and legal pages.

## Key Features

- Vite-powered React + TypeScript starter
- Tailwind CSS utility classes with custom theme extensions
- Framer Motion page transitions
- React Router DOM multi-page navigation
- Radix UI component primitives for dialogs, menus, sheets, and form controls
- Responsive layout and mobile-friendly UI
- Supabase support in dependencies (optional integration)
- Modern React hooks and component organization

## Project Structure

- `src/App.tsx` - application shell and router setup
- `src/main.tsx` - app entry point
- `src/index.css` - global stylesheet and Tailwind imports
- `src/components/` - shared components and UI primitives
- `src/pages/` - page routes for Home, About, Blog, Contact, FAQ, Legal, and vertical sections
- `src/hooks/` - custom hooks (e.g. Lenis scroll helper)
- `src/components/ui/` - reusable Radix/Tailwind UI components

## Requirements

- Node.js 18+ (recommended)
- npm or yarn package manager

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

Open the local URL reported by Vite in your browser.

## Build

```bash
npm run build
```

## Preview

```bash
npm run preview
```

## Linting and Type Checking

```bash
npm run lint
npm run typecheck
```

## Account Authentication

The account system uses Supabase Auth for email/password and Google sign-in.

1. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from your Supabase project. These are the browser-safe project URL and anon/publishable key; never put a service-role key or OAuth client secret in a `VITE_` variable.
2. In Supabase Auth settings, enable email/password sign-in and turn off **Confirm email** to avoid confirmation emails.
3. Enable the Google provider in Supabase Auth and add your Google OAuth client ID and secret there. In Google Cloud, set the authorized redirect URI to `https://<project-ref>.supabase.co/auth/v1/callback`.
4. Add `http://localhost:5173/auth/callback`, your deployed `/auth/callback`, and the local/deployed `/reset-password` URLs to the Supabase project's allowed redirect URLs.
5. Start the app with `npm run dev`.

New email/password accounts are signed in immediately when email confirmation is disabled. Google users return to the same profile area after OAuth sign-in.

The profile menu includes orders, bookings, wallet, and help center sections. Order, booking, and wallet history are currently empty states because checkout and booking records are not yet persisted to user accounts.

### Account email notifications and password recovery

Successful sign-ins send an alert to `flauntberriesbykajal@gmail.com` for each authenticated session. A personalized welcome email is sent only on the first successful sign-in for each new account. The admin alert includes available account name, email, phone, sign-in provider, and UTC time; neither message includes passwords or access tokens.

To enable notifications:

1. Apply `supabase/migrations/20261130010000_create_auth_login_notification_sessions.sql` to the Supabase project.
2. Apply `supabase/migrations/20261206180000_create_auth_welcome_email_users.sql` to track welcome emails and prevent sending them to accounts that already existed.
3. Set the Supabase Edge Function secrets `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. The sender address must belong to a domain verified with Resend. Supabase provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions automatically.
4. Deploy `supabase/functions/auth-login-notification` to the same Supabase project.

The browser only invokes the function after Supabase reports a successful sign-in; email credentials and the recipient address remain on the server.

Password reset requests use Supabase Auth email delivery. Configure a production SMTP provider in Supabase for reliable delivery; the reset email redirects to `/reset-password`.

## Deployment
```bash
git add .
git commit -m "first commit"
git push -u origin main
```


## Notes

- The project uses `@vitejs/plugin-react` for React support.
- Tailwind is configured in `tailwind.config.js` and scans the `src` folder.
- The app uses `react-router-dom` for client-side page routing.
- `App.tsx` includes a simple loading screen and disables body scroll while loading.

## License

This repository does not include a license file. Add one if you wish to make the project public with license terms.

# flauntberry
