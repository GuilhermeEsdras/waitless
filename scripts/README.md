# scripts

Small helpers for the daily loop. Run them from anywhere; each one moves to the repository root
first.

```text
scripts
├── up.sh                  Start the container runtime and services, install the toolchain and web deps
├── sleep.sh               Stop containers, API, web dev server and Gradle daemon (keeps data)
├── clean.sh               Remove everything that can be rebuilt, to free disk space
├── api-against-cloud.sh   Run the API locally against the cloud services in .env (prod profile)
└── render-env.sh          Build the API's deploy environment file from .env, without printing secrets
```

| Script | Options |
|---|---|
| `up.sh` | none |
| `sleep.sh` | `--quit` also quits OrbStack |
| `clean.sh` | `--yes` skips the prompt, `--purge` deletes instead of moving to the Trash, `--deep` also clears Gradle, pnpm and Docker build caches |
| `api-against-cloud.sh` | `DEMO_ENABLED=true` turns the demo bot on |
| `render-env.sh` | none; writes `.secrets/render.env` (gitignored) |

None of them touches source code, `.env`, `.secrets/` or Git history.
