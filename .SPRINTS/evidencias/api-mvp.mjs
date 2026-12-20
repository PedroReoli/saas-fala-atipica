// Em Apps/api de 97417ca, após npm ci. Execute node /caminho/baseline.mjs
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  cpSync,
  symlinkSync,
  renameSync,
  rmSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const root = mkdtempSync(join(tmpdir(), "fala-api-"));
const cwd = join(root, "Apps", "api");
mkdirSync(cwd, { recursive: true });
for (const dir of ["config", "routes", "services", "socket", "src", "utils"])
  cpSync(dir, join(cwd, dir), { recursive: true });
symlinkSync(
  join(process.cwd(), "node_modules"),
  join(cwd, "node_modules"),
  "junction",
);
const server = readFileSync("server.js", "utf8");
assert.match(server, /server\.listen\(PORT, \(\) =>/);
writeFileSync(
  join(cwd, "server.js"),
  server.replace(
    "server.listen(PORT, () =>",
    "server.listen(PORT, '127.0.0.1', () =>",
  ),
);
const mock = join(root, "Apps", "Mockup");
for (const dir of ["shared", "TUTORS", "KIDS"])
  mkdirSync(join(mock, dir), { recursive: true });
const save = (name, obj) =>
  writeFileSync(join(mock, name + ".json"), JSON.stringify(obj));
const userId = "demo-child-01";
const email = "tutor@example.invalid";
save("KIDS/usuarios", {
  usuarios: [{ id: userId, nome: "Demo", responsavel: { email } }],
});
save("TUTORS/usuarios", {
  tutores: [{ id: "demo-tutor", nome: "Tutor", email, criancasIds: [userId] }],
});
save("shared/progress", { progress: [] });
save("shared/sessions", { sessions: [] });
let child;
async function start() {
  child = spawn(process.execPath, ["server.js"], {
    cwd,
    env: { PORT: "18301", NODE_ENV: "test" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error("Tempo esgotado")), 5000);
    child.once("exit", () => {
      clearTimeout(timeout);
      reject(Error("Falha ao iniciar"));
    });
    child.stdout.on("data", (chunk) => {
      if (chunk.toString().includes("Rodando em:")) {
        clearTimeout(timeout);
        resolve();
      }
    });
    child.stderr.resume();
  });
}
async function stop() {
  if (!child || child.exitCode !== null || child.signalCode) return;
  const ended = once(child, "exit");
  child.kill();
  await ended;
}
async function request(path, body, status = 200) {
  const res = await fetch("http://127.0.0.1:18301/api/" + path, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", connection: "close" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(3000),
  });
  console.log(path, res.status);
  assert.equal(res.status, status);
  const json = await res.json();
  return json.data ?? json;
}
const round = {
  userId,
  gameId: "palavras",
  level: 1,
  score: 75,
  correctAnswers: 3,
  wrongAnswers: 1,
  timeSpent: 32,
  category: "animais",
};
try {
  await start();
  assert.equal((await request("health")).status, "online");
  const docs = await request("docs.json");
  const operations = [];
  for (const group of ["auth", "kids", "pro", "tutors", "sync"]) {
    const code = readFileSync(join(cwd, "routes", group + ".js"), "utf8");
    for (const [, method, path] of code.matchAll(
      /router\.(get|post|put|delete|patch)\(['"]([^'"]+)['"]/g,
    )) {
      operations.push([
        method,
        "/api/" + group + path.replace(/:(\w+)/g, "{$1}"),
      ]);
    }
  }
  console.log(
    "OpenAPI",
    docs.openapi,
    "paths",
    Object.keys(docs.paths).length,
    "operations",
    operations.length,
    "matches",
    operations.filter(([m, p]) => docs.paths[p]?.[m]).length,
  );
  await request("kids/progress", { userId, gameId: "palavras" }, 400);
  for (let i = 1; i <= 2; i++) {
    const before = performance.now();
    const saved = await request("kids/progress", round, 201);
    const family = await request("tutors/progress/" + userId);
    const report = await request("pro/reports/" + userId);
    assert.equal(family.estatisticas.totalJogos, i);
    assert.equal(report.totalAtividades, i);
    for (const view of [family, report])
      assert.ok(
        view.ultimasAtividades.some(
          (r) => r.id === saved.progressId && r.score === 75,
        ),
      );
    console.log(
      "round",
      i,
      "count",
      report.totalAtividades,
      "ms",
      Math.round(performance.now() - before),
    );
  }
  await request(
    "pro/session",
    {
      patientId: userId,
      profissionalId: "demo-pro",
      date: "2026-12-20",
      time: "12:00",
      notes: "demo-note",
    },
    201,
  );
  await stop();
  await assert.rejects(
    request("kids/progress", round, 201),
    (error) => error.cause?.code === "ECONNREFUSED",
  );
  console.log("offline ECONNREFUSED");
  await start();
  const restored = await request("pro/reports/" + userId);
  assert.equal(restored.sessoes[0].notes, "demo-note");
  assert.equal(restored.totalAtividades, 2);
  console.log("notes and both rounds retained");
  const all = await request("pro/reports/all");
  console.log(
    "list?",
    Array.isArray(all),
    "patientId",
    all.patientId,
    "total",
    all.totalAtividades,
  );
  renameSync(join(mock, "KIDS/usuarios.json"), join(mock, "KIDS/usuarios.bak"));
  await request("kids/progress", { ...round, score: 0 }, 500);
  console.log(
    "count after HTTP 500",
    (await request("pro/reports/" + userId)).totalAtividades,
  );
  renameSync(join(mock, "KIDS/usuarios.bak"), join(mock, "KIDS/usuarios.json"));
  writeFileSync(join(mock, "shared/progress.json"), "{");
  console.log(
    "count after corrupt JSON",
    (await request("pro/reports/" + userId)).totalAtividades,
  );
  console.log(
    "count after next save",
    (await request("kids/progress", round, 201)).totalGames,
  );
} finally {
  await stop();
  rmSync(root, { recursive: true, force: true });
}
