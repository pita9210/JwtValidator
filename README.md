# JWT Decoder & Validator

A small cross-platform Electron app written in TypeScript to decode and validate JSON Web Tokens (JWTs) locally. The renderer provides a friendly UI to paste a JWT, inspect header/payload/signature, and validate signature using an HMAC-SHA256 secret.

## Features

- Decode JWT header, payload and signature
- Validate HMAC-SHA256 signatures using a secret key
- Local processing only — no token data is sent to external servers
- Cross-platform packaging via `electron-builder`

## Prerequisites

- Node.js (recommended: Node 18+)
- npm (bundled with Node) or an alternative package manager that supports npm scripts

## Quick start

Open a terminal in the project root and install dependencies:

```powershell
npm install
```

### Run in development

This project includes a convenient `dev` script that runs TypeScript in watch mode and starts Electron once the main build is available.

```powershell
npm run dev
```

Alternatively, you can build and run the app directly:

```powershell
npm run build
npm start
```

### Build for production

Build the TypeScript output:

```powershell
npm run build
```

Then package installers using `electron-builder` via the provided scripts:

```powershell
# Windows
npm run build:win

# macOS
npm run build:mac

# Linux
npm run build:linux

# Build all targets
npm run build:all
```

Note: packaging requires platform-specific toolchains for some targets (e.g., codesigning on macOS). See `electron-builder` docs for platform prerequisites.

## Useful scripts

- `npm run dev` — watch build and launch Electron for development
- `npm run build` — compile main and renderer TypeScript output (runs `build:main` and `build:renderer`)
- `npm start` — build and start Electron
- `npm run watch` — run `tsc --watch` (useful for incremental compile)
- `npm run lint` — run ESLint on TypeScript sources
- `npm run type-check` — run TypeScript type-checking without emitting
- `npm run clean` — remove `dist` artifacts

## Project layout

A high-level view of the repository structure:

```
src/
  main.ts             # Electron main process entry (TypeScript)
  preload.ts          # Preload script
  renderer/
    app.ts            # Renderer app logic (TypeScript)
    index.html        # Renderer HTML
    styles.css        # Renderer styles
assets/               # Icons and static assets
build/                # Packaging helpers (macOS entitlements, etc.)
dist/                 # Output artifacts (after build)
package.json
tsconfig.json
tsconfig.renderer.json
README.md
```

## Security note

This application performs token decoding and signature validation locally in the renderer process. Be cautious with secrets: do not paste production secrets into tools unless you trust the environment. For production systems, validate tokens on a secure backend.

## Contributing

Contributions, bug reports and feature requests are welcome. Please open an issue or pull request with a clear description of the change.

## License

MIT
