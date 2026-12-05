# Ashen Realms — Stage 06.6 Grounded Combat Animation Polish

Version: **0.6.6**  
Date: **2026-12-02**

## Historical changes

- Corrected the articulated Assassin forearm-and-dagger layers around their actual elbow pivots. The left and right pivots were moved to the real elbow attachment edges rather than the incorrect upper-arm coordinates.
- Refined the grounded idle guard and attack, retaliation, hurt, victory, defeat and flee choreography.
- Replaced actor-level transforms that moved the nameplate with artwork-only movement.
- Added Shadow Strike combo choreography when the server returns both the ability result and enemy retaliation in one response.
- This stage was presentation-only; combat logic, authentication, progression and saved state were unchanged. No database migration was introduced; schema remains 4.

## Outcome

Stage 06.6 was superseded by the Stage 06.7 final articulated attempt, which the user rejected after browser review. Stage 06.8 retired that articulated rig in favor of full-body pose-based animation. The original rig assets remain preserved for rollback/reference.
