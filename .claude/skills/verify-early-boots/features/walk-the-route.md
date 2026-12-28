# Walk the route

A visitor sees the route on a 3D map with the group on it, and moves the group to see the time, distance, height and light at any place.

## Sub-features

- `walk-slider` moves the group with the height chart, by pointer or keyboard.
- `walk-jumps` goes to the highest point, the steepest part or sunrise.
- `walk-play` walks the route by itself until it's stopped.
- `walk-map` turns the map, zooms in, and moves the group to a place that is tapped.
- `walk-colours` shows height, steepness or natural colours, and remembers the choice for the next hike.
- `walk-no-3d` still works in a browser without 3D.

## How to get to it (user POV)

- Open any hike. On a phone the map is at the top with the chart below it. On a laptop the facts are beside them.

## Driving it with control.mjs

Preconditions:

- `$C visitor phone`, `$C click button "See the hikes"` and `$C open /hikes/wadi-shawka-dam-loop` have just run.

- **Before.** Run `$C map` and `$C shot walk-the-route/before`. The picture shows the map, the route, the group, and the labels `Start` and `Highest point`.
- **Move with the chart.** Run `$C slide "Your place on the route" 50` and `$C map`. The value is about `100`, and the fingerprint differs from the last one.
- **Move with the keyboard.** Run `$C key End` and `$C control slider "Your place on the route" "valueText=/^10:15 am, 8.1 km/"`.
- **Jump from the chart.** Run `$C click button "Highest point" 2` and `$C control slider "Your place on the route" "valueText=/474 m high$/"`.
- **Jump from the map.** Run `$C click button "Start"` and `$C control slider "Your place on the route" "valueText=/^6:45 am, 0 km/"`.
- **Before sunrise.** Run `$C map` and `$C shot walk-the-route/start`. The sky is darker than at the highest point, and the light is `Getting light`.
- **Sunrise.** Run `$C click button "/^Sunrise/"`, `$C control slider "Your place on the route" "valueText=/^7:/"` and `$C map`.
- **Walk.** Run `$C click button "Walk"`, `$C control button "Stop" pressed=true`, `$C click button "Stop"` and `$C control button "Walk" pressed=false`. Then run `$C control slider "Your place on the route"` twice: the group is past where it started, and doesn't move between the two.
- **Turn.** Run `$C map`, `$C click button "Turn left"`, `$C map`, `$C drag-map 80` and `$C map`. All three fingerprints differ.
- **Zoom in.** Run `$C click button "Zoom in on the group"`, `$C control button "Zoom in on the group" pressed=true`, `$C map` and `$C shot walk-the-route/zoomed-in`. The people are large enough to see their colours.
- **Colours.** Run `$C click button "Steepness"`, `$C see "Very steep"`, `$C map` and `$C shot walk-the-route/steepness`.
- **The colours stay for the next hike.** Run `$C open /hikes/hatta-ridge-loop`, `$C control button "Steepness" pressed=true` and `$C kept`. `colours` is `steepness`.
- **Without 3D.** Run `$C visitor phone no-3d`, `$C click button "See the hikes"`, `$C open /hikes/wadi-shawka-dam-loop`, `$C see "This browser can’t show the 3D map. The height chart still works."`, `$C slide "Your place on the route" 50` and `$C shot walk-the-route/no-3d`. The chart still moves.

## Gotchas

- The buttons walk the group there instead of jumping, so wait with `control ... valueText=`. Reading the slider straight after a click gives a place on the way.
- `Highest point` is both a label on the map and a button under the chart. The label is 1 and the button is 2. The label can be hidden behind the edge of the map after turning.
- The page opens with the group already a part of the way up, not at the start.
- A tap on the map only moves the group near the route line. `tap-map` can do it, but look at a `shot` first to choose the place.
- A hike without a 3D map gets its chart from heights typed in by an editor. The sample content has no such hike, so report it as unchecked, or make one in Strapi.
