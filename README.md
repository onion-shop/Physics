# PhysicsSolver

PhysicsSolver is a small, responsive web app for school physics problems. Students can enter a problem or upload a photo, then review a structured solution with formulas and a physics sketch.

## Features

- Russian and English interface, light and dark themes, responsive layout.
- Text entry and JPG, PNG, or WEBP photo upload with preview.
- Structured AI endpoint for recognizing and solving a problem from text or an image.
- Demo mode for a limited set of common formulas. It labels its limits and asks for clarification instead of claiming to solve unknown problems.
- Result steps, known values, SVG diagrams, copy, print-to-PDF, and local history.
- No frontend dependencies. Requires Node.js 20 or newer.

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

The local demo solver handles common patterns for Newton's second law, free fall, inclined planes, solid and liquid pressure, heat, and Ohm's law. It is intentionally limited. It is not a substitute for the configured AI service and does not claim to solve arbitrary problems. The AI prompt requests unit and arithmetic checks, but the prototype does not independently verify every AI-generated result.

## Project structure

```text
physics-solver/
├── app.js          # Interface interactions and demo solver
├── index.html      # Landing page and result view mount points
├── server.mjs      # Static server and private AI API route
├── styles.css      # Responsive styles and theme
├── qa.mjs          # Dependency-free demo checks
├── .env.example    # AI configuration template
└── package.json
```
