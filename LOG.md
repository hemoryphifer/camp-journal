# Builder log
 
## Where I am now
 
- **Stage:** Weeks 1 and 2 done (version 10), checked from the iPhone Home Screen. Failure and update cases are checked by automated tests.
- **Next step:** Test export on iPhone.

## Plan
 
| Week | Learn | Build | Status |
|---|---|---|---|
| 1 | Agent workflow: plan, execute, review | Quick note screen, saving on the phone, offline test on iPhone | Done |
| 2 | Spec-driven development | Site field, edit and delete, data model ready for sync | Done |
| 3 | Context and delegation | Export, cloud backup, then trips and search | Spec drafted |
| 4 | Verification: tests, code review, CI | Tests for lost connections, repeat syncs, failed uploads | Not started |
| 5 | Evals | AI note tidy-up and "next time, bring" list | Not started |
| Before 6 | Designing for real use | Design and usability pass | Not started |
| 6 | Shipping safely | Deploy, protect data, use it for a trip | Not started |
 
Pace: about 4 to 5 hours a week (unconfirmed estimate).
 
## Decisions
 
| Date | Decision | Why |
|---|---|---|
| 2026-12-24 | Build a camping journal app | Personal interest |
| 2026-12-24 | Capture entries at the campsite | Record things as I notice them |
| 2026-12-24 | Offline in the first slice | Campgrounds often have poor signal |
| 2026-12-24 | Web app on the iPhone Home Screen | No app store setup |
| 2026-12-24 | Claude is build partner and instructor | Learn while building |
| 2026-12-24 | A trip starts with a button | My choice |
| 2026-12-24 | No editing or deleting in week 1 | Keep the slice small |
| 2026-12-24 | Build in Claude Code | Work has moved to files and code |
| 2026-12-24 | Confirm before replacing an active trip | An accidental tap would split a trip, and week 1 has no editing |
| 2026-12-24 | One photo per note; a photo alone can be saved | Keeps the screen small, and a photo can be the whole note |
| 2026-12-24 | The draft keeps an unsaved photo | Losing it would be losing a note |
| 2026-12-24 | The list shows all trips | Filtering can wait |
| 2026-12-24 | Show a version number | To tell which deploy the phone is running |
| 2026-12-24 | Type the site number in the note; no site field yet | Finding notes about one site matters most later; see how this works first |
| 2026-12-24 | Plain HTML, CSS and JavaScript with IndexedDB and a service worker, on Cloudflare Workers static assets | No build step, readable offline code, and the app gets its own origin |
 
| 2026-12-24 | Cloudflare deploys from `claude/happy-hawking-a1h7k3`, with preview builds off | One stable address for the phone without merging unreviewed code into `main` |
| 2026-12-24 | A trip is `id` and `startedAt`; a note is `id`, `tripId`, `createdAt` and `text` | Only what week 1 needs or would be painful to add later |
| 2026-12-24 | The newest trip is the active one | No end button, so a separate marker could only fall out of step |
| 2026-12-24 | Draft photo lives in IndexedDB; photos are resized to 1600 px JPEG | `localStorage` is too small for photos; redrawing drops location data |
| 2026-12-24 | Add a remove photo button | A wrong photo would otherwise stay in the draft |
| 2026-12-24 | Keep automated checks in the repo, using Playwright | So each later change can be checked |
| 2026-12-24 | Merge week 1 into `main` and deploy from `main` | `main` should hold the working app before new work starts |
| 2026-12-24 | Week 2 adds a site field, then editing, then deleting | Finding notes about one site matters most, and mistakes need fixing |
| 2026-12-24 | Deleting erases the content and keeps a hidden record | Sync needs to know it was deleted, without holding on to the photo |
| 2026-12-24 | Export to a file first, then cloud backup | Export protects notes soonest; cloud backup removes the need to remember |
| 2026-12-24 | Testers get no cloud backup | They don't need it, and it would put their data in my storage |

## Curriculum changes
 
| Date | Change | Why |
|---|---|---|
| 2026-12-24 | Project switched from a feedback tool to a camping journal | Personal interest |
| 2026-12-24 | Offline moved into week 1 | Notes are captured at the campsite |
| 2026-12-24 | Sync runs while the app is open | No Background Sync on iPhone web apps |
| 2026-12-24 | Saving on the phone moved from week 2 to week 1 | Week 1 can't pass without it |
 
| 2026-12-24 | Claude explains why decisions were made instead of quizzing me first | My preference |
| 2026-12-24 | Start week 2 without a real-use trial first | My choice |
| 2026-12-24 | Week 2 grows from the data model alone to include edit and delete | Sync in week 3 depends on how they are recorded |
| 2026-12-24 | Add a design and usability pass before week 6 | Design once the features are settled, before using it on a trip |
| 2026-12-24 | Week 3 starts with export before sync | My choice after comparing the two |

## Session log
 
### 2026-12-24
 
- **Did:** Chose the project, agreed the week 1 spec and created the repo.
- **Learned:** Acceptance criteria should pass or fail visibly. I spotted that closing the app before saving could lose a note.
- **Stuck on:** Nothing yet.
- **Next:** Review Claude Code's first plan.

### 2026-12-24, plan review

- **Did:** Reviewed the week 1 plan, asked whether to build full CRUD from the start and added a trip confirmation to the spec.
- **Learned:** Preventing a mistake can be a smaller change than adding edit and delete to fix it.
- **Stuck on:** Nothing yet.
- **Next:** Approve the revised plan.
 

**Camp use, in my words (input for later weeks):** site conditions (space, paving, level, trees), nearby bathrooms, playground and amenities, other sites to consider, to-dos such as buying wood, and second thoughts after a day or two. Later, I most want to find the notes about one site.

### 2026-12-24, step 1

- **Did:** Approved the plan. Claude wrote the offline shell and checked it in desktop Chromium. I skipped the offline prediction and have not reviewed the code yet.
- **Learned:** To be filled in after review.
- **Stuck on:** GitHub write access blocked the first push; fixed.
- **Next:** Review the code, deploy and test on iPhone.

**Cloudflare setup:** Connected `camp-journal` only. Setup had no production branch field, so the first builds ran from `main` and failed. Switched the branch afterward; a new push is needed to start a build.

### 2026-12-24, step 2

- **Did:** Step 1 deployed and passed the iPhone offline test. Chose when to save the draft. Claude wrote the text box and autosave.
- **Learned:** Saving on every change doesn't depend on the app getting a chance to run something as it closes.
- **Stuck on:** Nothing yet.
- **Next:** Test the draft on iPhone, closing right after the last letter.

### 2026-12-24, step 3

- **Did:** Draft test passed on iPhone. Worked on the data fields, then Claude showed an answer and wrote step 3.
- **Learned:** Each note needs its own ID.
- **Stuck on:** Listing the other fields a note needs.
- **Next:** Test step 3 on iPhone and review how a save works in `app.js` and `db.js`.

### 2026-12-24, step 4

- **Did:** Step 3 passed on iPhone. Claude wrote photo support. I skipped the draft storage question.
- **Learned:** To be filled in after review.
- **Stuck on:** Nothing yet.
- **Next:** Test camera and library photos offline on iPhone.

### 2026-12-24, step 5

- **Did:** Step 4 passed on iPhone. Claude added the remove photo button and automated tests.
- **Learned:** A camera shot taken in the app does not appear in the Photos app, so the app holds the only copy.
- **Stuck on:** Nothing yet.
- **Next:** Full run of every "Done when" item on iPhone.

### 2026-12-24, step 6

- **Did:** Remove photo and the full "Done when" run passed on iPhone.
- **Learned:** Saving on every change protects a draft. A check should look at what is stored as well as what is on screen.
- **Stuck on:** Nothing open.
- **Next:** Review how a save works in `app.js` and `db.js`, then plan week 2. Known gaps: no backup or export, no edit or delete, no site field.

### 2026-12-24, site field bug

- **Did:** Tested version 6 on iPhone in Safari. Notes saved but showed no site.
- **Learned:** Safari and the Home Screen app keep separate data.
- **Stuck on:** Not reproduced in desktop Chromium. Suspected cause, unconfirmed: the phone cached new and old files together.
- **Next:** Deploy version 7, which downloads every file again, and retest from the Home Screen.

### 2026-12-24, correction

- **Did:** Found that the earlier iPhone tests ran in Safari. Version 7 shows the site on notes.
- **Learned:** A Safari pass does not show the Home Screen app works. They keep separate data.
- **Stuck on:** Nothing open.
- **Next:** Rerun the week 1 checks and the site field checks from the Home Screen icon.

### 2026-12-24, Home Screen run

- **Did:** The week 1 checks and the site field checks passed from the Home Screen icon.
- **Learned:** Test where the app will actually be used.
- **Stuck on:** Nothing open.
- **Next:** Decide on the mixed-files fix, then editing.

### 2026-12-24, editing

- **Did:** Version 8, the mixed-files fix, worked on iPhone. Claude wrote note editing.
- **Learned:** An update should be used only when all its files belong together.
- **Stuck on:** Nothing open.
- **Next:** Test editing on iPhone.

### 2026-12-24, delete

- **Did:** Editing passed on iPhone in airplane mode. Claude wrote delete.
- **Learned:** A deleted note needs a record that it was deleted, so sync doesn't bring it back.
- **Stuck on:** Nothing open.
- **Next:** Test delete on iPhone. For the design pass: large photos make the list slow to scroll.

### 2026-12-24, week 2 done

- **Did:** Delete and the remaining week 2 checks passed on iPhone.
- **Learned:** Check an update on top of real data, and in the place the app is used.
- **Stuck on:** Nothing open.
- **Next:** Week 3 spec. Still no backup: the phone holds the only copy.

### 2026-12-24, export

- **Did:** Compared cloud backup, Supabase and export. Claude wrote the export button.
- **Learned:** A web app can't write to iCloud on its own, so saving there goes through the share sheet.
- **Stuck on:** Nothing open.
- **Next:** Check on iPhone that the share sheet accepts the file and the file opens in Files.
