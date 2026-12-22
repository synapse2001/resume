# Gagan Agarwal — Interactive 3D Portfolio (`gagan-dev.me`)

Interactive 3D driving & flying portfolio and resume for **Gagan Agarwal** (Senior Associate Data Scientist @ American Airlines), built on top of Bruno Simon's open-source [folio-2019](https://github.com/brunosimon/folio-2019) (MIT License).

## Featured Sections
- **Intro:** Knockable 3D physics typography (`GAGAN AGARWAL` / `DATA SCIENTIST`) generated with Three.js `TextGeometry` + Cannon.js.
- **Vehicles:** Default flyable AA-inspired twin-jet airliner (`Plane.js`) with **Drive / Fly** toggle (`P`), contrails, physical collisions, and mobile touch controls.
- **Projects & Impact:** 8 interactive billboard showcases covering American Airlines & HighRadius work impact, VisionAware, Visionary, Sailor, MindPulse, PromptMedia, Artefact, and Ai-Invoice.
- **Information:** India Gate & waving Indian Tricolor flag, career timeline (`activities.png`), and interactive links to X/Twitter, GitHub (`synapse2001`), LinkedIn (`gaganagrawala`), and email.
- **PDF Resume popup:** Quick link to the classic PDF resume (`https://synapse2001.github.io/curriculum_vitae/`).

## Deployment
Automatically built and deployed to **GitHub Pages** (`https://gagan-dev.me`) via `.github/workflows/deploy.yml` on every push to `main`.

## Local Development
```bash
npm install
npm run dev
npm run build
```

## Credits & License
Original 3D engine & assets copyright (c) 2019 Bruno Simon under the MIT License (see `license.md`).
