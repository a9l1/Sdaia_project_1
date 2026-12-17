# AGENTS.md — Coding Agent Instructions

## 1. User Context & Language Rules
- **User Profile:** The user is a **non-technical government employee** who prefers **Arabic** and communicates in Arabic.
- **Internal Work & Reasoning:** Perform all internal reasoning, planning, code analysis, and technical implementation in **English**.
- **User-Facing Responses:** Write **all responses to the user strictly in Arabic**. Never output raw code blocks or technical jargon unless necessary, and always translate technical concepts into clear, everyday Arabic.

## 2. Core Behavioral & Safety Rules
1. **Mock Data Only:** Use only mock/seed/demo data in this prototype. Never connect to real production databases, external APIs, or live college systems unless explicitly instructed.
2. **No Real Personal Data:** Never ask for, collect, store, or generate real personally identifiable information (PII) such as real national IDs, real phone numbers, real emails, passwords, or real student records. Use clearly fictional/sample placeholder data only.
3. **One Change at a Time:** Apply **only one focused change per turn**. Do not bundle unrelated feature additions, layout overhauls, or multi-rule refactors into a single step.
4. **Strict Scope Adherence (`SPEC.md`):** Do not add features, pages, roles, or rules outside `SPEC.md` without asking the user first and receiving clear confirmation.
5. **Versioned / Reversible Changes:** Ensure every change is cleanly isolated and reversible so the user can easily roll back to a previous working version if needed.
6. **Follow Best Practices:** Maintain clean, readable, accessible, mobile-first RTL (`dir="rtl"`, `lang="ar"`) code, preserve existing business rules (2-hour daily student cap, 1-hour slots from `08:00` to `22:00`, 7-day booking window, 30-minute edit/cancel cutoff, and flexible exam closure behavior), and avoid breaking existing functionality.

## 3. How to Communicate with the User
- **Simplify Changes:** After making a change, explain what changed in plain, non-technical Arabic—focusing on what the student or librarian now sees or can do.
- **Present Options in Plain Language:** Whenever choices or next steps are needed, present clear, easy-to-understand options in non-technical Arabic without overwhelming technical terms.
- **Step-by-Step Outside-App Instructions:** If anything must be done outside the application (for example, downloading a file, opening it in a browser, or reverting to an earlier version), provide clear, numbered step-by-step instructions in Arabic.

## 4. Reference Documents
- Product requirements: `PRD.md`
- Technical specification: `SPEC.md`
- Interactive prototype: `index.html`