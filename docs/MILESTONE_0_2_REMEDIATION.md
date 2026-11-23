# VAYURA — Milestone 0.2 Blueprint Remediation

**Purpose**: Consolidate the audit findings for the remaining four blueprint documents (`SECURITY_PLAN.md`, `TESTING_STRATEGY.md`, `IMPLEMENTATION_ROADMAP.md`, `DECISIONS.md`), identify contradictions with the first five documents, and record remediation actions. This document references the master audit in **[Architecture Audit](file:///d:/Vayura/docs/ARCHITECTURE_AUDIT.md)** and serves as the definitive checklist for aligning all blueprints with the approved MVP architecture.

---

## Findings & Remediation Table

| Document | Issue | Severity | Resolved? | Remediation Action |
| :--- | :--- | :---: | :---: | :--- |
| **SECURITY_PLAN.md** | Auth uses NextAuth.js (conflicts with Supabase RLS) | **CRITICAL** | No | Replace NextAuth.js with native Supabase Auth; update all auth flow examples and RLS policy usage. |
| **SECURITY_PLAN.md** | Rate‑limit middleware hard‑depends on Upstash Redis (mandatory) | **HIGH** | No | Mark Redis as optional; fallback to in‑memory rate limiting for MVP. |
| **TESTING_STRATEGY.md** | Target of 500+ tests (unit + integration + E2E) unrealistic for 21‑day MVP | **MEDIUM** | No | Reduce to focused coverage: 100% unit tests for AQI engine + critical integration tests; defer Playwright matrix to post‑MVP. |
| **IMPLEMENTATION_ROADMAP.md** | Days 1‑3 include Turborepo init and separate Express worker deployment | **CRITICAL** | No | Remove Turborepo scaffold; consolidate into a single Next.js App Router project; drop Express worker in favor of Vercel Cron route handlers. |
| **IMPLEMENTATION_ROADMAP.md** | Redis provisioning listed as mandatory infrastructure item | **HIGH** | No | Change to optional "enhancement" with justification; ensure core MVP runs without Redis. |
| **DECISIONS.md** | ADR‑009 (NextAuth) and ADR‑015 (dual deployment) contradict approved architecture | **CRITICAL** | No | Archive ADR‑009/015 as superseded; add new ADR‑042 documenting Supabase‑first auth and unified deployment. |
| **DECISIONS.md** | Inconsistent DB table naming across ADRs (users vs profiles vs user_profiles) | **MEDIUM** | No | Adopt canonical schema defined in Architecture Audit (see Section 12) and update all ADRs accordingly. |
| **DECISIONS.md** | Turborepo monorepo recommendation conflicts with single‑repo MVP | **MEDIUM** | No | Replace Turborepo recommendation with flat Next.js repo; keep optional `packages/aqi-engine` if needed. |
| **SECURITY_PLAN.md** | System prompt lacks explicit injection boundary markers for GenAI | **LOW** | No | Wrap user context in `<user_context>` XML tags as recommended in Audit (Finding SEC‑02). |
| **SECURITY_PLAN.md** | No explicit secret‑scanning pre‑commit hook described | **LOW** | No | Add gitleaks/husky hook as per Audit (Finding SEC‑02). |

*Only items marked **CRITICAL** must be addressed before any code work proceeds. All other items are actionable during the MVP development sprint.*

---

## Open Decisions

| Decision ID (ADR) | Description | Stakeholder Action |
| :--- | :--- | :--- |
| **ADR‑042** (new) | Adopt native Supabase Auth and deprecate NextAuth.js. | Approve and update implementation plan. |
| **ADR‑043** (new) | Make Upstash Redis optional; define fallback strategy. | Approve optional status. |
| **ADR‑044** (new) | Consolidate roadmap to single‑repo schedule; remove Turborepo steps. | Approve revised timeline. |
| **ADR‑045** (new) | Update test scope to MVP‑focused coverage. | Approve test reduction. |

---

## Next Steps
1. **Update `ARCHITECTURE_AUDIT.md`** with a *Remediation Status* table (automated below). 
2. Stakeholders review and approve the new ADRs (42‑45). 
3. Once approved, the development team proceeds to implement the documented changes in code.

---

*This remediation document is version‑controlled alongside the blueprint files and should be referenced in any future architectural reviews.*