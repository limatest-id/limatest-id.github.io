# Limatest Firestore security audit (branch only)

Branch: `security/firestore-audit`

This document records the scope of the current hardening pass. It is not a production deployment approval.

## Changes prepared

1. **Participant documents (`sesi/{sid}/peserta/{uid}`)**
   - Student-created participant documents now use an explicit field allowlist.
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

4. **Test reliability**
   - Jest timeout is increased to 20 seconds because emulator initialization on Windows exceeded the default 5 seconds.
   - The bank-question test fixture now includes the required `pembuat` field.
   - The essay regression test uses the application's actual `jawabanEssay` field.

## Known items deliberately not changed yet

- `/users/{uid}` still permits any authenticated teacher to read any user profile. The monitor page currently loads the student roster by class, but the user schema does not provide a reliable list of all classes taught by each teacher. Restricting this without first adding a trusted class-assignment mapping and changing the roster query would break legitimate monitoring.
- `/hadirHarian` still has broad teacher access. Bank soal, gambar, and answer-key access has now been scoped to the creator, invited collaborators, or (for UH only) teachers assigned to the same subject. The related editor, dashboard, and session-scheduling queries were updated to retrieve only those authorized banks.
- Top-level session metadata (`/sesi/{sid}`) remains readable to any signed-in account because the current student schedule queries are client-filtered and need a query redesign before the read rule can safely be narrowed.
- A client-created violation log is still evidence supplied by the client, not a cryptographically tamper-proof record. For stronger integrity, log creation should move to a trusted backend/Cloud Function.
- Participant nested values (for example answer-map indexes and option ranges) still need validation against the actual session package schema.

## Validation status

The edits are committed only to this branch. The full Firestore Emulator test suite has **not yet been rerun after these changes**. Do not deploy or merge until the local emulator tests pass and the remaining access model is reviewed.


## Additional integrity hardening (branch follow-up)

- Session creator (dibuatOleh) and subject (mapel) are immutable to teachers after creation; admins retain explicit override capability.
- Result records retain immutable session (sesi) and student (uid) associations for teachers; admins retain explicit override capability.
- Regression tests cover allowed ordinary session/result edits, denied reassignment attempts, and admin override behavior.

These additions are branch-only and require a fresh local Firestore Emulator run before merge or deployment.


## Bank-question access hardening (branch follow-up)

- Read access is restricted to the creator, explicitly invited collaborators, and teachers assigned to the same subject (for all bank types). A same-subject teacher may read PTS/ASTS questions but cannot edit them or read their answer keys without an invitation.
- Cross-subject invited collaborators can read and edit UH, PTS, and ASTS banks.
- Bank creation is limited to a teacher's assigned subject (admins may create any subject bank). Bank identity fields (creator, type, subject, grade, creation timestamp) are immutable through ordinary updates. Only the creator/admin can change collaborators or archive a bank; only the creator/admin can delete it.
- Image reads follow bank read access; image writes require bank edit access.
- Answer-key reads and writes require bank edit access, which is narrower than question read access for same-subject PTS/ASTS. Orphan answer-key creation is denied. The post-write document lookup supports atomic bank/key creation if used by a client batch.
- `guru.html`, `beranda.html`, and `sesi.html` now query owner, collaborator, and same-subject banks separately so Firestore Rules can authorize each query.
- New bank creation now creates the parent document before uploading images so image write rules can authorize against the parent. The editor uploads new image IDs before removing old image documents.

**Validation required:** run the full Firestore Emulator suite after pulling this branch. These changes have not yet been verified by a fresh local test run and must not be deployed or merged until that run passes and the UI flows are manually checked.
