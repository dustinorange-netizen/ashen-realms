# Stage 07 — first playable story route (0.7.0)

User approved the five-encounter order and Grave Warden guardian. Implementation default: per-character route progress, separate repeatable hunts, proposed location labels retained. No broader lore or new regions are locked.

The story panel shows available, locked, active and cleared nodes. The existing authenticated start endpoint accepts either enemyId (hunt) or routeNode (story), never both. Route selection and unlocks are validated server-side in the existing start transaction. The additive migration attaches nullable route_node to existing combat records with an enemy/node consistency constraint and partial index. Progress is derived from distinct server-confirmed story victories; combat rewards and victory state commit atomically using the existing transaction. Old fights and hunts remain untagged. Replay grants ordinary combat rewards only. No extra story rewards, balance changes, item drops, or equipment. No new assets or dependencies.

Initial UI is a responsive location strip, not the final illustrated world map. Broader region navigation, story dialogue and quest systems remain upcoming. Windows browser review and normal-player balance review are pending. Existing characters start the story at node 1 without losing levels, gold, stats, old encounters or credentials. Backup required before first launch of schema 5.
