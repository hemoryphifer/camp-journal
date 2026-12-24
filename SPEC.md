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
 
- [x] In airplane mode, I can start a trip, save a note with a photo and see it in the list
- [x] After closing and reopening the app, the note and photo are still there
- [x] If I type, close the app without saving and reopen it, my text and photo are still there
- [x] Tapping save with no photo and no text (or only spaces) does nothing
- [x] If I tap save before starting a trip, I am asked to start one and my text stays
- [x] If a trip is active and I tap start, I am asked to confirm, and cancelling keeps the current trip
- [x] If I remove an unsaved photo and reopen the app, it stays removed
- [x] If a save fails, my text stays on screen and I see a message (checked by automated test only)
 
