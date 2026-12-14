import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import path from "node:path";
import fs from "node:fs";

const root = process.cwd();
const port = 3210;
const origin = `http://127.0.0.1:${port}`;
let server;

before(async () => {
  server = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "start", "-p", String(port)], { cwd: root, env: { ...process.env, PORT: String(port), NEXT_TELEMETRY_DISABLED: "1" }, stdio: "ignore" });
  let ready = false;
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (server.exitCode !== null) throw new Error(`Next server exited with ${server.exitCode}`);
    try {
      const response = await fetch(`${origin}/api/health`);
      if (response.ok) { ready = true; break; }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  if (!ready) throw new Error("Next server did not become ready");
});

after(async () => {
  if (!server || server.exitCode !== null) return;
  const exited = once(server, "exit");
  server.kill("SIGTERM");
  await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 3000))]);
  if (server.exitCode === null) server.kill("SIGKILL");
  fs.rmSync(path.join(root, "prisma/test.db"), { force: true });
});

test("health, server-rendered page, bookmark CRUD, and validation", async () => {
  assert.deepEqual(await (await fetch(`${origin}/api/health`)).json(), { status: "ok", service: "LinkPocket" });
  const page = await fetch(origin);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Keep the good/);
  const invalid = await fetch(`${origin}/api/bookmarks`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "", url: "file:///etc/passwd" }) });
  assert.equal(invalid.status, 422);
  const payload = { title: "Field notes", url: "https://example.test/field-notes", description: "A place to begin" };
  const created = await fetch(`${origin}/api/bookmarks`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  assert.equal(created.status, 201);
  const bookmark = await created.json();
  assert.equal((await fetch(`${origin}/api/bookmarks/${bookmark.id}`)).status, 200);
  assert.equal((await fetch(`${origin}/api/bookmarks`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })).status, 409);
  const changed = { title: "Field notes updated", url: "https://example.test/updated", description: "Revised" };
  const updated = await fetch(`${origin}/api/bookmarks/${bookmark.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(changed) });
  assert.equal((await updated.json()).title, changed.title);
  assert.equal((await (await fetch(`${origin}/api/bookmarks`)).json()).length, 1);
  assert.equal((await fetch(`${origin}/api/bookmarks/${bookmark.id}`, { method: "DELETE" })).status, 204);
  assert.equal((await fetch(`${origin}/api/bookmarks/${bookmark.id}`)).status, 404);
});
