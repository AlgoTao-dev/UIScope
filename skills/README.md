# Agent Skills

| 路径 | 说明 |
| --- | --- |
| `uiscope-ux-optimize/` | UX 诊断与架构轮优化（通用、库无关） |

每个技能目录含 `SKILL.md`；`uiscope-ux-optimize` 另含 `scripts/uiscope.mjs`，将 argv 转发至包内 `bin/uiscope.js`。包根 `package.json` 的 `contributes.chatSkills` 与 `pi.skills` 指向本目录，形态对齐 [Modern Web Guidance](https://github.com/googlechrome/modern-web-guidance)。