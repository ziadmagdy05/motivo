MOTIVO — FRONTEND RENDERING EXTENSION

This patch adds src/app/resources only. It does not replace or remove any existing route, CSS, backend or environment configuration. No package installation is required beyond the project's existing dependencies.

Install: extract the archive into C:\Users\Ziad\motivo\frontend (or copy src/app/resources from the extracted directory). Open http://localhost:3000/resources. All service reports and guides are accessible from that index. Optionally add a link to /resources in the existing navigation/footer.

Existing CSR / new SSR / new SSG / new ISR (60-second revalidation):
Zeiad — /fleet — /resources/fleet/live — /resources/fleet/guide — /resources/fleet/snapshot
Mohab — /admin/maintenance — /resources/operations/live — /resources/operations/guide — /resources/operations/snapshot
Mahmoud — /admin/licenses — /resources/accounts/live — /resources/accounts/guide — /resources/accounts/snapshot
Nagham — /admin/payments — /resources/billing/live — /resources/billing/guide — /resources/billing/snapshot
Salah — /admin/rental-contracts — /resources/handover/live — /resources/handover/guide — /resources/handover/snapshot
Anan — /support — /resources/concierge/live — /resources/concierge/guide — /resources/concierge/snapshot
Karim — /reviews — /resources/insights/live — /resources/insights/guide — /resources/insights/snapshot

The SSR routes read the HTTP-only session token during each server request, pass it to the existing API gateway, do not cache protected responses, and display counts/status summaries only. The guide pages have no server-side request-dependent fetch. The ISR routes read only public vehicles, branches or reviews and never pass a session token. These public references can lag by a revalidation interval; they are not authoritative for booking or billing. When a service is unavailable the pages show an error, not invented data.

Verification: keep API gateway and all backend services running. Stop the Next dev server, then run `npx tsc --noEmit` and `npm run build` from frontend. Confirm new /live routes are dynamic and /guide routes are static; /snapshot routes should be prerendered with 60-second revalidation. If Cache Components is enabled in next.config, these route-segment exports require adapting to the newer model. This source-only bundle did not include that config. Run `npm run start` for production-mode ISR testing; use a fresh request after 60 seconds and allow regeneration to complete. Compare the generated timestamp. No production build was run in the patch generation environment, because the installed dependencies and local services are on your laptop. Do not claim successful runtime verification before testing.
