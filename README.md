# Vijay portfolio patches

Base commit 1c12aa7 in vijaaaayyyy/vjstory77. Start with a clean checkout. Extract this folder as vj-patches inside the repository. From the repository root run npm ci and npm run dev. Keep the dev server running. In a second terminal apply one step at a time. Each patch contains exact file paths, removed lines (-) and added lines (+). Check the browser before committing each step. If git apply --check fails, stop and compare your checkout to the base and preceding steps.

## 01-remove-chat

Changes index.html, src/socialbook.css, src/socialbook.ts

~~~sh
git apply --check vj-patches/01-remove-chat.patch
git apply --index vj-patches/01-remove-chat.patch
~~~

Check the original headline, illustration and time-based greeting. The green chat box should be gone.

~~~sh
git commit -m "01-remove-chat"
~~~

## 02-timeline

Changes index.html, src/journey.css, src/socialbook.ts

~~~sh
git apply --check vj-patches/02-timeline.patch
git apply --index vj-patches/02-timeline.patch
~~~

Scroll to My journey. Look for four entries and a continuous thread. Edit placeholder dates and copy in index.html after applying all patches.

~~~sh
git commit -m "02-timeline"
~~~

## 03-dissolve

Changes src/journey.css, src/socialbook.ts

~~~sh
git apply --check vj-patches/03-dissolve.patch
git apply --index vj-patches/03-dissolve.patch
~~~

Scroll slowly in both directions. Check that the hero dissolves and the timeline appears. Try reduced motion for an instant transition.

~~~sh
git commit -m "03-dissolve"
~~~

## 04-branches

Changes index.html, src/journey.css, src/socialbook.ts

~~~sh
git apply --check vj-patches/04-branches.patch
git apply --index vj-patches/04-branches.patch
~~~

Click, tap or press Enter and Space. Check that each card toggles independently, links work and the two club roles share one heading.

~~~sh
git commit -m "04-branches"
~~~

## 05-book

Changes index.html, src/journey.css, src/socialbook.ts

~~~sh
git apply --check vj-patches/05-book.patch
git apply --index vj-patches/05-book.patch
~~~

Expand the last card. Scroll past it, open the book, turn a page and return to the cover. Press Escape to go back. Try the Diary shortcut and repeat on mobile.

~~~sh
git commit -m "05-book"
~~~
