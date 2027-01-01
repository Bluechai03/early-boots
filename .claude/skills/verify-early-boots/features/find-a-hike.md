# Find a hike

A visitor learns that this is a demo, sees the coming hikes, gets a suggestion for the kind of hike they want, and opens one.

## Sub-features

- `find-demo` says on the first visit, once, that the company is made up. A strip on every page opens the message again.
- `find-kind` suggests a hike for the kind that the visitor picks, and remembers the pick.
- `find-map` opens a hike from its label on the 3D maps, or from the map itself.
- `find-no-3d` says so when the browser can't show the maps, and lists the hikes instead.
- `find-list` shows each hike's next date, places left and price.
- `find-climbs` compares the climbs at any distance.

## How to get to it (user POV)

- Open the homepage, `/`.
- From a hike page, choose `All hikes` in the top bar.
- Under a hike, choose one of `Other hikes`.

## Driving it with control.mjs

Preconditions:

- `$C launch` or `$C launch --strapi` is up.

- **First visit.** Run `$C visitor phone`, `$C see "This is a demo site"` and `$C shot find-a-hike/first-visit`.
- **Close the message.** Run `$C click button "See the hikes"`, `$C gone "This is a demo site"` and `$C kept`. `early-boots-demo-seen` is `yes`.
- **Not shown again.** Run `$C reload`, `$C gone "This is a demo site"` and `$C shot find-a-hike/homepage full`. The four maps are drawn with their labels, and the list below has four hikes.
- **Open it from the strip.** Run `$C click button "/^Demo site/"`, `$C see "This is a demo site"`, `$C key Escape` and `$C gone "This is a demo site"`.
- **Pick a kind.** Run `$C map`, `$C click button "A hard climb"`, `$C see "/^Our longest and highest hike/"`, `$C map` and `$C shot find-a-hike/kind`. The two fingerprints differ: Hidden Oasis loop is larger and brighter than the others.
- **The pick is remembered.** Run `$C reload` and `$C control button "A hard climb" pressed=true`.
- **Open the suggestion.** Run `$C click link "Open this hike"` and `$C count heading "Hidden Oasis loop" 1`. `$C where` ends in `/hikes/hidden-oasis-loop`.
- **Back to all hikes.** Run `$C click link "All hikes"` and `$C count heading "Hike in the UAE mountains" 1`.
- **Open from a map label.** Run `$C click link "/^Hatta ridge loop 4.8 km/"`, `$C count button "Book for AED 150" 1` and `$C where`. The address ends in `/hikes/hatta-ridge-loop`.
- **The list.** Run `$C open /`, `$C look "#hikes"` and compare it with [the sample hikes](./README.md#the-sample-hikes). Hikes are in order of their next date, and Al Rabi hill says `Full` with its price.
- **Open from the list.** Run `$C click link "/Al Rabi hill Easy/"` and `$C count heading "Al Rabi hill" 1`.
- **Compare the climbs.** Run `$C open /`, `$C slide "Distance walked" 50`, `$C count button "/Al Rabi hill Finished/" 1` and `$C shot find-a-hike/climbs`. Al Rabi hill is 4 km long, so at half of 10.5 km it is finished.
- **Hide a climb.** Run `$C click button "/^Hidden Oasis loop/"`, `$C control button "/^Hidden Oasis loop/" pressed=false` and `$C shot find-a-hike/climb-hidden`. Its shape is gone from the chart.
- **Without 3D.** Run `$C visitor laptop no-3d`, `$C click button "See the hikes"`, `$C see "This browser can’t show the 3D maps. You can still open every hike."`, `$C shot find-a-hike/no-3d` and `$C click link "/^Hatta ridge loop 4.8 km/"`.
- **Private.** Run `$C network`. `outgoing` is empty.

## Gotchas

- While the demo message is open, nothing behind it can be clicked. Close it first for every new visitor.
- Without a remembered pick, `My first hike` is shown as chosen but no map stands out. That is on purpose.
- A hike has several links on the homepage: the map label, the list and the guides. Use the patterns above to pick one.
- Tapping a map instead of its label also opens the hike. `tap-map` can do it, but the place depends on the window size, so look at a `shot` first.
