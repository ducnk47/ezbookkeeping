# Generated browser QA artifacts

Files here are produced by:

```bash
npm run browser:qa          # full suite (includes new user registration)
npm run browser:qa:smoke    # skip registration (faster, fewer side effects)
```

Outputs:

- `browser-qa-report.md` — human-readable summary
- `browser-qa-report.json` — machine-readable details

Override base URL:

```bash
BASE_URL=http://127.0.0.1:8081 npm run browser:qa
```

Do not commit these files if you treat them as local CI artifacts; remove this README from ignore lists if you prefer to keep reports out of git.
