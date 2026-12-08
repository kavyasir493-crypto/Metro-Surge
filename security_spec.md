# Security Spec — Metro Surge Admin Real Ads

## 1. Data Invariants
- `/ads/{adId}` documents MUST strictly contain only the 18 allowed fields from `firebase-blueprint.json`.
- Only verified admins (`arvindtomar201185@gmail.com` with `email_verified == true`, or listed in `/admins/{uid}`) may create, edit, pause/activate, or delete ad campaigns.
- `mediaUrl` (when `image` or `video`) and `targetUrl` MUST strictly match `^https?://.+` (blocking `javascript:` and `data:` payloads).
- `adClient` (Start.io App ID) and `adSlot` (Start.io Ad Tag) MUST match Start.io ID formats when `mediaType == 'startio'`.
- `createdBy` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` MUST equal `request.time`.
- Non-admin reads (`get` and `list`) on `/ads` are restricted strictly to `resource.data.active == true`.
- Verified signed-in viewers may only increment `impressions` or `clicks` by exact `+1` on active ads; no other fields may be modified.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated create on `/ads/test_ad` -> DENIED
2. Non-admin verified user create on `/ads/test_ad` -> DENIED
3. Spoofed admin email with `email_verified: false` -> DENIED
4. Shadow/ghost field injection (`{ ..., isSuperAdmin: true }`) -> DENIED
5. `javascript:alert(1)` in `targetUrl` or `mediaUrl` -> DENIED
6. Oversized `title` (> 80 chars) or oversized `adId` (> 64 chars) -> DENIED
7. Negative or out-of-bounds `rewardVotes` (0 or 999999) or `durationSec` (0 or 300) -> DENIED
8. Non-zero `impressions` / `clicks` on initial create -> DENIED
9. Spoofed `createdBy` UID mismatch on create -> DENIED
10. Client-supplied `createdAt` / `updatedAt` timestamp mismatch -> DENIED
11. Mutating `createdBy` or `createdAt` during update -> DENIED
12. Non-admin `list` query without `where('active', '==', true)` (scraping paused/draft ads) -> DENIED
