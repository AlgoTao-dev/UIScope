# Skill runner

This directory ships with the agent skill, not the full UIScope scanner.

| File | Role |
| --- | --- |
| `uiscope.mjs` | Forwards argv to `@algotao/uiscope` CLI (`bin/uiscope.js`) when the package is installed in the project |

**Without** a local `devDependency`, agents should run:

```bash
npx -y @algotao/uiscope <subcommand> …
```

Scan logic, presets, and reports live in the npm package; the skill body (`../SKILL.md`) describes workflow and guardrails.

**Updates** (CLI only, not in SKILL.md): `uiscope install` compares `.uiscope-version` in the skill folder and refreshes when the running CLI is newer; `uiscope version --check` queries npm; `install --force` overwrites regardless.