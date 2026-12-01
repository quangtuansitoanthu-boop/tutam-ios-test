# Warm reader defaults

Outcome: first-time visitors use the existing light site theme; PDF opens in warm mode and ebook opens on cream paper. Preserve explicit theme/paper choices. No production deployment in this change.

Evidence: layout already defaults to light, PDF visualMode starts at default, ebook background/fallback starts at white.

Reviewed scope: change reader defaults, persist PDF paper toggle, preserve saved ebook paper and dark site behavior. Test fresh dark-OS context, saved preferences, PDF toggle/reopen, and existing reader contracts. No database changes.

Complete locally: ebook cream matches PDF warm background (#f4ecd8); PDF defaults to sepia and saves the toggle on device. Guide updated. 82 reader tests and 2 focused browser tests pass; typecheck 0 errors (26 pre-existing editor CSS warnings), build passes. Old white-default assertion updated to the requested cream default. Final browser rerun waited for another worktree to release port 8787 without interrupting its process. Not committed or deployed.
