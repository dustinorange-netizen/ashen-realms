# Stage 02 candidate — 2026-12-02
- Baseline: Stage 01 commit 9743e30, confirmed by user's successful push screenshot; home and work tests 14/14 each. Original Stage 01 ZIP used to construct a targeted patch; existing append-only logs deliberately excluded from replacement. Repository visibility and 2FA not independently verified.
- v0.2.0: additive schema 002, local registration and sign-in/out, password hashing, random hashed sessions, strict origin checks, bounded request sizes and authentication work; account UI. No cloud resources provisioned.
- Linux Node 22.16.0: 24/24 automated tests (14 foundation, 10 authentication/migration), 12/12 live HTTP smoke checks. Windows and actual browser verification pending. No public deployment or paid services.
- Local auth is a prototype, not a production identity system. No recovery, email verification, distributed throttling or real account data. Production identity decision and secure HTTPS sessions required. Each PC uses its own local database.
- Next: test on Windows, confirm register/login/reload/logout, commit reviewed patch; Stage 03 characters/classes with server-side account ownership.
