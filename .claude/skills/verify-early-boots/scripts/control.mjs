#!/usr/bin/env node
// Drives the real website, and Strapi if asked, in a real browser. Usage is in ../SKILL.md, or run it with no arguments.
//
// `launch` leaves one background process running, the keeper. It owns the servers and the browser, and
// takes the other commands over a socket, so the pages keep their state between commands.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { stripVTControlCharacters } from "node:util";

const script = fileURLToPath(import.meta.url);
const root = path.resolve(path.dirname(script), "../../../..");
const outputDir = path.join(root, ".verify");
const runFile = path.join(outputDir, "run.json");
const TIMEOUT = 10_000;
const LAUNCH_TIMEOUT = 5 * 60_000;

const usage = `control.mjs <command>
  launch [--strapi]                  build and start the website, with sample content or with a Strapi of its own
  doctor                             read-only check that this run is worth driving
  cleanup                            stop what launch started; evidence stays

  visitor phone|laptop [no-3d]       a new visitor who has never opened the site, at the homepage
  editor                             sign in to Strapi as an editor (needs --strapi)
  use visitor|editor|preview         choose the window for the next commands; preview is the page inside Strapi

  open <path>                        go to an address, such as /hikes/hatta-ridge-loop
  reload                             load the same page again
  click <role> <name> [nth]          click a button, link or other control
  fill <name> <value>                type into a text field
  slide <name> <percent>             click a slider at a place along it
  key <key>                          press a key, such as End, ArrowRight or Escape
  tap-map <x%> <y%>                  click a place on the 3D map
  drag-map <pixels>                  drag the 3D map sideways

  see <text>, gone <text>            wait until the text is shown, or is not shown
  control <role> <name> [key=value]  print the state of one control; with key=value, wait for it
  count <role> <name> [number]       print how many controls match; with a number, wait for it
  look [css]                         print the page, or one part of it, as a screen reader gets it
  where                              print the address, the window size and how far the page scrolls sideways
  map                                print a fingerprint of the 3D map picture, once it stops moving
  kept                               print what this browser remembers for the visitor
  network                            print every request from the visitor that could carry data out
  stored <slug>                      print a hike as Strapi has it, draft and published (needs --strapi)
  shot <feature>/<name> [full]       save a screenshot, the page as text and the state as evidence

A name or text is matched exactly. Write /words/ to match a part of it.`;

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const readRun = () => (fs.existsSync(runFile) ? JSON.parse(fs.readFileSync(runFile, "utf8")) : null);
const saveRun = (run) => fs.writeFileSync(runFile, JSON.stringify(run, null, 2));

// Everything that goes into the build, so a build from older code is noticed. Strapi writes cms/types itself.
const sourceHash = () => {
  const hash = createHash("sha256");
  const add = (name) => {
    const full = path.join(root, name);
    if (!fs.existsSync(full)) return;
    if (fs.statSync(full).isDirectory()) {
      for (const child of fs.readdirSync(full).sort()) add(path.join(name, child));
    } else {
      hash.update(name).update(fs.readFileSync(full));
    }
  };
  ["web/src", "web/public", "web/package-lock.json", "web/next.config.ts"].forEach(add);
  ["cms/src", "cms/config", "cms/scripts", "cms/sample-content", "cms/package-lock.json"].forEach(add);
  return hash.digest("hex");
};

// A process id can be reused, so a process counts as ours only if its start time matches too.
const startedAt = (pid) => {
  const { stdout } = spawnSync("ps", ["-o", "stat=,lstart=", "-p", String(pid)], { encoding: "utf8" });
  const [state, ...time] = stdout.trim().split(/\s+/);
  // "Z" is a process that has stopped but is still listed.
  return !state || state.startsWith("Z") ? null : time.join(" ");
};
const isOurs = ({ pid, started }) => started !== null && startedAt(pid) === started;

// Each process leads its own group, so this also reaches the ones it started. Strapi runs as two.
const stopGroup = (item, signal) => {
  const now = startedAt(item.pid);
  if (now !== null && now !== item.started) return;
  try {
    process.kill(-item.pid, signal);
  } catch {
    // The whole group has already stopped.
  }
};

const send = (socket, command, args) =>
  new Promise((resolve, reject) => {
    const request = http.request({ socketPath: socket, method: "POST", path: "/" }, (response) => {
      let body = "";
      response.on("data", (chunk) => (body += chunk));
      response.on("end", () => resolve(JSON.parse(body)));
    });
    request.on("error", reject);
    request.end(JSON.stringify({ command, args }));
  });

const freePort = () =>
  new Promise((resolve) => {
    const server = net.createServer().listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

async function launch(options) {
  if (options.some((option) => option !== "--strapi")) fail("Use launch, or launch --strapi.");
  if (readRun()) fail("This checkout already has a run. Use it (doctor), or end it (cleanup) first.");
  const strapi = options.includes("--strapi");
  for (const part of strapi ? ["web", "e2e", "cms"] : ["web", "e2e"]) {
    if (fs.existsSync(path.join(root, part, "node_modules"))) continue;
    console.log(`Installing packages in ${part}`);
    execFileSync("npm", ["ci"], { cwd: path.join(root, part), stdio: "inherit" });
  }

  const id = new Date().toISOString().replace(/[:.]/g, "-");
  const evidence = path.join(outputDir, "evidence", id);
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "verify-boots-"));
  fs.mkdirSync(evidence, { recursive: true });
  const run = {
    id,
    port: await freePort(),
    strapiPort: strapi ? await freePort() : null,
    sourceHash: sourceHash(),
    commit: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
    evidence,
    scratch,
    socket: path.join(scratch, "control.sock"),
    processes: [],
  };
  saveRun(run);

  const log = fs.openSync(path.join(evidence, "app.log"), "a");
  const keeper = spawn(process.execPath, [script, "keep-running"], {
    cwd: root,
    detached: true,
    stdio: ["ignore", log, log, "ipc"],
  });
  run.processes.push({ name: "keeper", pid: keeper.pid, started: startedAt(keeper.pid) });
  saveRun(run);

  const problem = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve("It took too long."), LAUNCH_TIMEOUT);
    const done = (result) => {
      clearTimeout(timer);
      resolve(result);
    };
    keeper.on("message", (message) => {
      if (message.step) console.log(message.step);
      if (message.process) run.processes.push(message.process);
      if (message.buildId) run.buildId = message.buildId;
      saveRun(run);
      if (message.ready) done(null);
    });
    keeper.on("exit", (code) => done(`The background process stopped with code ${code}.`));
  });
  if (problem) {
    console.error(fs.readFileSync(path.join(evidence, "app.log"), "utf8").split("\n").slice(-60).join("\n"));
    await cleanup();
    fail(`Launch failed. ${problem} The end of the log is above.`);
  }
  keeper.disconnect();
  keeper.unref();
  console.log(`Ready at http://localhost:${run.port}`);
  if (strapi) console.log(`Strapi at http://localhost:${run.strapiPort}/admin`);
  console.log(`Evidence: ${evidence}`);
}

async function doctor() {
  const run = readRun();
  if (!run) fail("No run in this checkout. Start one with launch.");
  const checks = {};
  for (const item of run.processes) checks[`${item.name} process is running`] = isOurs(item);
  const html = await fetch(`http://localhost:${run.port}`)
    .then((response) => response.text())
    .catch(() => "");
  checks["port serves Early Boots"] = html.includes("<title>Early Boots");
  checks["port serves the build from launch"] = Boolean(run.buildId) && html.includes(run.buildId);
  checks["code has not changed since launch"] = sourceHash() === run.sourceHash;
  if (run.strapiPort) {
    checks["Strapi answers"] = await fetch(`http://localhost:${run.strapiPort}/_health`)
      .then((response) => response.ok)
      .catch(() => false);
  }
  const page = await send(run.socket, "doctor", []).catch(() => null);
  checks["browser answers"] = page?.ok === true;
  checks["website has no errors in the browser"] = page?.result?.errors.length === 0;

  for (const [name, ok] of Object.entries(checks)) console.log(`${ok ? "ok  " : "FAIL"} ${name}`);
  for (const error of page?.result?.errors ?? []) console.log(`     ${error}`);
  console.log(`content ${run.strapiPort ? "Strapi" : "sample"}, commit ${run.commit}, port ${run.port}, evidence ${run.evidence}`);
  if (Object.values(checks).includes(false)) process.exit(1);
}

async function cleanup() {
  const run = readRun();
  if (!run) return console.log("Nothing to clean up.");
  await send(run.socket, "stop", []).catch(() => {});
  const running = () => run.processes.filter(isOurs);
  for (const item of run.processes) stopGroup(item, "SIGTERM");
  for (let i = 0; i < 50 && running().length; i++) await pause(100);
  for (const item of run.processes) stopGroup(item, "SIGKILL");
  fs.rmSync(run.scratch, { recursive: true, force: true });
  fs.rmSync(runFile);
  console.log(`Stopped. Evidence kept in ${run.evidence}`);
}

async function drive(command, args) {
  const run = readRun();
  if (!run) fail("No run in this checkout. Start one with launch.");
  const reply = await send(run.socket, command, args).catch((error) => fail(`${error.message}. Run doctor.`));
  // The transcript pairs every action with what it led to.
  fs.appendFileSync(
    path.join(run.evidence, "transcript.jsonl"),
    `${JSON.stringify({ at: new Date().toISOString(), command, args, ...reply })}\n`,
  );
  if (!reply.ok) fail(`FAIL ${command} ${args.join(" ")}\n${reply.error}`);
  if (!("result" in reply)) console.log("ok");
  else console.log(typeof reply.result === "string" ? reply.result : JSON.stringify(reply.result, null, 2));
}

// The background process.

async function keepRunning() {
  const run = readRun();
  const site = `http://localhost:${run.port}`;
  const cms = run.strapiPort && `http://localhost:${run.strapiPort}`;
  const web = path.join(root, "web");
  const secret = () => randomBytes(24).toString("hex");
  const editorLogin = { email: "editor@example.com", password: `Aa1${secret()}` };

  const start = async (name, cwd, file, args, env, url) => {
    const child = spawn(process.execPath, [file, ...args], { cwd, env, detached: true, stdio: ["ignore", "inherit", "inherit"] });
    process.send({ process: { name, pid: child.pid, started: startedAt(child.pid) } });
    const end = Date.now() + 2 * 60_000;
    while (Date.now() < end) {
      if (child.exitCode !== null) throw new Error(`${name} stopped with code ${child.exitCode}`);
      if (await fetch(url).then((response) => response.ok, () => false)) return;
      await pause(300);
    }
    throw new Error(`${name} never answered at ${url}`);
  };
  const runOnce = (cwd, file, args, env, input) =>
    execFileSync(process.execPath, [file, ...args], { cwd, env, input, stdio: [input ? "pipe" : "ignore", "inherit", "inherit"] });

  // An empty address wins from the one in someone's own web/.env.local, so the website shows the sample content.
  let env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1", STRAPI_TELEMETRY_DISABLED: "true", STRAPI_URL: "" };

  if (cms) {
    process.send({ step: "Starting Strapi with the sample content" });
    // Strapi keeps everything of this run in the temporary folder: database, uploads and token.
    fs.mkdirSync(path.join(run.scratch, "public/uploads"), { recursive: true });
    const tokenFile = path.join(run.scratch, "web.env");
    const folder = path.join(root, "cms");
    env = {
      ...env,
      HOST: "127.0.0.1",
      DATABASE_CLIENT: "sqlite",
      DATABASE_FILENAME: path.relative(folder, path.join(run.scratch, "content.db")),
      PUBLIC_DIR: path.join(run.scratch, "public"),
      STRAPI_URL: cms,
      CLIENT_URL: site,
      WEB_ENV_FILE: tokenFile,
      APP_KEYS: `${secret()},${secret()}`,
    };
    for (const name of ["API_TOKEN_SALT", "ADMIN_JWT_SECRET", "TRANSFER_TOKEN_SALT", "JWT_SECRET", "ENCRYPTION_KEY", "PREVIEW_SECRET", "REVALIDATE_SECRET"]) {
      env[name] = secret();
    }
    const strapiEnv = { ...env, PORT: String(run.strapiPort) };
    const strapi = "node_modules/@strapi/strapi/bin/strapi.js";
    runOnce(folder, "scripts/seed.js", [], strapiEnv);
    runOnce(folder, strapi, ["admin:create-user", "--firstname=Editor", `--email=${editorLogin.email}`, "--password-stdin"], strapiEnv, editorLogin.password);
    await start("Strapi", folder, strapi, ["develop", "--no-watch-admin"], strapiEnv, `${cms}/_health`);
    env.STRAPI_API_TOKEN = fs.readFileSync(tokenFile, "utf8").match(/^STRAPI_API_TOKEN=(.+)$/m)[1];
  }

  process.send({ step: "Building the website" });
  const next = "node_modules/next/dist/bin/next";
  runOnce(web, next, ["build"], env);
  process.send({ buildId: fs.readFileSync(path.join(web, ".next/BUILD_ID"), "utf8").trim() });
  await start("website", web, next, ["start", "--port", String(run.port)], env, site);

  // Playwright belongs to the browser checks in e2e.
  const playwright = createRequire(path.join(root, "e2e/package.json")).resolve("@playwright/test");
  const { chromium, devices } = (await import(pathToFileURL(playwright))).default;
  // Claude Code on the web ships its own Chromium; elsewhere Playwright's is used.
  const shipped = "/opt/pw-browsers/chromium";
  const browser = await chromium.launch(fs.existsSync(shipped) ? { executablePath: shipped } : {});

  const windows = {};
  let current = "visitor";
  let errors = [];
  let outgoing = [];

  const sizes = {
    phone: { ...devices["iPhone 14"], defaultBrowserType: undefined },
    laptop: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
  };
  const newVisitor = async (size, no3D) => {
    if (!sizes[size] || ![undefined, "no-3d"].includes(no3D)) throw new Error("Use visitor phone|laptop [no-3d]");
    await windows.visitor?.context().close();
    const context = await browser.newContext({ ...sizes[size], baseURL: site });
    // Stands in for a browser that can't draw 3D.
    if (no3D) await context.addInitScript(() => Object.assign(HTMLCanvasElement.prototype, { getContext: () => null }));
    const page = await context.newPage();
    page.setDefaultTimeout(TIMEOUT);
    [errors, outgoing] = [[], []];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      const { url } = message.location();
      // A page that doesn't exist answers 404 on purpose.
      if (message.type() === "error" && !message.text().includes("404")) errors.push(`${message.text()} ${url}`);
    });
    page.on("request", (request) => {
      const url = new URL(request.url());
      const elsewhere = url.protocol.startsWith("http") && url.origin !== site;
      if (request.method() !== "GET" || elsewhere) outgoing.push(`${request.method()} ${request.url()}`);
    });
    windows.visitor = page;
    current = "visitor";
    await page.goto("/");
    await ready();
  };

  const page = () => windows[current === "preview" ? "editor" : current];
  /** Where the controls are searched: a page, or the website inside Strapi's preview. */
  const scope = () => (current === "preview" ? page().frameLocator("iframe") : page());
  const pattern = (text) => (/^\/.+\/$/.test(text) ? new RegExp(text.slice(1, -1)) : text);
  const matching = (role, name) => scope().getByRole(role, { name: pattern(name), exact: true });
  const find = (role, name, nth) => (nth ? matching(role, name).nth(Number(nth) - 1) : matching(role, name));
  const words = (text) => scope().getByText(pattern(text), { exact: true }).filter({ visible: true });
  const needsStrapi = () => {
    if (!cms) throw new Error("This run has no Strapi. Clean up and use launch --strapi.");
  };

  /** The website is ready for taps once React has attached itself to every button. A tap before that does nothing. */
  const ready = async () => {
    if (current !== "visitor") return;
    await windows.visitor.waitForFunction(() => {
      const buttons = [...document.querySelectorAll("button")].filter((button) => button.checkVisibility());
      return buttons.length > 0 && buttons.every((button) => Object.keys(button).some((key) => key.startsWith("__reactProps")));
    });
  };

  const until = async (read, matches, wanted) => {
    const end = Date.now() + TIMEOUT;
    let last;
    do {
      last = await read();
      if (matches(last)) return last;
      await pause(50);
    } while (Date.now() < end);
    throw new Error(`Wanted ${wanted}, but it stayed ${JSON.stringify(last)}`);
  };

  const controlState = (locator) =>
    locator.evaluate((element) => {
      const { top, bottom, left, right } = element.getBoundingClientRect();
      return {
        text: element.innerText?.trim() || null,
        value: element.value || null,
        valueText: element.getAttribute("aria-valuetext"),
        pressed: element.getAttribute("aria-pressed"),
        disabled: element.disabled ?? false,
        focused: element === document.activeElement,
        inView: top >= 0 && left >= 0 && bottom <= innerHeight && right <= innerWidth,
      };
    });

  const canvas = () => scope().getByRole("img", { name: /^3D map/ });
  // The labels and buttons lie on top of the map, so everything else is hidden while the picture is taken.
  // Not with visibility, which would take the focus away from the control that has it.
  const onlyMap = "body :not(canvas, :has(canvas)) { opacity: 0 !important }";
  const mapPrint = async () => {
    if ((await canvas().locator("canvas").count()) === 0) return null;
    const picture = await canvas().locator("canvas").screenshot({ style: onlyMap });
    return createHash("sha256").update(picture).digest("hex").slice(0, 12);
  };
  const kept = () => windows.visitor.evaluate(() => ({ ...localStorage }));

  const commands = {
    doctor: async () => ({ url: windows.visitor.url(), errors }),
    visitor: newVisitor,
    editor: async () => {
      needsStrapi();
      if (!windows.editor) {
        const context = await browser.newContext({ ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 }, baseURL: cms });
        const editor = await context.newPage();
        editor.setDefaultTimeout(TIMEOUT);
        await editor.goto("/admin/auth/login");
        await editor.getByRole("textbox", { name: "Email" }).fill(editorLogin.email);
        await editor.locator('input[name="password"]').fill(editorLogin.password);
        await editor.getByRole("button", { name: "Login" }).click();
        await editor.waitForURL((url) => !url.pathname.includes("/auth/"));
        // Strapi shows a short tour the first time.
        await editor.addLocatorHandler(editor.getByRole("button", { name: "Skip" }), (skip) => skip.click());
        windows.editor = editor;
      }
      current = "editor";
    },
    use: async (name) => {
      if (!["visitor", "editor", "preview"].includes(name)) throw new Error("Use visitor, editor or preview");
      if (name !== "visitor" && !windows.editor) throw new Error("No editor yet. Run editor first.");
      current = name;
    },

    open: async (address) => {
      await page().goto(address);
      await ready();
    },
    reload: async () => {
      await page().reload();
      await ready();
    },
    click: async (role, name, nth) => void (await find(role, name, nth).click()),
    fill: async (name, value) => void (await find("textbox", name).fill(value)),
    slide: async (name, percent) => {
      const slider = find("slider", name);
      await slider.scrollIntoViewIfNeeded();
      const { width, height } = await slider.boundingBox();
      await slider.click({ position: { x: Math.min(width - 1, (width * parseFloat(percent)) / 100), y: height / 2 } });
      return controlState(slider);
    },
    key: async (key) => void (await page().keyboard.press(key)),
    "tap-map": async (x, y) => {
      const { width, height } = await canvas().boundingBox();
      await canvas().click({ position: { x: (width * parseFloat(x)) / 100, y: (height * parseFloat(y)) / 100 } });
    },
    "drag-map": async (pixels) => {
      await canvas().scrollIntoViewIfNeeded();
      const { x, y, width, height } = await canvas().boundingBox();
      const { mouse } = page();
      await mouse.move(x + width / 2, y + height / 2);
      await mouse.down();
      await mouse.move(x + width / 2 + Number(pixels), y + height / 2, { steps: 10 });
      await mouse.up();
    },

    see: async (text) => void (await words(text).first().waitFor()),
    gone: async (text) => void (await until(() => words(text).count(), (count) => count === 0, "no such text")),
    control: async (role, name, ...rest) => {
      const nth = /^\d+$/.test(rest[0] ?? "") ? rest.shift() : undefined;
      const locator = find(role, name, nth);
      if (rest.length === 0) return controlState(locator);
      const wanted = rest.map((pair) => [pair.slice(0, pair.indexOf("=")), pattern(pair.slice(pair.indexOf("=") + 1))]);
      const matches = (state) =>
        wanted.every(([key, value]) => {
          if (!Object.hasOwn(state, key)) throw new Error(`Use one of: ${Object.keys(state).join(", ")}`);
          return value instanceof RegExp ? value.test(state[key]) : String(state[key]) === value;
        });
      return until(() => controlState(locator), matches, rest.join(" "));
    },
    count: async (role, name, number) => {
      const read = () => matching(role, name).count();
      return number === undefined ? read() : until(read, (count) => count === Number(number), number);
    },
    look: async (css = "body") => scope().locator(css).filter({ visible: true }).first().ariaSnapshot(),
    where: async () => ({
      url: page().url(),
      ...(await page().evaluate(() => ({
        window: `${innerWidth}x${innerHeight}`,
        sideways: Math.max(0, document.body.scrollWidth - innerWidth),
      }))),
    }),
    map: async () => {
      let before;
      const settled = (now) => {
        const same = now === before;
        before = now;
        return same;
      };
      const picture = await until(mapPrint, settled, "a map that stops moving");
      return { picture };
    },
    kept,
    network: async () => ({ outgoing }),
    stored: async (slug) => {
      needsStrapi();
      const read = async (status) => {
        const query = new URLSearchParams({ "filters[slug][$eq]": slug, "populate[departures]": "true", status });
        const response = await fetch(`${cms}/api/trips?${query}`, { headers: { Authorization: `Bearer ${env.STRAPI_API_TOKEN}` } });
        if (!response.ok) throw new Error(`Strapi answered ${response.status}`);
        const [trip] = (await response.json()).data;
        if (!trip) return null;
        const { title, priceAed, meetingPoint, departures } = trip;
        return { title, priceAed, meetingPoint, departures: departures.map(({ date, going }) => `${date}, ${going} going`) };
      };
      return { draft: await read("draft"), published: await read("published") };
    },
    shot: async (name, full) => {
      const file = path.join(run.evidence, name);
      if (!file.startsWith(run.evidence + path.sep)) throw new Error("Use <feature>/<name>");
      fs.mkdirSync(path.dirname(file), { recursive: true });
      await page().screenshot({ path: `${file}.png`, fullPage: full === "full" });
      fs.writeFileSync(`${file}.aria.txt`, `${await scope().locator("body").ariaSnapshot()}\n`);
      const state = { window: current, url: page().url(), kept: await kept(), outgoing, errors };
      fs.writeFileSync(`${file}.json`, `${JSON.stringify(state, null, 2)}\n`);
      return { saved: `${file}.{png,aria.txt,json}` };
    },
  };

  const stop = async () => {
    await browser.close().catch(() => {});
    process.exit(0);
  };
  process.on("SIGTERM", stop);

  http
    .createServer(async (request, response) => {
      let body = "";
      for await (const chunk of request) body += chunk;
      const { command, args } = JSON.parse(body);
      if (command === "stop") {
        response.end(JSON.stringify({ ok: true }));
        return void response.on("close", stop);
      }
      let reply;
      try {
        if (!Object.hasOwn(commands, command)) throw new Error(`Unknown command: ${command}`);
        reply = { ok: true, result: await commands[command](...args) };
      } catch (error) {
        reply = { ok: false, error: stripVTControlCharacters(error.message) };
      }
      response.end(JSON.stringify(reply));
    })
    .listen(run.socket, async () => {
      await newVisitor("phone");
      process.send({ ready: true });
    });
}

const [command, ...args] = process.argv.slice(2);
if (!command) console.log(usage);
else if (command === "launch") await launch(args);
else if (command === "doctor") await doctor();
else if (command === "cleanup") await cleanup();
else if (command === "keep-running") await keepRunning();
else await drive(command, args);
