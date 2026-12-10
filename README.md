# PhysicsSolver

PhysicsSolver is a small, responsive web app for school physics problems. Students can enter a problem or upload a photo, then review a structured solution with formulas and a physics sketch.

## Features

- Russian and English interface, light and dark themes, responsive layout.
- Text entry and JPG, PNG, or WEBP photo upload with preview.
- Structured AI endpoint for recognizing and solving a problem from text or an image.
- Demo mode for a limited set of common formulas. It labels its limits and asks for clarification instead of claiming to solve unknown problems.
- Detailed, school-style solutions with an independent AI review. When review finds a likely error, the solver revises the result and runs a final review (up to three model calls).
- A local arithmetic and response-structure checker adds visible verification notes.
- Result steps, known values, SVG diagrams, edit-and-resolve, copy, print-to-PDF, local history, and on-device feedback.
- No build step or npm packages. Requires Node.js 20 or newer. Google Fonts and MathJax load from CDNs; the page remains usable if they are unavailable.

## Run locally

```bash
node server.mjs
```

Open http://localhost:4173. Change the port with the `PORT` environment variable.

Run the demo solver checks:

```bash
node qa.mjs
```

## Enable AI and photo recognition

Copy `.env.example` to `.env`, fill in the provider settings, and export them to the server environment before starting the app. For example, in PowerShell:

```powershell
$env:OPENAI_API_KEY = "your-key"
$env:AI_MODEL = "gpt-4o-mini"
node server.mjs
```

The optional `AI_BASE_URL` points to an OpenAI-compatible API root; the server appends `/chat/completions`. Keep credentials on the server. Problem text and uploaded photos are sent to the configured AI provider when AI is enabled.

## Demo coverage

The local demo solver handles common patterns for Newton's second law, free fall, inclined planes, solid and liquid pressure, heat, and Ohm's law. It is intentionally limited. It is not a substitute for the configured AI service and does not claim to solve arbitrary problems. With AI configured, a second model pass checks the proposed solution; a possible error triggers a correction and a third review. The local checker evaluates simple arithmetic and response structure. These checks reduce errors but do not guarantee scientific correctness.

## Project structure

```text
physics-solver/
├── app.js          # Interface interactions and demo solver
├── index.html      # Landing page and result view mount points
├── server.mjs      # Static server, input validation, and AI pipeline
├── lib/
│   ├── prompts.mjs       # Solver, reviewer, and correction prompts
│   └── verification.mjs  # Local arithmetic and structure checks
├── styles.css      # Responsive styles and theme
├── qa.mjs          # Dependency-free demo checks
├── .env.example    # AI configuration template
└── package.json
```
