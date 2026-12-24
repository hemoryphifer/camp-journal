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

- [ ] After the update, my week 1 notes, photos and draft are still there
- [x] I can save a note with a site and see the site on it
- [x] The Site box still has its value after saving, and after closing and reopening the app
- [x] Starting a new trip to replace an earlier one clears the Site box
- [ ] I can change a note's text and site, and the change is still there after reopening
- [ ] Cancelling an edit, or closing the app during one, leaves the note as it was
- [ ] An edit cannot leave a note with no text and no photo
- [ ] If I delete a note and confirm, it stays gone after reopening
- [ ] If I cancel a delete, the note stays
- [ ] If saving an edit or a delete fails, the note is unchanged and I see a message (automated test)
- [ ] A download that mixes old and new files is refused, and the old version keeps working (automated test)
