# Called to Code classroom

The private classroom is served by `api/course.js` at `/calledtocode/classroom` through a Vercel rewrite. No links appear on the homepage or sales page. HTML responses are marked noindex, nofollow, noarchive and no-store.

There are 15 written vibe coding lessons across five modules: creative briefing, AI prompting, visual direction, interactions, AI-assisted debugging, scope and data decisions, versioning, testing, and publishing. Includes exercises, a protected downloadable workbook, and browser-local progress and notes. No Zoom recordings, meeting URL, schedule, or personal instructor tool list have been supplied. The classroom explains that meeting details are provided separately.

Password checks happen on the server. The access file stores salted scrypt password verification data and a hash of a high-entropy session token, not the password or usable session token. Login sets a Secure, HttpOnly, SameSite=Strict cookie. Signed-out responses never include lesson content. Purchase verification and individual student accounts are not implemented: this is shared-password access, provided separately after payment.

The `private` directory is outside the published static folder. It is bundled only with the Vercel function. Lesson content is AES-256-GCM encrypted in the repository and decrypted only after successful authentication, using a key derived from the high-entropy course password. Do not replace the generated password with a weak password. Losing the password means losing the ability to decrypt the lesson content. Keep it in your password manager.

To generate a new password, run `node scripts/rotate-course-password.cjs` locally. Enter the existing password at the hidden prompt. Save the displayed new password privately, commit both changed JSON files, and push to deploy. Rotation revokes previous passwords and session tokens. Do not put the password in HTML, GitHub, a commit message, or a public checkout confirmation.

Run `node scripts/test-course.cjs` from the project root to check access behavior and lesson rendering. Tests substitute test-only credentials in memory and do not alter production access data.

## Versions

V1 is preserved in `course-versions/v1/`, including its original renderer, encrypted lesson bundle, and matching access verifier. V2 is the active course for fashion designers, visual artists, and other creatives who are new to coding and want to build apps with AI. It uses direct technical instructions, a worked commission brief builder example, and lets students choose their own product ideas. Lessons cover requirements, tool setup, prompting, design revisions, validation, testing, debugging, data decisions, backups, and deployment. V2 has separate browser-local notes and progress so it does not overwrite V1 notes. Password access remains unchanged.

Examples include a fashion collection planner, interior-design room brief, photography shoot planner, and illustration commission brief. Students can choose their own app idea.
