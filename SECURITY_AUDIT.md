# Limatest Firestore security audit

Branch: `security/firestore-audit`

This document records the security hardening prepared on the audit branch and the validation performed before merging. It does not authorize deployment of Firestore Rules to the production Firebase project.

## Changes prepared

1. **Participant documents (`sesi/{sid}/peserta/{uid}`)**
   - Student-created participant documents use an explicit field allowlist.
   - Student updates use an explicit allowlist, preventing arbitrary extra fields such as `aksesKhusus`.
   - Existing identity fields and token are immutable after creation.
   - Student status transitions are forward-only: `mengerjakan` to `essay`, `selesai`, or `terkunci`; `essay` to `selesai` or `terkunci`.
   - Student answer and review-marker updates are limited to the PG stage; essay answers are limited to the essay stage.
   - The device field can be reassigned by a student only after a teacher has reset it to `null`.
   - Teacher operations on a participant are limited to the session creator, teachers whose profile lists the session subject, or an admin.

2. **Violation logs (`logPelanggaran`)**
   - Create requires the exact expected field set and a corresponding participant record in the referenced session.
   - UID, name, and class must match the signed-in student's profile.
   - The event description is bounded in length; the sequence number is an integer from 1 to 20; timestamp must be server time.
   - Reading/deleting logs is limited to the session creator, teachers assigned to that subject, or an admin.

3. **Session/result authorization**
   - Session creation must identify the current teacher profile as `dibuatOleh`.
   - Session update/delete, package and token access, participant teacher access, result access, and violation-log teacher access are scoped to the session creator or teachers assigned to the session subject; admins retain access.
   - Student access to their own participant record and released result remains supported.
   - Session creator/subject and result session/student identity associations are immutable to teachers; admins retain explicit override capability.

4. **Bank-question authorization**
   - Read access is restricted to the creator, explicitly invited collaborators, and teachers assigned to the same subject (for all bank types). A same-subject teacher may read PTS/ASTS questions but cannot edit them or read their answer keys without an invitation.
   - Cross-subject invited collaborators can read and edit UH, PTS, and ASTS banks.
   - Bank creation is limited to a teacher's assigned subject (admins may create any subject bank). Bank identity fields (creator, type, subject, grade, creation timestamp) are immutable through ordinary updates.
   - Only the creator/admin can change collaborators or archive/delete a bank.
   - Image reads follow bank read access; image writes require bank edit access.
   - Answer-key reads and writes require bank edit access. Orphan answer-key creation is denied.
   - `guru.html`, `beranda.html`, and `sesi.html` query owner, collaborator, and same-subject banks separately so Firestore Rules can authorize each query.
   - New bank creation creates the parent document before uploading images so image write rules can authorize against the parent.

5. **Test reliability**
   - Jest timeout is increased to 20 seconds because emulator initialization on Windows exceeded the default 5 seconds.
   - Regression tests cover participant/session/result authorization, bank access by role and subject, collaborator rules, image/key permissions, and query constraints.

## Known items not changed in this pass

- `/users/{uid}` still permits any authenticated teacher to read any user profile. The monitor page currently loads the student roster by class, but the user schema does not provide a reliable list of all classes taught by each teacher. Restricting this without first adding a trusted class-assignment mapping and changing the roster query would break legitimate monitoring.
- `/hadirHarian` still has broad teacher access.
- Top-level session metadata (`/sesi/{sid}`) remains readable to any signed-in account because current student schedule queries are client-filtered and need a query redesign before the read rule can safely be narrowed.
- A client-created violation log is evidence supplied by the client, not a cryptographically tamper-proof record. For stronger integrity, log creation should move to a trusted backend/Cloud Function.
- Participant nested values (for example answer-map indexes and option ranges) still need validation against the actual session package schema.

## Validation status

- Full Firestore Emulator test suite: **PASS — 4 suites, 51 tests passed, 0 failed** (12 December 2026).
- Local Git working tree: clean; branch synchronized with `origin/security/firestore-audit` at the time of validation.
- Manual end-to-end UI testing with separate teacher accounts has **not** been completed.
- This merge brings the reviewed branch changes into `main`; it does **not** publish/deploy Firestore Rules to the production Firebase project. Production deployment remains a separate step requiring explicit approval and a controlled rollout.
