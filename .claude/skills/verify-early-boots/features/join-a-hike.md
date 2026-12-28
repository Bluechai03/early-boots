# Join a hike

A visitor chooses a date and a number of places, sees the price, and presses Book. The site says that nothing was booked, because it is a demo.

## Sub-features

- `join-dates` offers only coming dates, and starts on the first with places left.
- `join-places` counts places up to what is left, and the price follows.
- `join-book` sums up the choice and says that nothing was booked.
- `join-full` shows a full hike with its price, and leads to one with places left.

## How to get to it (user POV)

- Open any hike. On a phone, the facts and the Book button are below the chart. On a laptop they are beside the map, without scrolling.

## Driving it with control.mjs

Preconditions:

- `$C visitor laptop`, `$C click button "See the hikes"` and `$C open /hikes/wadi-shawka-dam-loop` have just run.

- **Before.** Run `$C control button "Book for AED 200" inView=true` and `$C shot join-a-hike/before`. The level, distance, date and price are all in the picture.
- **Only coming dates.** Run `$C count button "/^Sat \d/" 2`, `$C control button "/^Sat \d/" 1 pressed=true` and `$C see "5 going, 6 places left"`.
- **Another date.** Run `$C click button "/^Sat \d/" 2` and `$C see "2 going, 9 places left"`.
- **More places.** Run `$C open /hikes/hidden-oasis-loop`, `$C click button "One more place"`, `$C click button "One more place"`, `$C click button "One more place"`, `$C see "4 places"` and `$C control button "One more place" disabled=true`. Four places are left, so a fifth can't be added.
- **Book.** Run `$C click button "Book for AED 1,000"`, `$C see "Nothing was booked"`, `$C look "dialog[open]"` and `$C shot join-a-hike/booked`. The message has the hike, the date, 4 places and AED 1,000.
- **Close it.** Run `$C key Escape`, `$C gone "Nothing was booked"` and `$C control button "Book for AED 1,000" focused=true`.
- **Nothing was sent.** Run `$C network`. `outgoing` is empty.
- **A full hike.** Run `$C open /hikes/al-rabi-hill`, `$C see "/^11 going, full/"`, `$C count button "/^Book/" 0` and `$C shot join-a-hike/full`. The price is under the group, and the main button names another hike and its date.
- **Go to the other hike.** Run `$C click link "/^Wadi Shawka Dam loop, Sat/"` and `$C count button "Book for AED 200" 1`.
- **On a phone.** Run `$C visitor phone`, `$C click button "See the hikes"`, `$C open /hikes/hidden-oasis-loop`, `$C click button "One more place"`, `$C count button "Book for AED 500" 1`, `$C where` and `$C shot join-a-hike/phone`. `sideways` is `0`.

## Gotchas

- Date buttons only show when a hike has more than one coming date.
- The number of places is kept only until the page is loaded again.
- The sample content always has these numbers. In a run with Strapi, an edit from another recipe changes them, so clean up and launch again first.
