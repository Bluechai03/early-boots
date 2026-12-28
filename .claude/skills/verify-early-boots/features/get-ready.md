# Get ready

A visitor ticks off what to bring, dresses the hiker who walks with the group, and looks at photos. The choices stay in their own browser.

## Sub-features

- `ready-packing` counts what is packed, for every hike.
- `ready-hiker` changes the visitor's hiker on the page and on the map.
- `ready-remembered` keeps both after loading the page again.
- `ready-photos` opens a photo larger.

## How to get to it (user POV)

- Open any hike and scroll down to `Photos`, `What to bring` and `Make your hiker`.

## Driving it with control.mjs

Preconditions:

- `$C visitor phone`, `$C click button "See the hikes"` and `$C open /hikes/hidden-oasis-loop` have just run.

- **Before.** Run `$C see "0 of 4 packed"` and `$C shot get-ready/before full`.
- **Pack.** Run `$C click button "/^A hat/"`, `$C see "1 of 4 packed"` and `$C control button "/^A hat/" pressed=true`.
- **Dress the hiker.** Run `$C map`, `$C click button "green" 1`, `$C control button "green" 1 pressed=true`, `$C map` and `$C shot get-ready/after`. The person beside the colours has a green hat. The first `green` is the hat, and the second is the bag.
- **See it on the map.** Run `$C click button "See it on the map"`, `$C click button "Zoom in on the group"`, `$C map` and `$C shot get-ready/on-the-map`. The second person, just behind the guide, is the visitor: a green hat and a red shirt. Someone else in the group can have a green hat too.
- **Remembered.** Run `$C reload`, `$C see "1 of 4 packed"`, `$C control button "green" 1 pressed=true` and `$C kept`. `packed` has `A hat`, and the `hat` is `#3ea84a`.
- **The same on another hike.** Run `$C open /hikes/hatta-ridge-loop` and `$C see "1 of 4 packed"`.
- **Everything packed.** Run `$C click button "/^3 litres/"`, `$C click button "/^Shoes/"`, `$C click button "/^Snacks/"` and `$C see "All packed"`.
- **A photo.** Run `$C click button "The valley and mountains in Hatta"`, `$C control button "Close" focused=true` and `$C shot get-ready/photo`. The photo is large and sharp, with its caption.
- **Close the photo.** Run `$C click button "Close"` and `$C count dialog "Photo" 0`.
- **Private.** Run `$C network`. `outgoing` is empty.

## Gotchas

- The packing list goes by name, so an item with the same name on two hikes is packed for both.
- The map is off the screen on a phone while the hiker is changed, so look at it with `See it on the map`.
