# Edit and publish

An editor changes a hike in Strapi, sees it in a preview, and publishes it. Visitors see the old version until then.

## Sub-features

- `edit-save` saves a change as a draft that visitors don't see.
- `edit-preview` shows the draft on the real page, inside Strapi.
- `edit-publish` puts the change on the website without a new build.
- `edit-unpublish` takes a hike off the website.

## How to get to it (user POV)

- Sign in at `/admin` and choose `Content Manager`, then `Trip`, then a hike.
- In a hike, `Publish`, `Save` and `Open preview` are in the panels on the right.

## Driving it with control.mjs

Preconditions:

- `$C launch --strapi` is up, and no hike has been changed in this run.
- `$C visitor laptop`, `$C click button "See the hikes"` and `$C open /hikes/hatta-ridge-loop` have just run.

- **Before.** Run `$C control button "/^Book/" "text=Book for AED 150"`, `$C shot edit-and-publish/before` and `$C stored hatta-ridge-loop`. Draft and published both cost 150.
- **Open the hike in Strapi.** Run `$C editor`, `$C open "/admin/content-manager/collection-types/api::trip.trip"`, `$C click gridcell "Hatta ridge loop" 1` and `$C control textbox "Price in AED" value=150`.
- **Save a draft.** Run `$C fill "Price in AED" 175`, `$C click button "Save"`, `$C see "Saved document"`, `$C shot edit-and-publish/saved` and `$C stored hatta-ridge-loop`. The draft costs 175, and the published hike still 150.
- **Visitors don't see it.** Run `$C use visitor`, `$C reload` and `$C control button "/^Book/" "text=Book for AED 150"`.
- **Preview.** Run `$C use editor`, `$C click link "Open preview"`, `$C use preview`, `$C see "You’re previewing unpublished changes."`, `$C click button "See the hikes"`, `$C count button "Book for AED 175" 1` and `$C shot edit-and-publish/preview`.
- **Publish.** Run `$C use editor`, `$C click button "Publish"`, `$C see "Published document"` and `$C stored hatta-ridge-loop`. Both cost 175.
- **Visitors see it.** Run `$C use visitor`, `$C reload`, `$C control button "/^Book/" "text=Book for AED 175"` and `$C shot edit-and-publish/after`. If it still says 150, reload once more: Strapi tells the website just after it publishes.
- **The list follows.** Run `$C open /`, `$C count link "/Hatta ridge loop Moderate.*AED 175/" 1`.
- **Unpublish.** Run `$C use editor`, `$C open "/admin/content-manager/collection-types/api::trip.trip"`, `$C click gridcell "Hatta ridge loop" 1`, `$C click button "More document actions"`, `$C click menuitem "Unpublish"`, `$C see "Unpublished document"` and `$C stored hatta-ridge-loop`. The draft is still there, and published is `null`.
- **It's gone from the website.** Run `$C use visitor`, `$C open /`, `$C count link "/Hatta ridge loop/" 0`, `$C open /hikes/hatta-ridge-loop`, `$C see "We can’t find that page"` and `$C shot edit-and-publish/unpublished`.

## Gotchas

- Runs without `--strapi` have no editor, and `editor` and `stored` say so.
- Strapi allows only a few sign-ins in a short time. `editor` signs in once and keeps the window, so run it once and then `use editor`.
- `Save` and `Publish` can't be pressed until something has changed.
- The preview is its own browser window with its own demo message.
- To repeat the recipe, clean up and launch again. The changes live in the temporary database.
- Strapi has two similar buttons. `More document actions`, next to `Publish`, has `Unpublish`. `More actions`, next to the title, has `Delete entry`.
