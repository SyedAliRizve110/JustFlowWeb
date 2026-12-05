# JustFlow — Task 1.1 Explanation & Code Walkthrough

This document explains everything set up in **Phase 1, Task 1.1** (`C:\Users\aliri\source\repos\JustFlowWeb`) — including Git initialization, Vite + React (plain JavaScript) configuration, Tailwind CSS **Aqua Crisp Light** theme tokens, and the production build verification.

---

## 1. Git Repository Initialization

Inside `C:\Users\aliri\source\repos\JustFlowWeb`, Git was initialized as a standalone repository (separate from `EmpoAPI`) with the remote wired to GitHub:

```powershell
git init
git remote add origin https://github.com/SyedAliRizve110/JustFlowWeb.git
git branch -M main
```

- **Why:** Keeps frontend (`JustFlowWeb`) and backend (`EmpoAPI`) version control independent while allowing both folders to be open in the same workspace.
- **`.gitignore`:** Excludes `node_modules/`, `dist/`, `dist-ssr/`, `.env` / `.env.local` / `.env.*.local`, log files, and local editor files so secrets and build artifacts are never committed.

---

## 2. Package Manifest (`package.json`)

Defines the project metadata, npm scripts, and all core dependencies required by `Docs/ImplementationPlan.md`:

```json
{
  "name": "justflow-web",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

### Installed Dependencies & Roles
| Package | Purpose |
|---|---|
| `react`, `react-dom` | React 18 UI runtime |
| `react-router-dom` | Client-side routing and protected route guards |
| `@tanstack/react-query` | Server state caching, invalidation, and optimistic updates |
| `@tanstack/react-table` | Headless table logic for `<DataTable />` |
| `@radix-ui/react-dialog` | Accessible dialog/drawer primitives (`<FormDrawer />`, `<ConfirmDialog />`) |
| `lucide-react` | Crisp outline icon set |
| `axios` | HTTP client instances for `EmployeeService` and `MediaService` |
| `react-hook-form`, `zod`, `@hookform/resolvers` | Schema-validated forms |
| `dayjs` | Lightweight date formatting and UTC/local time calculations |
| `vite`, `@vitejs/plugin-react` | Fast ES-module dev server and production bundler |
| `tailwindcss`, `postcss`, `autoprefixer` | Utility-first styling and vendor prefixing |

---

## 3. Vite Configuration (`vite.config.js`)

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
```

- **`@` Alias:** Maps `@/...` imports directly to `./src/...` (e.g., `import App from '@/app/App'`) so imports stay clean regardless of folder depth.
- **`port: 5173` & `strictPort: true`:** Ensures the dev server always runs on `http://localhost:5173`, matching the CORS origin allowed by `EmpoAPI` (`EmployeeService` and `MediaService`).

---

## 4. Environment Template (`.env.example`)

```env
VITE_EMPLOYEE_API_URL=https://localhost:7208
VITE_MEDIA_API_URL=https://localhost:7286
```

- Provides the default local HTTPS base URLs for the two backend microservices. Developers copy this to `.env.local` (ignored by Git) when running locally.

---

## 5. Tailwind CSS & Aqua Crisp Light Tokens

### `tailwind.config.js`

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8FAFC',
        surface: '#FFFFFF',
        hairline: '#E2E8F0',
        aqua: {
          50: '#ECFEFF',
          100: '#CFFAFE',
          500: '#06B6D4',
          600: '#0891B2',
          700: '#0E7490',
        },
        tealAccent: {
          500: '#14B8A6',
          600: '#0D9488',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
```

- **`content`:** Scans `index.html` and all `.js` / `.jsx` files under `src/` to tree-shake unused CSS in production.
- **Custom Colors:**
  - `canvas` (`#F8FAFC`): Low-glare light page background.
  - `surface` (`#FFFFFF`): Card, table, and drawer backgrounds.
  - `hairline` (`#E2E8F0`): Subtle `1px` borders.
  - `aqua-600` (`#0891B2`) / `aqua-700` (`#0E7490`) / `aqua-50` (`#ECFEFF`): Primary brand Aqua CTAs, hover states, and soft active nav tints.
  - `tealAccent-500` (`#14B8A6`): Accent color for progress indicators and balance bars.

### `postcss.config.js`

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

- Connects Tailwind CSS and Autoprefixer into Vite's CSS pipeline.

### `src/index.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html,
  body {
    background-color: #F8FAFC;
    color: #0F172A;
    font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  }
}

@layer utilities {
  .tabular-nums {
    font-variant-numeric: tabular-nums;
  }
}
```

- **`@layer base`:** Sets the Aqua Light canvas background (`#F8FAFC`), high-contrast slate text (`#0F172A`), and `Inter` font globally.
- **`@layer utilities` (`.tabular-nums`):** Keeps numbers fixed-width so live shift timers, worked hours, dates, and leave balances never jitter when digits change.
- **`@layer components` (`.status-pill-*`):** Pre-styled semantic badges matching `Docs/Architecture.md` (`success` Emerald, `warning` Amber, `danger` Rose, `info` Sky, `neutral` Slate).

---

## 6. HTML Shell, Favicon & React Entry Point

### `index.html`

- Loads the `Inter` Google Font (`400`, `500`, `600`, `700`), links `/favicon.svg`, applies `bg-canvas text-slate-900 antialiased` to `<body>`, and mounts `/src/main.jsx` into `<div id="root"></div>`.

### `public/favicon.svg`

- Minimal Aqua (`#0891B2`) rounded square icon with a white flow wave and Teal (`#14B8A6`) accent dot.

### `src/main.jsx`

```jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '@/app/App';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

- Imports `App` via the `@/` alias and loads `src/index.css` so Tailwind styles apply app-wide.

### `src/app/App.jsx`

- Minimal Aqua Light placeholder card confirming the workspace boots cleanly until Task 1.4/1.5 wires `QueryClientProvider`, `AuthProvider`, and `router.jsx`.

---

## 7. Build Verification

Running `npm install` followed by `npm run build` (`vite build`) compiled 27 modules cleanly with zero errors and produced the production bundle in `dist/`.
