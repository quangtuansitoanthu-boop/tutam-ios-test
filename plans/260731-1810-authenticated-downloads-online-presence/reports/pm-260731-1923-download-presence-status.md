# Download and Presence Status

## Summary

Feature code, migration, UI, tests, docs and independent review complete. Staging and production D1 migration applied. GitHub Actions deployed production successfully; verifier and Browser smoke passed.

## Evidence

| Area | Status | Evidence |
|---|---|---|
| Download gate | Complete | guest 401; user/CTV/admin allowed; five UI paths guarded |
| Public access | Complete | PDF reader/audio playback paths unchanged |
| Presence | Complete | 60s heartbeat, 120s window, atomic D1 slots, kill switch |
| PWA/mobile | Complete | physical v37 JS/CSS paths; 320px no overflow |
| Automated gates | Complete | build 19/19; Worker 57/57; check/build/diff pass |
| Review | Complete | final reviewer approved |
| Staging migration | Complete | `0008-active-visitors.sql` applied remotely |
| Production migration | Complete | `0008-active-visitors.sql` applied remotely; additive only |
| Production deploy | Complete | GitHub Actions run `30631195762` passed deploy and verifier |

## Next Steps

1. Monitor D1 write usage and presence accuracy after real traffic.
2. Keep D1 migration as a manual prerequisite before schema-dependent pushes.

## Unresolved Questions

- None.
