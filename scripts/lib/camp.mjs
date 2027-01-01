// Camp HOK API client.
// Talks to https://api-camp.honorofkings.com using a signed `specialencodeparam`
// header produced by the `camp-security` helper binary (spawned as a local daemon).
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { zstdDecompressSync } from "node:zlib";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const CACHE_DIR = join(ROOT, ".cache");
const BIN_PATH = join(CACHE_DIR, process.platform === "win32" ? "camp-security.exe" : "camp-security");
const CDN = "https://cdn.jsdelivr.net/gh/SSL-ACTX/cdn_purposes@refs/heads/main";

const REGION = 608;
const LANG = "zh-TW";

function binAsset() {
  if (process.platform === "win32") return "camp-security-win64.exe.zst";
  if (process.platform === "darwin") return "camp-security-macos.zst";
  return "camp-security-linux64.zst";
}

async function ensureBinary() {
  if (existsSync(BIN_PATH)) return BIN_PATH;
  mkdirSync(CACHE_DIR, { recursive: true });
  const url = `${CDN}/${binAsset()}`;
  console.log(`[camp] downloading security helper from ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`helper download failed: ${res.status}`);
  const packed = Buffer.from(await res.arrayBuffer());
  const exe = zstdDecompressSync(packed);
  if (exe[0] !== 0x4d || exe[1] !== 0x5a) throw new Error("helper is not a valid executable");
  writeFileSync(BIN_PATH, exe);
  if (process.platform !== "win32") {
    try { (await import("node:fs")).chmodSync(BIN_PATH, 0o755); } catch { /* ignore */ }
  }
  console.log(`[camp] helper saved (${(exe.length / 1e6).toFixed(1)} MB, sha256 ${createHash("sha256").update(exe).digest("hex").slice(0, 12)}…)`);
  return BIN_PATH;
}

/** Spawns the helper daemon and mints signing parameters on demand. */
export class CampDaemon {
  constructor() {
    this.proc = null;
    this.buf = "";
    this.pool = [];
    this.pendingResolve = null;
  }

  async start() {
    if (this.proc) return;
    const bin = await ensureBinary();
    this.proc = spawn(bin, ["server"], { stdio: ["pipe", "pipe", "pipe"] });
    this.proc.stderr.on("data", () => {});
    this.proc.stdout.on("data", (chunk) => {
      this.buf += chunk.toString();
      this.drain();
    });
    await new Promise((resolve, reject) => {
      const t = setInterval(() => {
        if (this.buf.includes("READY")) { clearInterval(t); resolve(); }
      }, 50);
      this.proc.once("error", reject);
      setTimeout(() => { clearInterval(t); reject(new Error("security daemon did not become ready")); }, 60000);
    });
    this.buf = this.buf.slice(this.buf.indexOf("READY") + 5);
    this.drain();
  }

  drain() {
    if (!this.pendingResolve) return;
    const i = this.buf.indexOf("[");
    if (i === -1) return;
    try {
      const arr = JSON.parse(this.buf.slice(i));
      this.buf = "";
      const r = this.pendingResolve;
      this.pendingResolve = null;
      r(arr);
    } catch { /* incomplete payload, wait for more */ }
  }

  requestCluster(size) {
    return new Promise((resolve) => {
      this.pendingResolve = resolve;
      this.proc.stdin.write(`cluster ${size}\n`);
    });
  }

  /** Returns one fresh signing parameter, refilling the pool when empty. */
  async param() {
    if (this.pool.length === 0) {
      if (!this.refilling) {
        this.refilling = this.requestCluster(60).then((batch) => {
          this.pool.push(...batch);
          this.refilling = null;
        });
      }
      await this.refilling;
    }
    return this.pool.pop();
  }

  close() {
    if (this.proc) { this.proc.kill(); this.proc = null; }
  }
}

function traceparent() {
  const r = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join("");
  return `00-${r(32)}-${r(16)}-01`;
}

const DEVICE_ID = "08a841e996781e9e77d30a4e4420a8f501a280b00624e6d1224bf54aaff73eba";

export class CampClient {
  constructor(daemon, { lang = LANG } = {}) {
    this.daemon = daemon;
    this.lang = lang;
    this.base = "https://api-camp.honorofkings.com";
  }

  async post(endpoint, body, { retries = 3 } = {}) {
    for (let attempt = 1; ; attempt++) {
      const param = await this.daemon.param();
      const res = await fetch(this.base + endpoint, {
        method: "POST",
        headers: {
          accept: "application/json, text/plain, */*",
          "camp-language": this.lang,
          "camp-region": String(REGION),
          campsource: "HOK-CAMP",
          "content-type": "application/json",
          deviceid: DEVICE_ID,
          gameid: "29134",
          origin: "https://camp.honorofkings.com",
          referer: "https://camp.honorofkings.com/",
          "specialencodeparam": param,
          traceparent: traceparent(),
          "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (res.ok) return res.json();
      if (attempt > retries) throw new Error(`${endpoint} -> ${res.status}`);
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }

  async getAllHeroes() {
    const r = await this.post("/api/herowiki/getallherobriefinfo", {});
    return r.data?.heroList ?? [];
  }
  async getHeroDetail(heroId) {
    const r = await this.post("/api/herowiki/getherodataall", { heroId });
    return r.data ?? {};
  }
  async getRankings(rankId, position) {
    const r = await this.post("/game/hero/getranklist", {
      rankId,
      position,
      segment: 255,
      bottomTab: "",
      gameId: 29134,
    });
    return r.data?.list ?? [];
  }
  async getSeasonAdjustments() {
    return this.post("/api/game/adjust/adjustforseason", { type: 1 });
  }
}

export { REGION, LANG, ROOT };
