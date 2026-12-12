This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Gemini model configuration

Gemini features share one ordered model configuration. Add models in `.env.local` using numbered variables:

```env
GEMINI_API_KEY="your-key"
GEMINI_MODEL_1="gemini-3.1-flash-lite"
GEMINI_MODEL_2="gemini-3.5-flash-lite"
GEMINI_MODEL_3="gemini-3-flash-preview"
```

The application automatically sorts these variables by number and tries available models in that order. Invalid model IDs are ignored, and models that return errors or time out are skipped for five minutes. The two Lite models above are treated as the high-volume pool (500 requests/day each); the 20-request/day models are preserved as fallbacks. A 429 cools down only the model that returned it, so healthy models can continue serving requests. Keep API keys and `.env.local` out of source control. Copy `.env.example` to `.env.local` for a safe starting configuration.

## Transport security

Production requests are redirected to HTTPS and receive a Strict-Transport-Security header. Configure the hosting platform or reverse proxy with a valid TLS certificate and HTTP-to-HTTPS redirection; HTTPS must be preserved through any proxy to the Next.js app. Production `NEXTAUTH_URL`, `NEXT_APP_URL`, and `NEXT_PUBLIC_SITE_URL` values must use HTTPS. Loopback HTTP URLs are accepted only outside production for local development.

Remote MongoDB connections are forced to use TLS, and connections that disable certificate validation are rejected. Loopback MongoDB URIs remain available for local development. SMTP connections use TLS on port 465 and require STARTTLS on other ports. Capacitor's production server also disallows cleartext traffic.

### Personal data at rest

Set `PII_ENCRYPTION_KEY` to a unique base64-encoded 32-byte secret in every runtime environment before accepting new records. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` and store it in your deployment's secret manager; do not commit it. The application uses AES-256-GCM field encryption for booking/contact/chat data, notification copies, testimonial names/reviews, page-view referrer/user-agent values, and admin names/emails/avatar URLs. Admin email lookup uses a keyed HMAC index so authentication does not require storing searchable email in plaintext.

Keep the key backed up securely and identical across instances. Losing it makes encrypted values unrecoverable; changing it requires a planned key-rotation migration. Existing records are not bulk-migrated: they remain readable as legacy plaintext until updated, while new and changed sensitive values are encrypted. Email/WhatsApp providers still receive the details needed to deliver messages; database field encryption does not provide end-to-end encryption for those services.
