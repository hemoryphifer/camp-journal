# Week 1 spec: quick note
 
**Goal:** Save something I notice at a campsite in under 30 seconds, with no signal.
 
## In scope
 
- One screen with a start trip button, a text box, an add photo button and a save button
- Each note records the time automatically and belongs to the current trip
- If a trip is already active, tapping start asks me to confirm before starting a new one
- Whatever I type is kept as a draft automatically, before I tap save
- One photo per note, and a note can be a photo with no text
- An unsaved photo is kept in the draft, like the text
- A button to remove the unsaved photo
- A list of saved notes from all trips, newest first
- A small version number on the screen
- Opens from the iPhone Home Screen in airplane mode
 
## Out of scope for week 1
 
Editing or deleting notes, sync, accounts, search, maps, trip details and AI.
 
## Done when

Passed on iPhone from the Home Screen icon on 2026-12-24.
 
- [x] In airplane mode, I can start a trip, save a note with a photo and see it in the list
- [x] After closing and reopening the app, the note and photo are still there
- [x] If I type, close the app without saving and reopen it, my text and photo are still there
- [x] Tapping save with no photo and no text (or only spaces) does nothing
- [x] If I tap save before starting a trip, I am asked to start one and my text stays
- [x] If a trip is active and I tap start, I am asked to confirm, and cancelling keeps the current trip
- [x] If I remove an unsaved photo and reopen the app, it stays removed
- [x] If a save fails, my text stays on screen and I see a message (checked by automated test only)
 

# Week 2 spec: fix mistakes and record the site

**Goal:** Record which site a note is about, and correct or remove a note, with no signal.

## In scope

- An optional Site box. It keeps its value after saving and reopening, and clears when a new trip replaces an earlier one
- Each saved note shows its site, if it has one
- Each saved note has an Edit button to change its text and site
- Each saved note has a Delete button that asks me to confirm
- An edited note keeps its original time, and the app records when it was edited
- A deleted note is erased (text, site and photo) and leaves a hidden "deleted" record for later sync
- Week 1 notes and drafts survive the update
- An update is used only if all its files are from the same version

## Out of scope for week 2

Changing a saved note's photo, moving a note to another trip, restoring deleted notes, keeping an unfinished edit after the app closes, search, filtering, sync, export, accounts, maps, trip details and AI.

## Done when

Checked on iPhone in airplane mode unless noted.

- [x] After the update, my week 1 notes, photos and draft are still there
- [x] I can save a note with a site and see the site on it
- [x] The Site box still has its value after saving, and after closing and reopening the app
- [x] Starting a new trip to replace an earlier one clears the Site box
- [x] I can change a note's text and site, and the change is still there after reopening
- [x] Cancelling an edit, or closing the app during one, leaves the note as it was
- [x] An edit cannot leave a note with no text and no photo
- [x] If I delete a note and confirm, it stays gone after reopening
- [x] If I cancel a delete, the note stays
- [x] If saving an edit or a delete fails, the note is unchanged and I see a message (automated test)
- [x] A download that mixes old and new files is refused, and the old version keeps working (automated test)

# Week 3 spec: export and back up notes

**Problem:** The phone holds the only copy. Losing it, or deleting the Home Screen app, loses every note.

**Goal:** Copy notes and photos off the phone whenever the app is open with a signal, without getting in the way of offline use.

## Slice 1: export to a file

- An Export button makes one readable file with every note's date, site, text and photo, and opens the iPhone share sheet, where I can save it to iCloud Drive
- The screen shows when I last exported and how many notes changed since
- Works with no signal, and for testers too
- Deleted notes are not in the file. Loading a file back into the app is out of scope

## Slice 2: cloud backup, for my phone only

Testers use the app without it.

- One-way backup, phone to Cloudflare: notes in a D1 database, photos in R2 storage
- Only my phone can use it: a long random backup key, entered once in the app and saved as a secret in Cloudflare, never in the repo
- Backup runs while the app is open: at launch, after a save, edit or delete, and when the signal returns
- The screen shows how many notes are not backed up yet, and any backup failure
- Sending the same note twice does not create a copy
- An edit updates the backed-up note. A delete erases its text, site and photo there too
- Existing notes are included in the first backup
- Saving, editing and deleting work the same with no signal or no key

## Out of scope for week 3

Restoring from the backup, two-way sync, a second device, accounts, end-to-end encryption (Cloudflare and my Cloudflare account can read the backup), Background Sync, and trip screens and search (after backup works).

## Done when

Checked on iPhone unless noted.

Slice 1:

- [ ] In airplane mode, I can export and save the file through the share sheet
- [ ] The file opens in the Files app and shows every note with its site, text and photo
- [ ] Cancelling the share sheet does not count as an export
- [ ] A failed export shows a message and changes no notes (automated test)

Slice 2:

- [ ] Notes saved in airplane mode are backed up after I turn the signal on and open the app
- [ ] The count of notes not backed up reaches zero, and the notes and photos are visible in the Cloudflare dashboard
- [ ] With the signal off, the app saves as before and shows what is waiting
- [ ] An edit and a delete both reach the backup
- [ ] A request without the right key is refused (automated test)
- [ ] An interrupted or repeated backup leaves one complete copy of each note (automated test)
- [ ] A failed backup keeps the note on the phone and shows a message (automated test)
