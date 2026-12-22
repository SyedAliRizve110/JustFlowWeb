import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  Clock,
  ExternalLink,
  Github,
  Layers,
  LogIn,
  Mail,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';

const HIGHLIGHTS = [
  {
    icon: Building2,
    title: 'True Multi-Tenancy',
    body: 'Global EF Core query filters across separate employee and media schemas, OTP workspace registration, tenant-scoped caching, and prefixed Cloudinary uploads.',
  },
  {
    icon: ShieldCheck,
    title: '19-Permission RBAC',
    body: 'Replaced ~78 endpoint-level flags with 19 capability-based permissions seeded strictly from code, paired with ownership guards that block self-approval.',
  },
  {
    icon: Clock,
    title: 'Timezone-Aware Auto Clock-Out',
    body: 'A .NET BackgroundService runs on startup catch-up and a PeriodicTimer loop, closing stale active sessions per company timezone with zero inflated hours.',
  },
  {
    icon: MapPin,
    title: 'Server IP, GPS & Regularization',
    body: 'Captures proxy-resolved IPs and separate Clock-In/Out GPS coordinates with toggleable Google Maps previews, plus transactional regularization workflows.',
  },
  {
    icon: Mail,
    title: 'HTTPS Email Delivery',
    body: 'Branded HTML templates for OTP, welcome, credentials, and password reset delivered via Brevo HTTPS API (avoids SMTP blocks on free cloud hosts).',
  },
  {
    icon: Smartphone,
    title: 'Installable Mobile PWA',
    body: 'Works full-screen on Android and iPhone straight from Chrome or Safari with auto-updates, expandable mobile search, and a floating glass tab bar.',
  },
];

const SHOWCASE_ITEMS = [
  {
    eyebrow: 'Workspace & Social Feed',
    title: 'Live shift timer alongside company announcements',
    description:
      'Employees clock in and out from the dashboard with a real-time session timer while staying caught up on General, Announcement, and Celebration posts. Moderators can pin key updates to the top.',
    bullets: [
      'Real-time elapsed timer with daily timeline bar',
      'Pinned announcements & post type filters',
      'Who’s Out Today, Celebrations & Upcoming Holidays rail on desktop',
    ],
    image: '/screenshots/desktop-home.png',
    alt: 'JustFlow Home Feed and Live Attendance Widget',
  },
  {
    eyebrow: 'Attendance & Location',
    title: 'Calendar-aligned logs with IP and Google Maps preview',
    description:
      'Every calendar day resolves cleanly in priority order — logged sessions, approved leave, company holiday, weekend, or missing weekday — with dates before an employee’s joining date hidden automatically.',
    bullets: [
      'Separate Clock-In & Clock-Out IPs and GPS coordinates',
      'One-click Google Maps pin link + inline map preview toggle',
      'Built-in regularization request & manager/HR approval queue',
    ],
    image: '/screenshots/desktop-attendance.png',
    alt: 'JustFlow Attendance Logs with inline Google Maps preview',
    reverse: true,
  },
  {
    eyebrow: 'Leave & Holidays',
    title: 'Clear leave policies, balances, and approvals',
    description:
      'Admins configure paid or unpaid leave types, initialize annual balances, and manage company holidays. Employees apply for full or half-day leaves with automatic weekend and holiday exclusion.',
    bullets: [
      'Live working-day calculator before submission',
      'Scoped manager approvals with rejection reasons',
      'Company holiday calendar with custom reusable DatePicker',
    ],
    image: '/screenshots/desktop-leave-admin.png',
    alt: 'JustFlow Leave Administration panel',
  },
  {
    eyebrow: 'Access Control',
    title: 'Simple, human-readable 19-permission role matrix',
    description:
      'Non-technical admins can clone or customize roles in seconds using plain-English descriptions. New companies start with 8 self-service defaults on Employee and all 19 permissions on Admin.',
    bullets: [
      'Code-seeded permissions — admins cannot invent broken keys',
      'Or-logic authorization with strict OwnershipGuard scoping',
      'HR can onboard employees without full Role.Manage access',
    ],
    image: '/screenshots/roles-matrix.png',
    alt: 'JustFlow Roles and 19-Permission Matrix drawer',
    reverse: true,
  },
  {
    eyebrow: 'Backend Architecture',
    title: '.NET 10 modular monolith with documented Swagger APIs',
    description:
      'EmployeeService and MediaService stay cleanly separated across DbContexts, CQRS handlers, and PostgreSQL schemas while running behind a single deployable Empo.ApiGateway host.',
    bullets: [
      'Aggregated Swagger docs for Employee & Media services',
      'JWT Bearer auth with single-flight refresh token rotation',
      'Deployed on Docker / Render + Neon PostgreSQL',
    ],
    image: '/screenshots/swagger.png',
    alt: 'EmpoAPI Swagger Documentation',
  },
];

const STACK = [
  '.NET 10',
  'PostgreSQL (Neon)',
  'EF Core 9',
  'MediatR (CQRS)',
  'React 18',
  'Vite 6',
  'Tailwind CSS',
  'TanStack Query',
  'Cloudinary',
  'Brevo API',
  'Docker / Render',
  'Vercel PWA',
];

function BrowserFrame({ src, alt }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-hairline bg-white shadow-[0_20px_50px_rgba(15,23,42,0.10)]">
      <div className="flex items-center gap-1.5 border-b border-hairline bg-slate-50 px-3.5 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
        <div className="ml-3 h-4 flex-1 max-w-[260px] rounded-md bg-slate-200/70" />
      </div>
      <img src={src} alt={alt} className="block w-full object-cover" loading="lazy" />
    </div>
  );
}

export function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-hairline/80 bg-white/85 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-aqua-600 to-tealAccent-600 text-sm font-bold text-white shadow-xs">
              JF
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-tight text-slate-900">JustFlow</p>
              <p className="hidden text-[10px] font-medium text-slate-500 sm:block">
                Multi-Tenant HRMS
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-1.5 sm:gap-2.5">
            <Link
              to="/login?demo=1"
              className="inline-flex items-center gap-1.5 rounded-lg border border-aqua-100 bg-aqua-50 px-2.5 py-2 text-xs font-semibold text-aqua-700 transition-colors hover:bg-aqua-100 sm:px-3.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Login to Demo Company</span>
              <span className="sm:hidden">Demo</span>
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:px-3.5"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Login</span>
            </Link>
            <Link
              to="/register-company"
              className="inline-flex items-center gap-1.5 rounded-lg bg-aqua-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-aqua-700 sm:px-4"
            >
              <Building2 className="hidden h-3.5 w-3.5 sm:block" />
              <span className="hidden sm:inline">Setup Your Company</span>
              <span className="sm:hidden">Setup</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-hairline bg-gradient-to-b from-white via-aqua-50/35 to-canvas">
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-16">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-aqua-100 bg-aqua-50 px-3 py-1 text-xs font-medium text-aqua-700">
              <Layers className="h-3.5 w-3.5" />
              Full-Stack Portfolio Project · .NET 10 + React + PostgreSQL
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              People, attendance &amp; leaves —{' '}
              <span className="bg-gradient-to-r from-aqua-600 to-tealAccent-600 bg-clip-text text-transparent">
                built for real multi-tenant teams
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              JustFlow is an end-to-end HRMS workspace featuring strict tenant isolation, a
              simplified 19-permission RBAC model, timezone-aware auto clock-out, IP &amp; GPS
              location logging, attendance regularization, and an installable mobile PWA.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/login?demo=1"
                className="inline-flex items-center gap-2 rounded-xl bg-aqua-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-aqua-700"
              >
                <Sparkles className="h-4 w-4" />
                Login to Demo Company
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register-company"
                className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50"
              >
                <Building2 className="h-4 w-4 text-aqua-600" />
                Setup Your Company
              </Link>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500">
              <a
                href="https://github.com/SyedAliRizve110/EmpoAPI"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-aqua-700"
              >
                <Github className="h-3.5 w-3.5" />
                Backend (EmpoAPI)
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://github.com/SyedAliRizve110/JustFlowWeb"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-aqua-700"
              >
                <Github className="h-3.5 w-3.5" />
                Frontend (JustFlowWeb)
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://empo-api.onrender.com/swagger"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-aqua-700"
              >
                Live Swagger Docs
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <p className="mt-3 text-[11px] text-slate-400">
              Note: API runs on Render&apos;s free tier — first request after idle may take ~30–50s to wake up.
            </p>
          </div>

          <div className="mx-auto mt-10 max-w-5xl">
            <BrowserFrame
              src="/screenshots/desktop-home.png"
              alt="JustFlow workspace showing live shift timer, company feed, and pinned announcement"
            />
          </div>
        </div>
      </section>

      {/* Engineering Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-aqua-700">
            Under the Hood
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Engineered past basic CRUD
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Built to solve real SaaS backend and product edge cases across two cleanly separated
            repositories.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {HIGHLIGHTS.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="rounded-2xl border border-hairline bg-surface p-5 shadow-xs transition-shadow hover:shadow-sm"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-aqua-50 text-aqua-600">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Screenshot Showcase */}
      <section className="border-y border-hairline bg-white">
        <div className="mx-auto max-w-7xl space-y-20 px-4 py-16 sm:px-6 sm:py-24">
          {SHOWCASE_ITEMS.map((item) => (
            <div
              key={item.title}
              className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12"
            >
              <div className={`space-y-4 lg:col-span-5 ${item.reverse ? 'lg:order-2' : ''}`}>
                <span className="inline-block rounded-full bg-aqua-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-aqua-700">
                  {item.eyebrow}
                </span>
                <h3 className="text-2xl font-bold tracking-tight text-slate-900">{item.title}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{item.description}</p>
                <ul className="space-y-2 pt-1">
                  {item.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2 text-xs text-slate-700">
                      <CalendarCheck2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-tealAccent-600" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`lg:col-span-7 ${item.reverse ? 'lg:order-1' : ''}`}>
                <BrowserFrame src={item.image} alt={item.alt} />
              </div>
            </div>
          ))}

          {/* Mobile PWA Showcase */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-4 lg:col-span-6">
              <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-teal-700">
                Mobile PWA
              </span>
              <h3 className="text-2xl font-bold tracking-tight text-slate-900">
                Installable right on Android &amp; iPhone
              </h3>
              <p className="text-sm leading-relaxed text-slate-600">
                No app store required — employees open JustFlow in Chrome or Safari and tap
                &ldquo;Add to Home Screen.&rdquo; The mobile layout trims secondary desktop cards so
                clock-in and the company feed sit immediately above the fold, complete with an
                expandable search bar and a floating frosted-glass tab pill.
              </p>
              <ul className="space-y-2 pt-1">
                {[
                  'Full-screen standalone launch with custom app icons',
                  'Auto-updates via Workbox service worker on every deploy',
                  'API responses stay live (never served from stale offline cache)',
                ].map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2 text-xs text-slate-700">
                    <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-aqua-600" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-center lg:col-span-6">
              <div className="w-[270px] rounded-[2.5rem] border-[8px] border-slate-900 bg-slate-900 p-1.5 shadow-[0_24px_60px_rgba(15,23,42,0.22)]">
                <div className="mx-auto mb-1.5 h-4 w-20 rounded-full bg-slate-800" />
                <img
                  src="/screenshots/mobile-home.jpg"
                  alt="JustFlow installed as a mobile PWA on iPhone"
                  className="block w-full rounded-[1.9rem] object-cover"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tech Stack */}
      <section className="mx-auto max-w-5xl px-4 py-14 text-center sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Technology Stack
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {STACK.map((tech) => (
            <span
              key={tech}
              className="rounded-full border border-hairline bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs"
            >
              {tech}
            </span>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-r from-aqua-700 via-aqua-600 to-tealAccent-600 px-6 py-12 text-center text-white shadow-lg sm:px-12">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Explore the live workspace
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-aqua-50">
            Jump straight into the sample company to click through attendance, leaves, and RBAC —
            or register your own tenant in under a minute.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/login?demo=1"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-aqua-700 shadow-sm transition-colors hover:bg-aqua-50"
            >
              <Sparkles className="h-4 w-4" />
              Login to Demo Company
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
            >
              <LogIn className="h-4 w-4" />
              Login
            </Link>
            <Link
              to="/register-company"
              className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-slate-900/20 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-900/35"
            >
              <Building2 className="h-4 w-4" />
              Setup Your Company
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-hairline bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6">
          <p>
            Built by <span className="font-semibold text-slate-800">Syed Ali Rizvi</span> ·
            JustFlow HRMS &amp; EmpoAPI
          </p>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/SyedAliRizve110/EmpoAPI"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-aqua-700"
            >
              EmpoAPI
            </a>
            <a
              href="https://github.com/SyedAliRizve110/JustFlowWeb"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-aqua-700"
            >
              JustFlowWeb
            </a>
            <a
              href="https://empo-api.onrender.com/swagger"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-aqua-700"
            >
              Swagger
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
