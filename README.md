# JavaQuest Neural Arena — Collaborative Smart-Tech Web Platform

## What's New in v2.0
1. **Multi-User Network Collaboration**: Any user visiting your public URL can click **"+ Add Question & Answer"** to publish new Java questions, starter templates, and solutions directly to the shared database (`data/custom_questions.json`), automatically syncing across everyone's screen every 15 seconds.
2. **Independent User XP & Progress**: Each visitor's XP, Level, Streak, and code drafts are stored independently in their own browser so users on different networks never overwrite each other's scores.
3. **Smart-Tech Cyber UI & Auto-Setup**: Automatically creates the `data/` folder on startup (no manual `mkdir data` needed).

## Quick Start
```bash
npm install
npm start
```
Open `http://localhost:3000` locally, or expose it publicly with:
```bash
npx cloudflared tunnel --url http://localhost:3000
```
