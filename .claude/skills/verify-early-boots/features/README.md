# Early Boots verification map

The maintained list of what a visitor and an editor can do, and how to prove each one. Read this first, then follow the file for the feature.

## Baseline preconditions

- `C=.claude/skills/verify-early-boots/scripts/control.mjs`, run from the repo root.
- `$C launch` printed `Ready`, and `$C doctor` has no `FAIL` line. [Edit and publish](./edit-and-publish.md) needs `$C launch --strapi`; the others work with both.
- The run was started by you. Never drive someone else's.
- Every recipe starts with a new visitor, so nothing is remembered from the last one.

## The sample hikes

Dates always fall on the coming weekends, counted from today in the UAE. Everything else is fixed, in `cms/sample-content/content.js`.

| Hike | Address | Price | Coming dates |
| --- | --- | --- | --- |
| Wadi Shawka Dam loop | `/hikes/wadi-shawka-dam-loop` | AED 200 | Two: 6 places left, then 9. A past date is hidden |
| Al Rabi hill | `/hikes/al-rabi-hill` | AED 150 | One, full |
| Hidden Oasis loop | `/hikes/hidden-oasis-loop` | AED 250 | One: 4 places left |
| Hatta ridge loop | `/hikes/hatta-ridge-loop` | AED 150 | One: 8 places left |

## Driving conventions

- Commands are literal. Run them in the order given.
- Wait for a state with `see`, `gone`, or `control` with a value. Don't use fixed sleeps.
- `phone` recipes also work with `laptop`. Use the size your change affects, or both.

## Proof and skip reporting

- Save `$C shot <feature>/<name>` before and after the action that matters, and look at the pictures.
- Name the sub-feature and the entry point you used. A second entry point is not proven by the first.
- Report a step you couldn't do with the command you tried and what was missing.

## Feature entry contract

Each file has a title, one paragraph on what the person gets, and four sections in this order: `Sub-features`, `How to get to it (user POV)`, `Driving it with control.mjs` and `Gotchas`. Keep code details out.

## Features

- [Find a hike](./find-a-hike.md): the demo message, the homepage maps, the kinds of hike, the list and the climbs.
- [Walk the route](./walk-the-route.md): the 3D map, the height chart, and moving the group along the route.
- [Join a hike](./join-a-hike.md): dates, places, the price, the Book button and a full hike.
- [Get ready](./get-ready.md): the packing list, the visitor's own hiker, and photos.
- [Edit and publish](./edit-and-publish.md): an editor changes a hike in Strapi, previews it and publishes it.

Not mapped yet: the credits page, the page for a hike that doesn't exist, and changing the homepage sections, guides and questions in Strapi. The browser checks in `e2e/tests` cover them.
