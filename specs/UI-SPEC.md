# HSA/FSA Checker UI (Angular standalone)

1. One standalone component, `hsa-checker.component.ts`, with an inline template and styles.
2. Calls `POST /api/check`, `/api/parse` and `/api/scan` on `http://localhost:3000` with HttpClient, using the field names in SPEC.md exactly.
3. Three inputs: an item box, a receipt textarea, and a barcode (UPC) box that takes typing or a USB scanner (which types the digits, then Enter).
4. Each input has its own submit button, a loading state, and a plain error message if the call fails.
5. Status badge: ELIGIBLE green, NEEDS_LMN amber, INELIGIBLE red, always with the word, never color alone.
6. Show `reason` in plain English, with `sanitizedInput` below it.
7. Receipt results list each item with its own badge.
8. Accessible: a label on every field, visible focus, usable at 200% zoom.
9. Sends nothing anywhere but the local API; saves nothing.
10. Non-goals: no routing, no login.
11. Show a count of the eligible items from the receipt.
