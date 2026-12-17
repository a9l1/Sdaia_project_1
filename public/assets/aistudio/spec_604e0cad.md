# Technical Specification Document (SPEC)
**Project:** College Library Study Room Booking & Exam Closure Tool (Prototype v1.0)  
**Document Version:** 1.0  
**Language:** English (Specification) / Arabic-only RTL (Application UI)  
**Target Environment:** Client-Side Prototype / Proof of Concept (Zero External Dependencies)  

---

## 1. Architecture & Tech Stack Overview

Because this v1.0 release is an interactive prototype designed for operational validation with **zero hosting or licensing costs ($0)** and **no external service integrations**, it will be built as a self-contained, client-side web application.

* **Architecture:** Single-Page Application (SPA) with local state persistence (`localStorage`) pre-populated with controlled seed/mock data, plus a "Reset Demo Data" utility for repeated testing.
* **UI Framework & Styling:** React + Tailwind CSS (configured strictly for Arabic RTL layout `dir="rtl"`, `lang="ar"`).
* **Authentication Simulation:** Replaced by a persistent **Top-Bar Role Switcher** allowing instant toggling between:
  * **Student Mode (طالب):** Simulates a logged-in student (e.g., *Student ID: 44100231 - أحمد العتيبي*).
  * **Librarian Mode (أمين المكتبة):** Simulates an authorized library operator.
* **External Integrations:** None. No SMS gateways, university SSO, or cloud databases are connected in v1.0.

---

## 2. Business Logic & Operational Constraints

All time calculations must strictly adhere to the college's local timezone (e.g., `Asia/Riyadh`, UTC+3).

### 2.1 Operating Hours & Slot Granularity
* **Operating Window:** `08:00` to `22:00` (10:00 PM) daily.
* **Slot Granularity:** Fixed **1-hour blocks** (14 slots per day: `08:00-09:00`, `09:00-10:00`, ..., `21:00-22:00`).

### 2.2 Booking Rules & Quotas
* **Advance Booking Window:** Students may book slots from the current day up to **7 calendar days in advance** (`Today` through `Today + 6 days`).
* **Daily Quota Cap:** Maximum **2 hours (2 slots) per student per calendar day** across all rooms combined.
  * *Formula:* $\sum \text{Duration}(\text{Active Bookings for Student on Date } D) \le 2\text{ hours}$.
  * Cancelled bookings (`Cancelled`) and exam-revoked bookings (`Closed due to Exams`) immediately release their hours back into the student's daily quota for Date $D$.
* **Modification & Cancellation Cutoff:** Students can modify or cancel a `Confirmed` booking **no later than 30 minutes prior** to the slot's start time ($T_{\text{now}} \le T_{\text{start}} - 30\text{ min}$). Within 30 minutes of start time, edit/cancel actions are locked.
* **Past Slots:** Slots whose start time has already passed ($T_{\text{start}} \le T_{\text{now}}$) are disabled for new bookings.

### 2.3 Exam Mode & Flexible Closure Logic
When a Librarian triggers a room closure (either for a single room or all rooms, immediately or for a scheduled date/time range):
1. **New Bookings Blocked:** The affected room(s) and time slots are marked `Closed` and cannot be booked by students.
2. **Flexible Handling of Existing `Confirmed` Bookings:** The Librarian must explicitly select one of two policies before confirming closure:
   * **Option A — Auto-Cancel Existing Bookings (إلغاء الحجوزات القائمة تلقائياً):** Overlapping `Confirmed` bookings transition to `Closed due to Exams`, freeing the slots and restoring the students' 2-hour daily quota.
   * **Option B — Preserve Existing Bookings (الإبقاء على الحجوزات القائمة ومنع الجديد فقط):** Overlapping `Confirmed` bookings remain active and valid; only unbooked slots are locked against new reservations.

---

## 3. Data Models & Mock Seed Data

Data is stored in browser `localStorage` under a versioned namespace (`library_proto_v1`) using the following schemas:

### 3.1 `Room` Entity (Seeded with 6 Rooms)
```json
{
  "id": "room-101",
  "name": "غرفة المذاكرة 1",
  "floor": "الدور الأول",
  "capacity": 4,
  "status": "Available" // "Available" | "Closed"
}
```
* **Seed Data Specification (6 Rooms):**
  1. `غرفة المذاكرة 1` — الدور الأول — 4 مقاعد
  2. `غرفة المذاكرة 2` — الدور الأول — 4 مقاعد
  3. `غرفة المذاكرة 3` — الدور الأول — 6 مقاعد
  4. `غرفة المذاكرة 4` — الدور الثاني — 4 مقاعد
  5. `غرفة المذاكرة 5` — الدور الثاني — 6 مقاعد
  6. `غرفة المذاكرة 6` — الدور الثاني — 8 مقاعد

### 3.2 `Booking` Entity
```json
{
  "id": "bk-9001",
  "studentId": "44100231",
  "studentName": "أحمد العتيبي",
  "roomId": "room-101",
  "date": "2026-12-16",
  "startHour": 10, // Integer 8 to 21 (represents 10:00 - 11:00)
  "status": "Confirmed", // "Confirmed" | "Cancelled" | "Closed due to Exams"
  "createdAt": "2026-12-16T08:15:00+03:00"
}
```

### 3.3 `ClosureRule` & `AuditLog` Entities
```json
{
  "id": "cls-501",
  "scope": "ALL", // "ALL" | specific roomId
  "date": "2026-12-17",
  "startHour": 8,
  "endHour": 22,
  "policyApplied": "AUTO_CANCEL", // "AUTO_CANCEL" | "PRESERVE_EXISTING"
  "reason": "فترة الاختبارات النهائية",
  "isActive": true
}
```
```json
{
  "id": "log-301",
  "timestamp": "2026-12-16T09:00:00+03:00",
  "action": "ENABLE_EXAM_CLOSURE", // "ENABLE_EXAM_CLOSURE" | "REOPEN_ROOMS"
  "targetRooms": ["room-101", "room-102", "..."],
  "policyApplied": "AUTO_CANCEL",
  "affectedBookingsCount": 2
}
```

---

## 4. UI Views, Access Control & Validation Rules

The entire interface must be rendered in **Arabic only** (`RTL`), responsive across mobile (`360px+`) and desktop viewports.

### 4.1 Global Top Navigation Bar
* **App Title:** نظام حجز غرف المذاكرة — مكتبة الكلية
* **Role Switcher Toggle:** `[ وضع الطالب ]` | `[ وضع أمين المكتبة ]`
* **Demo Reset Button:** `[ إعادة ضبط البيانات التجريبية ]` (restores default seed data for testing).

### 4.2 Student Views (Visible only in `Student` Mode)
1. **Booking & Availability View (استعراض وحجز الغرف):**
   * **Header Indicator:** Displays remaining daily quota for the selected date (e.g., *"رصيدك المتبقي لهذا اليوم: ساعتان من أصل ساعتين"*).
   * **Date Selector:** Horizontal strip or dropdown for the 7-day window (`Today` to `Today + 6`).
   * **Room Cards/Grid:** Displays each of the 6 rooms with **Room Name**, **Floor (الدور)**, **Capacity (عدد المقاعد)**, and 1-hour time slots (`08:00` – `22:00`).
   * **Slot Visual States:**
     * `متاح` (Available - Green/Selectable)
     * `محجوز` (Booked by others or self - Disabled)
     * `مغلق للاختبارات` (Closed - Red/Disabled with lock icon)
   * **Client-Side Guardrails:** Prevents selecting a slot if the student already has 2 hours booked on that date, displaying a clear Arabic alert.
2. **My Bookings View (حجوزاتي):**
   * Lists the student's active (`Confirmed`) and historical (`Cancelled`, `Closed due to Exams`) bookings.
   * Shows **Modify (تعديل)** and **Cancel (إلغاء)** buttons *only* if `Current Time <= Slot Start Time - 30 minutes`. Otherwise, displays *"انتهت مهلة التعديل (قبل الموعد بـ 30 دقيقة)"*.

### 4.3 Librarian Views (Visible only in `Librarian` Mode)
1. **Librarian Control Panel (لوحة إدارة الغرف والاختبارات):**
   * **Live Room Matrix:** Displays all 6 rooms, their floor, capacity, current operational status (`متاحة` / `مغلقة`), and count of active bookings for the selected date.
   * **Exam Closure Modal / Drawer (إغلاق الغرف / وضع الاختبارات):**
     * **Target Selection:** All rooms (`جميع الغرف`) or specific room(s).
     * **Timing:** Immediate (`إغلاق فوري لليوم`) or Scheduled (`إغلاق مجدول` by selecting date and hour range).
     * **Conflict Policy Radio Group (Mandatory):**
       * *Option 1:* إلغاء الحجوزات القائمة تلقائياً وإعادة الرصيد للطلاب (`AUTO_CANCEL`).
       * *Option 2:* الإبقاء على الحجوزات القائمة ومنع الحجوزات الجديدة فقط (`PRESERVE_EXISTING`).
     * **Preview Counter:** Before confirming, displays exact count of existing `Confirmed` bookings that will be impacted.
   * **Reopen Action (إعادة فتح الغرف):** One-click toggle to deactivate closure rules and restore room availability.
   * **Operational Audit Log (سجل الإجراءات التشغيلية):** Chronological table showing closure/reopen timestamps, affected rooms, chosen policy, and count of affected bookings.

---

## 5. Verification & Acceptance Test Matrix

To pass QA sign-off, the prototype must satisfy 100% of the following automated/manual test cases:

| Test ID | Scenario | Expected System Behavior | Pass Criteria |
| :--- | :--- | :--- | :--- |
| **TC-01** | **2-Hour Daily Quota Enforcement** | Student books 2 separate 1-hour slots on the same day, then attempts to book a 3rd slot. | 3rd booking is blocked; remaining daily balance shows `0 ساعات`. |
| **TC-02** | **30-Minute Cutoff Enforcement** | Student attempts to cancel/modify a booking starting in 20 minutes vs. a booking starting in 45 minutes. | 20-min booking buttons are disabled; 45-min booking cancels successfully and restores 1 hour to quota. |
| **TC-03** | **Exam Closure — Auto-Cancel Policy** | Librarian closes Room 1 for today selecting `AUTO_CANCEL` while Student has a confirmed booking. | Room 1 becomes `Closed`; new bookings fail; Student's booking changes to `Closed due to Exams` and quota is restored. |
| **TC-04** | **Exam Closure — Preserve Policy** | Librarian closes Room 2 for today selecting `PRESERVE_EXISTING` while Student has a confirmed booking at 14:00. | Student's 14:00 booking remains `Confirmed`; all other unbooked slots in Room 2 become `Closed` to new bookings. |
| **TC-05** | **7-Day Window & Operating Hours** | Inspect available dates and time slots on the booking screen. | Only 7 days (Today + 6) are accessible; slots strictly span `08:00` to `22:00` in 1-hour increments. |
| **TC-06** | **Data Isolation & Role Switching** | Switch between Student and Librarian via the top switcher. | Student sees only room availability and own bookings; Librarian sees full room status and closure controls. |