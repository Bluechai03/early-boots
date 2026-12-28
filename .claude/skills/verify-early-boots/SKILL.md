---
name: verify-early-boots
description: Drive the Early Boots website, and Strapi behind it, in a real browser and save proof of what they do. Use to check a change in the running site, reproduce a bug a visitor or editor would see, or take screenshots of the site.
---

# Verify Early Boots

Early Boots is a demo website for a made-up hiking company. `web` is the Next.js website that visitors use. `cms` is Strapi, where editors change the content. Nobody signs in on the website, and nothing can be booked.

One script does everything. Run it from the repo root:

```bash
C=.claude/skills/verify-early-boots/scripts/control.mjs
$C            # lists the commands
```

Read [the feature map](features/README.md) before you drive, and follow the file for the feature you are checking.

## Launch

```bash
$C launch            # the website with the sample content, like the public demo
$C launch --strapi   # the website and a Strapi of its own
```

Use the first for anything a visitor sees. Use `--strapi` for anything an editor does, and for changes in `cms` or `web/src/lib/strapi.ts`. It takes longer, because it also fills a new Strapi and builds its admin pages.

It's ready when it prints `Ready at http://localhost:<port>`. A phone-sized visitor has the homepage open by then. The servers and the browser stay up between commands until `cleanup`.

- It installs packages where `node_modules` is missing, and makes a production build of the website.
- Ports are free ones, and the database, uploads, secrets and editor account are temporary. Your own `cms/.env`, `web/.env.local` and `cms/.tmp` aren't changed or used.
- One run per checkout, because two builds would overwrite `web/.next` and `cms/dist`. A second `launch` refuses. For runs side by side, use a git worktree for each.
- While a run is up, don't run `npm run build` in `web`, `npm run develop` in `cms`, or `npm test` in `e2e` in the same checkout.
- After changing code, run `cleanup` and `launch` again. The website is a fixed build.
- If no browser is found, run `npx playwright install chromium` in `e2e`. Claude Code on the web already has one, and the script uses it.

## Doctor

```bash
$C doctor
```

Read-only. Run it after launch and whenever something looks off. It checks that the processes are the ones this run started, the port serves this site and this build, the code hasn't changed since the build, Strapi and the browser answer, and the visitor's page has logged no errors. Any `FAIL` line exits with code 1: clean up and launch again before trusting a result. If `website has no errors in the browser` still fails on a fresh run, that is a bug to report.

## Drive

There are three windows, and commands go to the current one. `visitor` and `editor` switch to their own window, and `use` switches back without starting again.

| Command | What it does |
| --- | --- |
| `visitor phone\|laptop [no-3d]` | Replaces the visitor with a new one who has never opened the site. iPhone 14 size, or 1280x800. `no-3d` takes the browser's 3D away |
| `editor` | Signs in to Strapi through its login page. Needs `--strapi` |
| `use visitor\|editor\|preview` | Switches window. `preview` is the website inside Strapi's preview |
| `open <path>`, `reload` | Goes to an address in the current window, or loads it again |
| `click <role> "<name>" [nth]` | Clicks a control by role and name. When several match, add which one, counted from 1 |
| `fill "<name>" <value>` | Types into a text field |
| `slide "<name>" <percent>` | Clicks a slider at a place along it |
| `key <key>` | Presses a key, such as `End` or `Escape` |
| `tap-map <x%> <y%>`, `drag-map <pixels>` | Uses the 3D map by hand |
| `see "<text>"`, `gone "<text>"` | Waits until the text is shown, or is no longer shown |
| `control <role> "<name>" [nth] [key=value]` | Prints the state of one control. With `pressed=true` or `"valueText=/474 m/"`, waits for it |
| `count <role> "<name>" [number]` | Prints how many match, or waits for that number |
| `look [css]` | Prints the page, or one part, as a screen reader gets it. Use it to find roles and names |
| `where` | Prints the address, the window size, and how many pixels the page scrolls sideways |
| `map` | Waits until the 3D map stops moving, and prints a fingerprint of the picture. `null` means there is no map |
| `kept` | Prints what the browser remembers for the visitor |
| `network` | Prints the visitor's requests that aren't a plain GET to this site. It should always be empty |
| `stored <slug>` | Prints a hike as Strapi has it, draft and published |
| `shot <feature>/<name> [full]` | Saves evidence. `full` takes the whole page |

Names and texts are matched exactly, including the curly apostrophe in `can’t`. Write `"/words/"`, in quotes, to match a part with a regular expression. Dates move every week, so match them this way.

Waits give up after 10 seconds. A failed command prints `FAIL` and exits with code 1. When the site gains a control these commands can't reach, add a command to the script instead of driving the page another way.

## Evidence

Everything goes to `.verify/evidence/<run>/`, which git ignores. `launch`, `doctor` and `cleanup` print the full path.

- `transcript.jsonl` has every driving command and its result, in order. It is written for you.
- `shot` adds a `.png`, an `.aria.txt` with the page as text, and a `.json` with the address, what the browser remembers, outgoing requests and errors.
- `app.log` is the output of the build and the servers.

A proof has to:

- Use the buttons, links, sliders and Strapi's own screens, as a visitor or an editor would. Don't change stored values, call Strapi's API to edit, or call `/api/revalidate` yourself.
- Show the state before and after the action, not only the last screen.
- Check the side effect too: `kept` after a choice that should be remembered, and `stored` after an editor saves or publishes.
- Look at the `.png` itself. A passing command says nothing about how the page looks. This matters most for the 3D map: `map` shows that the picture changed, not that it's right.
- Cover phone and laptop when the layout changed. The hike page is arranged differently on each.

`no-3d` is the only stand-in. The rest is real, with a temporary Strapi in place of a hosted one.

This is Chromium on a computer, with 3D drawn by software when there is no graphics card. It can't prove Safari, Firefox, a real phone, how smooth the map is, or a screen reader. Say those are unchecked.

## Cleanup

```bash
$C cleanup
```

Stops the servers and browser this run started, and removes the temporary database, uploads and secrets. It never stops a process by name. The evidence stays. Run it after every run, failed ones included; it's safe to run twice.
