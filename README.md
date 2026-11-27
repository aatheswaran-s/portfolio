# Aatheswaran S. — Personal Portfolio

A personal portfolio showcasing my journey in cybersecurity, blue-team operations, cloud security, technical projects, certifications, and professional experience.

🌐 **Live Website:** https://aatheswaran.vercel.app

## About

I'm a Computer Science and Engineering student at SRMIST Ramapuram, interested in defensive security, threat detection, security operations, and cloud security.

This portfolio serves as a central place to explore my technical skills, projects, certifications, achievements, and experience.

## Tech Stack

- **Framework:** Astro
- **Language:** TypeScript
- **Styling:** CSS
- **Deployment:** Vercel
- **Email Service:** Resend
- **Testing:** Vitest

## Features

- Interactive, terminal-inspired portfolio interface
- Responsive design with dark and light themes
- Certifications and professional credentials
- Technical projects and case studies
- Experience and education timeline
- Interactive portfolio companion
- Contact form with server-side handling and rate limiting
- SEO optimization and structured metadata
- XML sitemap and Google Search Console integration
- Security headers (strict CSP) and security.txt

## Getting Started

Clone the repository:

```bash
git clone https://github.com/aatheswaran-s/portfolio.git
cd portfolio
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Build and preview the production build, including the two server functions and the real security headers:

```bash
npm run build
npm run preview:headers
```

Other useful commands: `npm test` (unit tests) and `npm run check` (type check).

## Environment Variables

The contact form needs these variables. They are read from the environment and are never stored in the repository:

```env
RESEND_API_KEY=your_resend_api_key
MESSAGE_TO=your_email@example.com
MESSAGE_FROM=your_verified_sender@example.com
```

- **Production:** add them in Vercel under Project → Settings → Environment Variables. A new deployment is needed after changing them.
- **Local preview:** put them in a `.env.local` file in the project root (it is git-ignored). `npm run preview:headers` loads it.
- `MESSAGE_TO` and `MESSAGE_FROM` are optional. Without them, messages go to the address in `src/data/site.ts` from Resend's test sender.

Never commit API keys or other secrets to version control.

## Deployment

The project is deployed using Vercel with production deployments connected to the GitHub repository (`main` branch).

## Author

**Aatheswaran S.**

- Portfolio: https://aatheswaran.vercel.app
- GitHub: https://github.com/aatheswaran-s
- LinkedIn: https://www.linkedin.com/in/aatheswaran

---

*May The Skills Be With You.*
