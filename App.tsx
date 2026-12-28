import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
// @ts-ignore - file index.html asli pemilik website, isinya dipakai apa adanya
import indexHtmlAsli from "./assets/3be0f8e109160524-index.html" with { type: "text" };
import {
  Rocket, Fuel, Gauge, Scale, ShieldCheck, TriangleAlert, Sparkles,
  Camera, RotateCcw, Wrench, Moon, Minus, Plus,
  CircleCheck, CircleX, BookOpen, History, ChevronLeft, ChevronRight,
  ChevronUp, ChevronDown, Eye, Orbit, DoorOpen, Navigation, X,
  Volume2, VolumeX,
} from "lucide-react";

/* Game roket hidup di dalam overlay fullscreen di atas website ANIS.
   Scroll "ke atas" di dalam game mengarah ke overlay itu, bukan ke website. */
const scrollGameTop = () => {
  document.getElementById("game-roket-overlay")?.scrollTo({ top: 0 });
};

/* ================= Tipe & data komponen ================= */
type Nose = "kerucut" | "kubah" | "runcing";
type Tank = "kecil" | "sedang" | "besar";
type Engine = "standar" | "turbo" | "ion";
type Fins = "tiga" | "empat" | "tanpa";
type Stage = "bengkel" | "muat" | "persiapan" | "terbang" | "mendarat" | "jelajah" | "sambutan" | "marsTerbang" | "mars";
type CamMode = "kokpit" | "luar" | "jauh";
type RoverCam = "belakang" | "kubah" | "jauh";
type Drive = "roda4" | "roda6" | "kaki6" | "campuran";
type Weapon = "laser" | "bola" | "bor";

interface Config { nose: Nose; tank: Tank; engine: Engine; fins: Fins; color: string; }
interface RoverConfig { drive: Drive; arms: number; weapon: Weapon; color: string; }

const DRIVES: { id: Drive; label: string; desc: string; speed: number; weight: number }[] = [
  { id: "roda4", label: "4 Roda Besar", desc: "Paling cepat di tanah Bulan", speed: 30, weight: 8 },
  { id: "roda6", label: "6 Roda Besar", desc: "Stabil melewati batu", speed: 25, weight: 11 },
  { id: "kaki6", label: "6 Kaki Robot", desc: "Seperti laba-laba, bisa memanjat", speed: 19, weight: 10 },
  { id: "campuran", label: "Roda + Kaki", desc: "2 roda belakang + 4 kaki robot", speed: 23, weight: 13 },
];
const ARM_OPTS: { id: number; label: string; desc: string; power: number; weight: number }[] = [
  { id: 0, label: "Tanpa Tangan", desc: "Lebih ringan & hemat", power: 0, weight: 0 },
  { id: 1, label: "1 Tangan Capit", desc: "Capit mekanik di sisi kanan", power: 55, weight: 3 },
  { id: 2, label: "2 Tangan Capit", desc: "Capit kiri & kanan, paling kuat", power: 92, weight: 6 },
];
const WEAPONS: { id: Weapon; label: string; desc: string; power: number; weight: number }[] = [
  { id: "laser", label: "Meriam Laser Cahaya", desc: "Sinar cahaya untuk batu Bulan", power: 72, weight: 4 },
  { id: "bola", label: "Peluncur Bola Energi", desc: "Bola energi meledak kartun", power: 94, weight: 6 },
  { id: "bor", label: "Bor Penambang", desc: "Mengebor batu dari dekat", power: 52, weight: 5 },
];
function roverStats(rc: RoverConfig) {
  const d = DRIVES.find((x) => x.id === rc.drive)!;
  const a = ARM_OPTS.find((x) => x.id === rc.arms)!;
  const w = WEAPONS.find((x) => x.id === rc.weapon)!;
  return { speed: d.speed, armPower: a.power, weaponPower: w.power, weight: 6 + d.weight + a.weight + w.weight };
}
const rocketRadius = (tank: Tank) => (tank === "kecil" ? 5 : tank === "sedang" ? 6 : 7.2);
const rocketTop = (tank: Tank) => (tank === "kecil" ? 7 : tank === "sedang" ? 9.5 : 12);

const NOSES: { id: Nose; label: string; desc: string; weight: number; stab: number; speed: number }[] = [
  { id: "kerucut", label: "Kerucut", desc: "Klasik & seimbang", weight: 10, stab: 8, speed: 0 },
  { id: "kubah", label: "Kubah", desc: "Kapsul kokoh, stabil", weight: 15, stab: 16, speed: -0.4 },
  { id: "runcing", label: "Runcing Panjang", desc: "Membelah udara, cepat", weight: 8, stab: 2, speed: 1.1 },
];
const TANKS: { id: Tank; label: string; desc: string; fuel: number; weight: number }[] = [
  { id: "kecil", label: "Kecil", desc: "Ringan, bahan bakar 60", fuel: 60, weight: 18 },
  { id: "sedang", label: "Sedang", desc: "Seimbang, bahan bakar 115", fuel: 115, weight: 34 },
  { id: "besar", label: "Besar", desc: "Jarak jauh, bahan bakar 175", fuel: 175, weight: 54 },
];
const ENGINES: { id: Engine; label: string; desc: string; speed: number; burn: number; weight: number }[] = [
  { id: "standar", label: "Standar", desc: "Andal & hemat", speed: 11, burn: 1.0, weight: 15 },
  { id: "turbo", label: "Turbo", desc: "Sangat cepat, boros", speed: 16.5, burn: 1.95, weight: 21 },
  { id: "ion", label: "Ion", desc: "Pelan tapi super hemat", speed: 12.5, burn: 0.52, weight: 12 },
];
const FINS: { id: Fins; label: string; desc: string; stab: number; weight: number }[] = [
  { id: "tiga", label: "3 Sirip", desc: "Stabil untuk pemula", stab: 34, weight: 6 },
  { id: "empat", label: "4 Sirip", desc: "Paling stabil", stab: 48, weight: 9 },
  { id: "tanpa", label: "Tanpa Sirip", desc: "Ringan, mudah oleng", stab: 0, weight: 0 },
];
const COLORS = [
  { hex: "#e8ecf7", label: "Putih Astronot" },
  { hex: "#ff5a5a", label: "Merah Berani" },
  { hex: "#ffb340", label: "Oranye Senja" },
  { hex: "#38d6f5", label: "Biru Langit" },
  { hex: "#3fe0a0", label: "Hijau Zamrud" },
  { hex: "#b78bff", label: "Ungu Nebula" },
  { hex: "#ffd166", label: "Kuning Bintang" },
];

/* ===== UPDATE BESAR: modifikasi gratis, kustom kucing, kristal, efek =====
   ATURAN: semua sparepart ROKET gratis & terbuka sejak awal.
   Kristal HANYA untuk upgrade mobil + koleksi. */
interface RocketMods { sayap: boolean; panelSurya: boolean; booster: boolean; radar: boolean; hidungEmas: boolean; siripNaga: boolean; jendela: "bulat" | "bintang" | "hati"; stiker: boolean; neon: boolean; }
interface RoverMods { lampuSorot: boolean; bendera: boolean; perisai: boolean; sayapKecil: boolean; antena: boolean; }
interface CatCustom { name: string; fur: string; suit: string; accessory: "tanpa" | "pita" | "topi" | "syal"; }
interface Upgrades { speed: number; weapon: number; jetpack: number; }
type FlameColor = "oranye" | "biru" | "ungu" | "pelangi" | "bintang";
const FLAMES: { id: FlameColor; label: string; desc: string }[] = [
  { id: "oranye", label: "🔥 Oranye Klasik", desc: "Api roket biasa" },
  { id: "biru", label: "💙 Biru Es", desc: "Api biru menyala dingin" },
  { id: "ungu", label: "💜 Ungu Nebula", desc: "Api ungu luar angkasa" },
  { id: "pelangi", label: "🌈 Pelangi", desc: "Warnanya berganti-ganti" },
  { id: "bintang", label: "⭐ Bintang-Bintang", desc: "Api penuh percikan bintang" },
];
const FUR_COLORS = [
  { hex: "#f59a3c", label: "Oranye" }, { hex: "#f2f2f2", label: "Putih" },
  { hex: "#4a4a5e", label: "Hitam Abu" }, { hex: "#9aa3b5", label: "Abu-abu" },
  { hex: "#c98a5a", label: "Cokelat" }, { hex: "#ffb3c2", label: "Merah Muda" },
  { hex: "#7dd8f7", label: "Biru Langit" }, { hex: "#b8f4d8", label: "Hijau Mint" },
];
const SUIT_COLORS = [
  { hex: "#f4f7ff", label: "Putih Astronot" }, { hex: "#ff5a5a", label: "Merah" },
  { hex: "#38d6f5", label: "Biru" }, { hex: "#ffb340", label: "Oranye" },
  { hex: "#b78bff", label: "Ungu" }, { hex: "#3fe0a0", label: "Hijau" },
  { hex: "#ffd166", label: "Kuning" }, { hex: "#ff9fbe", label: "Merah Muda" },
];
interface Crystal { pos: V; taken: boolean; seed: number; color: string }
interface Meteor { pos: V; vel: V; alive: boolean; seed: number }
const INTERIOR_POS: V = [620, 0, -1450];
/* Keadaan bersama untuk renderer 3D (diisi dari state React tiap render) */
const GX = {
  rocketMods: { sayap: true, panelSurya: false, booster: false, radar: false, hidungEmas: false, siripNaga: false, jendela: "bintang", stiker: true, neon: true } as RocketMods,
  roverMods: { lampuSorot: true, bendera: true, perisai: false, sayapKecil: false, antena: true } as RoverMods,
  cat: { name: "Momo", fur: "#f59a3c", suit: "#f4f7ff", accessory: "pita" } as CatCustom,
  flame: "oranye" as FlameColor,
  crystals: [] as Crystal[],
  meteors: [] as Meteor[],
  planet: "bulan" as "bulan" | "mars",
  interior: false,
  walkCat: null as CatPose | null,
  jetpackFlame: 0,
  photoZoom: 1,
};
function flameColors(time: number): [string, string] {
  switch (GX.flame) {
    case "biru": return ["#2b7fe0", "#aee6ff"];
    case "ungu": return ["#8b5cf6", "#e3c8ff"];
    case "pelangi": {
      const cols = ["#ff5a5a", "#ffb340", "#ffd166", "#3fe0a0", "#38d6f5", "#b78bff"];
      const i = Math.floor(time * 6) % cols.length;
      return [cols[i], cols[(i + 2) % cols.length]];
    }
    case "bintang": return ["#ffd166", "#fff6d8"];
    default: return ["#ff7a3c", "#ffd166"];
  }
}

const FACTS = [
  { title: "Jarak Bumi ke Bulan", body: "Jaraknya sekitar 384.400 km. Kalau naik mobil terus tanpa berhenti, perlu waktu lebih dari 5 bulan untuk sampai!" },
  { title: "Gravitasi Bulan", body: "Gravitasi Bulan hanya 1/6 gravitasi Bumi. Astronot bisa melompat jauh lebih tinggi di sana." },
  { title: "Galaksi Bima Sakti", body: "Bumi dan Matahari adalah bagian dari galaksi Bima Sakti, yang berisi ratusan miliar bintang." },
  { title: "Bulan Menjauh Pelan-Pelan", body: "Setiap tahun Bulan menjauh dari Bumi sekitar 3,8 cm — kira-kira secepat kuku jarimu tumbuh." },
  { title: "Sisi Bulan yang Sama", body: "Kita selalu melihat sisi Bulan yang sama dari Bumi, karena Bulan berputar sama cepatnya dengan ia mengelilingi Bumi." },
  { title: "Planet Biru", body: "Bumi tampak biru dari luar angkasa karena sebagian besar permukaannya tertutup lautan." },
  { title: "Kecepatan Lepas Bumi", body: "Agar bisa lepas dari gravitasi Bumi, roket harus melaju sekitar 11,2 km per detik — 40.000 km per jam!" },
  { title: "Bintang Terdekat", body: "Bintang terdekat setelah Matahari adalah Proxima Centauri, jaraknya 4,2 tahun cahaya." },
  { title: "Sunyi di Antariksa", body: "Di luar angkasa hampir tidak ada udara, jadi suara tidak bisa merambat. Ledakan di film luar angkasa sebenarnya sunyi!" },
  { title: "Umur Bulan", body: "Bulan terbentuk sekitar 4,5 miliar tahun lalu, kemungkinan dari tabrakan benda langit besar dengan Bumi muda." },
];

const DISTANCE_KM = 384400;
/* Dunia 3D (satuan ringan): bengkel di titik awal, Bulan jauh di depan-atas */
const MOON: V = [140, 420, -900];
const MOON_R = 58;
/* Map Bulan DATAR open world (dipakai sejak sinematik pendaratan):
   tanah plane luas y=0, roket mendarat di selatan, koloni kucing jauh di utara. */
const LAND_POS: V = [0, 0, -1550];
const CITY_POS: V = [150, 0, -2560];
const MAP = { minX: -820, maxX: 820, minZ: -2920, maxZ: -1280 };
const CITY_TRIGGER = 44;
const EARTH: V = [0, -275, -30];
const EARTH_R = 255;
const START_POS: V = [0, 17, 0];
const INIT_DIST = Math.hypot(MOON[0] - START_POS[0], MOON[1] - START_POS[1], MOON[2] - START_POS[2]);

function computeStats(c: Config, roverWeight = 16) {
  const nose = NOSES.find((n) => n.id === c.nose)!;
  const tank = TANKS.find((t) => t.id === c.tank)!;
  const engine = ENGINES.find((e) => e.id === c.engine)!;
  const fins = FINS.find((f) => f.id === c.fins)!;
  const weight = nose.weight + tank.weight + engine.weight + fins.weight + 20 + roverWeight;
  const maxSpeed = Math.max(6, engine.speed + nose.speed - Math.max(0, weight - 85) * 0.045);
  const stability = Math.min(98, Math.max(8, 34 + nose.stab + fins.stab - (c.tank === "besar" ? 6 : 0)));
  const waste = 1 + Math.max(0, 55 - stability) / 220;
  // Perkiraan kebutuhan pada throttle 70%: dunia bergerak 2 satuan per km/dtk
  const tripSeconds = INIT_DIST / (maxSpeed * 0.7 * 2);
  const burnRate = engine.burn * (0.15 + Math.pow(0.7, 1.3) * 2) * waste;
  const fuelNeeded = Math.round(burnRate * tripSeconds * (1 + roverWeight / 260));
  const warnings: string[] = [];
  if (tank.fuel < fuelNeeded) warnings.push(`Bahan bakar kurang! Perkiraan kebutuhan ±${fuelNeeded}, tangki hanya ${tank.fuel}. Pakai mesin Ion, tangki lebih besar, atau throttle kecil agar hemat.`);
  else if (tank.fuel < fuelNeeded * 1.18) warnings.push("Bahan bakar pas-pasan. Atur throttle dengan bijak, jangan boros di awal!");
  if (c.tank === "kecil" && c.engine === "turbo") warnings.push("Kombinasi berisiko: tangki kecil + mesin Turbo = bahan bakar cepat sekali habis.");
  if (stability < 45) warnings.push("Stabilitas rendah! Roket akan oleng dan membuang bahan bakar. Tambahkan sirip agar lebih stabil.");
  if (weight > 125) warnings.push("Roket sangat berat, kecepatan maksimum turun. Pertimbangkan komponen yang lebih ringan.");
  if (roverWeight >= 24) warnings.push(`Mobil luar angkasamu berat (${roverWeight} ton) sehingga roket butuh bahan bakar lebih banyak. Mobil yang lebih ringan lebih hemat!`);
  const verdict = tank.fuel >= fuelNeeded * 1.18 && stability >= 55 ? "Siap meluncur! Kombinasi ini punya peluang bagus sampai Bulan."
    : tank.fuel >= fuelNeeded ? "Bisa sampai, tapi harus hemat bahan bakar."
    : "Berisiko gagal. Kamu tetap boleh mencoba, atau rakit ulang dulu.";
  return { fuel: tank.fuel, maxSpeed, stability, weight, fuelNeeded, burn: engine.burn, waste, warnings, verdict };
}

/* ================= Mesin 3D low-poly ringan (canvas) ================= */
type V = [number, number, number];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scl = (a: V, s: number): V => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V) => Math.hypot(a[0], a[1], a[2]) || 1;
const norm = (a: V): V => scl(a, 1 / len(a));
const lerpV = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const smooth = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255);
  const g = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
  const b = clamp(Math.round((n & 255) * f), 0, 255);
  return `rgb(${r},${g},${b})`;
}

interface Poly { pts: V[]; color: string; alpha?: number; flat?: boolean }
type Xform = (x: number, y: number, z: number) => V;
const ident = (ox = 0, oy = 0, oz = 0): Xform => (x, y, z) => [x + ox, y + oy, z + oz];

function quad(list: Poly[], a: V, b: V, c: V, d: V, color: string, alpha?: number, flat?: boolean) {
  list.push({ pts: [a, b, c, d], color, alpha, flat });
}
function box(list: Poly[], T: Xform, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, color: string, flat?: boolean, alpha?: number) {
  const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
  quad(list, T(x0, y0, z1), T(x1, y0, z1), T(x1, y1, z1), T(x0, y1, z1), color, alpha, flat);
  quad(list, T(x1, y0, z0), T(x0, y0, z0), T(x0, y1, z0), T(x1, y1, z0), color, alpha, flat);
  quad(list, T(x1, y0, z1), T(x1, y0, z0), T(x1, y1, z0), T(x1, y1, z1), color, alpha, flat);
  quad(list, T(x0, y0, z0), T(x0, y0, z1), T(x0, y1, z1), T(x0, y1, z0), color, alpha, flat);
  quad(list, T(x0, y1, z1), T(x1, y1, z1), T(x1, y1, z0), T(x0, y1, z0), color, alpha, flat);
  quad(list, T(x0, y0, z0), T(x1, y0, z0), T(x1, y0, z1), T(x0, y0, z1), color, alpha, flat);
}
/* Silinder sepanjang sumbu Y lokal */
function cyl(list: Poly[], T: Xform, y0: number, y1: number, r0: number, r1: number, color: string, seg = 10, cap = true) {
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
    quad(list,
      T(Math.cos(a0) * r0, y0, Math.sin(a0) * r0), T(Math.cos(a1) * r0, y0, Math.sin(a1) * r0),
      T(Math.cos(a1) * r1, y1, Math.sin(a1) * r1), T(Math.cos(a0) * r1, y1, Math.sin(a0) * r1), color);
  }
  if (cap) {
    const top: V[] = [], bot: V[] = [];
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      top.push(T(Math.cos(a) * r1, y1, Math.sin(a) * r1));
      bot.push(T(Math.cos(a) * r0, y0, Math.sin(a) * r0));
    }
    list.push({ pts: top, color });
    list.push({ pts: bot.reverse(), color });
  }
}
function sphere(list: Poly[], center: V, r: number, colorFn: (lat: number, lon: number) => string, latSeg = 9, lonSeg = 14, rot = 0) {
  const pt = (la: number, lo: number): V => {
    const phi = (la / latSeg) * Math.PI;
    const th = (lo / lonSeg) * Math.PI * 2 + rot;
    return [center[0] + r * Math.sin(phi) * Math.cos(th), center[1] + r * Math.cos(phi), center[2] + r * Math.sin(phi) * Math.sin(th)];
  };
  for (let la = 0; la < latSeg; la++) for (let lo = 0; lo < lonSeg; lo++) {
    quad(list, pt(la, lo), pt(la, lo + 1), pt(la + 1, lo + 1), pt(la + 1, lo), colorFn(la, lo));
  }
}
/* Prisma sirip: bentuk di bidang XY, tebal di Z (atau diputar untuk sirip belakang) */
function fin(list: Poly[], T: Xform, dir: 1 | -1, r: number, color: string, axis: "x" | "z") {
  const shape: [number, number][] = [[r - 0.4, -3], [r + 4.6, -13.5], [r + 4.2, -15.5], [r - 0.4, -14.5]];
  const P = (s: [number, number], t: number): V => axis === "x" ? T(dir * s[0], s[1], t) : T(t, s[1], dir * s[0]);
  const a = shape.map((s) => P(s, 0.4)), b = shape.map((s) => P(s, -0.4));
  list.push({ pts: a, color });
  list.push({ pts: [...b].reverse(), color });
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(list, a[i], a[j], b[j], b[i], color);
  }
}
function tube(list: Poly[], T: Xform, p1: V, p2: V, r: number, color: string) {
  const d = norm(sub(p2, p1));
  const u = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const v = cross(d, u);
  const seg = 6;
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
    const o = (a: number): V => add(scl(u, Math.cos(a) * r), scl(v, Math.sin(a) * r));
    quad(list, T(...add(p1, o(a0))), T(...add(p1, o(a1))), T(...add(p2, o(a1))), T(...add(p2, o(a0))), color);
  }
}

/* Elipsoid low-poly (badan/kepala kucing, helm) */
function ellipsoid(list: Poly[], T: Xform, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, color: string, alpha?: number, flat?: boolean) {
  const latSeg = 7, lonSeg = 10;
  const pt = (la: number, lo: number): V => {
    const phi = (la / latSeg) * Math.PI;
    const th = (lo / lonSeg) * Math.PI * 2;
    return T(cx + rx * Math.sin(phi) * Math.cos(th), cy + ry * Math.cos(phi), cz + rz * Math.sin(phi) * Math.sin(th));
  };
  for (let la = 0; la < latSeg; la++) for (let lo = 0; lo < lonSeg; lo++) {
    list.push({ pts: [pt(la, lo), pt(la, lo + 1), pt(la + 1, lo + 1), pt(la + 1, lo)], color, alpha, flat });
  }
}

/* ===== Kucing astronaut low-poly ===== */
interface CatPose {
  pos: V; right: V; up: V; fwd: V;
  wave: number;      // 0 tangan turun, 1 tangan terangkat melambai
  walk: number;      // fase langkah/lompatan (0 = diam)
  headTilt: number;  // miring kepala (radian)
  time: number;
  scale?: number;
  fur?: string;
}
function buildCat(polys: Poly[], cat: CatPose) {
  const S = cat.scale ?? 1.18; // skala kucing agar terlihat jelas
  const isPlayer = !cat.fur;
  const fur = cat.fur ?? GX.cat.fur;
  const suit = isPlayer ? GX.cat.suit : "#f4f7ff";
  const suitDark = isPlayer ? shadeHex(GX.cat.suit, 0.82) : "#eef2ff";
  const T: Xform = (x, y, z) => add(cat.pos, add(add(scl(cat.right, x * S), scl(cat.up, y * S)), scl(cat.fwd, z * S)));
  const swing = cat.walk ? Math.sin(cat.walk) * 0.34 : 0;
  const wag = Math.sin(cat.time * 3.2) * 0.35;
  // Ekor melengkung bergoyang (di samping ransel)
  tube(polys, T, [0.65, 1.15, -0.85], [1.75, 1.5 + wag * 0.4, -1.15], 0.3, fur);
  tube(polys, T, [1.75, 1.5 + wag * 0.4, -1.15], [2.0 + wag, 2.55, -0.75], 0.27, fur);
  ellipsoid(polys, T, 2.0 + wag, 2.7, -0.72, 0.34, 0.4, 0.34, "#fff3e0");
  // Ransel astronaut
  box(polys, T, 0, 2.25, -1.05, 1.7, 2.1, 0.75, "#38d6f5");
  box(polys, T, 0, 2.9, -1.48, 1.1, 0.5, 0.18, "#ffd166", true);
  box(polys, T, -0.42, 1.85, -1.48, 0.42, 0.9, 0.18, "#e8ecf7");
  box(polys, T, 0.42, 1.85, -1.48, 0.42, 0.9, 0.18, "#e8ecf7");
  // Kaki + sepatu bot
  for (const s of [-1, 1] as const) {
    const sw = s * swing;
    tube(polys, T, [s * 0.5, 1.3, 0], [s * 0.56, 0.5, sw], 0.34, suitDark);
    box(polys, T, s * 0.56, 0.26, 0.18 + sw, 0.78, 0.52, 1.2, "#ff5a5a");
  }
  // Badan baju astronaut putih + perut + sabuk + panel dada
  ellipsoid(polys, T, 0, 2.1, 0, 1.08, 1.18, 0.92, suit);
  ellipsoid(polys, T, 0, 1.98, 0.52, 0.74, 0.88, 0.52, "#dceaff");
  ellipsoid(polys, T, 0, 1.3, 0, 1.1, 0.3, 0.94, "#ffb340");
  box(polys, T, 0, 2.52, 0.9, 0.95, 0.68, 0.28, "#39415e");
  box(polys, T, -0.28, 2.62, 1.06, 0.2, 0.2, 0.08, "#ff5a5a", true);
  box(polys, T, 0.02, 2.62, 1.06, 0.2, 0.2, 0.08, "#3fe0a0", true);
  box(polys, T, 0.32, 2.62, 1.06, 0.2, 0.2, 0.08, "#ffd166", true);
  box(polys, T, 0, 2.32, 1.06, 0.72, 0.14, 0.08, "#7df3ff", true);
  // Tangan kiri (turun, ikut berayun saat berjalan)
  tube(polys, T, [-1.0, 2.8, 0], [-1.55, 2.05, 0.2 - swing], 0.32, suitDark);
  tube(polys, T, [-1.55, 2.05, 0.2 - swing], [-1.68, 1.5, 0.42 - swing], 0.29, suitDark);
  ellipsoid(polys, T, -1.7, 1.38, 0.46 - swing, 0.4, 0.42, 0.4, fur);
  // Tangan kanan: terangkat & melambai kiri-kanan
  const w = cat.wave;
  const elbow: V = [1.55 + 0.15 * w, 2.05 + 1.15 * w, 0.2 + swing * (1 - w)];
  const pawWave = Math.sin(cat.time * 7) * 0.6 * w;
  const paw: V = [1.68 + 0.25 * w + pawWave, 1.5 + 2.85 * w, 0.42 + swing * (1 - w)];
  tube(polys, T, [1.0, 2.8, 0], elbow, 0.32, suitDark);
  tube(polys, T, elbow, paw, 0.29, suitDark);
  ellipsoid(polys, T, paw[0], paw[1] + 0.12, paw[2], 0.46, 0.5, 0.44, fur);
  ellipsoid(polys, T, paw[0], paw[1] + 0.1, paw[2] + 0.4, 0.24, 0.28, 0.12, "#ffb3c2", undefined, true);
  // Kepala (bisa miring) di dalam helm kaca
  const tilt = cat.headTilt, cosT = Math.cos(tilt), sinT = Math.sin(tilt);
  const Th: Xform = (x, y, z) => T(x * cosT - (y - 3.55) * sinT, 3.55 + x * sinT + (y - 3.55) * cosT, z);
  ellipsoid(polys, Th, 0, 3.9, 0.05, 1.05, 0.95, 0.95, fur);
  for (const s of [-1, 1] as const) {
    // Telinga segitiga + bagian dalam merah muda
    const a: V[] = [[s * 0.22, 4.55, -0.2], [s * 1.02, 4.62, -0.2], [s * 0.8, 5.5, -0.2]];
    const b: V[] = a.map((p) => [p[0], p[1], 0.24] as V);
    polys.push({ pts: a.map((p) => Th(...p)), color: fur });
    polys.push({ pts: b.map((p) => Th(...p)).reverse(), color: "#e07f24" });
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      quad(polys, Th(...a[i]), Th(...a[j]), Th(...b[j]), Th(...b[i]), "#e07f24");
    }
    polys.push({ pts: [Th(s * 0.42, 4.68, 0.27), Th(s * 0.88, 4.72, 0.27), Th(s * 0.76, 5.24, 0.27)], color: "#ffb3c2", flat: true });
    // Mata, pipi, kumis, belang dahi
    ellipsoid(polys, Th, s * 0.4, 4.08, 0.88, 0.14, 0.2, 0.09, "#26304d", undefined, true);
    ellipsoid(polys, Th, s * 0.45, 4.16, 0.96, 0.05, 0.07, 0.04, "#ffffff", undefined, true);
    ellipsoid(polys, Th, s * 0.7, 3.64, 0.7, 0.22, 0.14, 0.09, "#ffb3c2", undefined, true);
    tube(polys, Th, [s * 0.45, 3.62, 0.95], [s * 1.35, 3.78, 0.75], 0.03, "#fff3e0");
    tube(polys, Th, [s * 0.45, 3.5, 0.95], [s * 1.32, 3.38, 0.75], 0.03, "#fff3e0");
    box(polys, Th, s * 0.34, 4.72, 0.62, 0.16, 0.42, 0.3, "#d97a1f");
  }
  box(polys, Th, 0, 4.78, 0.6, 0.16, 0.42, 0.3, "#d97a1f");
  ellipsoid(polys, Th, 0, 3.56, 0.82, 0.56, 0.4, 0.4, "#fff3e0"); // moncong krem
  ellipsoid(polys, Th, 0, 3.74, 1.16, 0.19, 0.13, 0.1, "#ff7d9c", undefined, true); // hidung
  tube(polys, Th, [0, 3.62, 1.14], [-0.18, 3.44, 1.08], 0.035, "#b3546e"); // mulut
  tube(polys, Th, [0, 3.62, 1.14], [0.18, 3.44, 1.08], 0.035, "#b3546e");
  // Helm kaca transparan + ring leher
  ellipsoid(polys, T, 0, 4.05, 0, 1.42, 1.5, 1.42, "#aee6ff", 0.16, true);
  ellipsoid(polys, T, 0, 2.98, 0, 1.18, 0.3, 1.18, "#ffb340");
  /* Aksesoris kucing pemain + api jetpack */
  if (isPlayer) {
    if (GX.cat.accessory === "pita") {
      ellipsoid(polys, Th, 0.95, 5.05, 0.35, 0.42, 0.28, 0.18, "#ff5a8a", undefined, true);
      ellipsoid(polys, Th, 0.45, 5.3, 0.35, 0.4, 0.26, 0.18, "#ff8fab", undefined, true);
      ellipsoid(polys, Th, 0.72, 5.16, 0.45, 0.2, 0.2, 0.2, "#ffd166", undefined, true);
    } else if (GX.cat.accessory === "topi") {
      ellipsoid(polys, Th, 0, 5.05, 0, 1.05, 0.28, 1.05, "#38d6f5", undefined, true);
      ellipsoid(polys, Th, 0, 5.45, 0, 0.68, 0.55, 0.68, "#2b7fe0");
      ellipsoid(polys, Th, 0, 5.95, 0, 0.22, 0.22, 0.22, "#ffd166", undefined, true);
    } else if (GX.cat.accessory === "syal") {
      ellipsoid(polys, T, 0, 3.05, 0.15, 1.25, 0.42, 1.1, "#ff5a5a");
      box(polys, T, 0.75, 2.35, 0.95, 0.55, 1.25, 0.22, "#ff7d7d");
      box(polys, T, 0.75, 1.85, 0.95, 0.55, 0.28, 0.24, "#ffd166", true);
    }
    if (GX.jetpackFlame > 0.02) {
      const fl = 1.6 + GX.jetpackFlame * 2.4 * (0.85 + 0.3 * Math.sin(cat.time * 34));
      const [fc1, fc2] = flameColors(cat.time);
      for (const sx of [-0.45, 0.45]) {
        tube(polys, T, [sx, 1.55, -1.25], [sx, 1.55 - fl, -1.35], 0.3, fc1);
        tube(polys, T, [sx, 1.55, -1.25], [sx, 1.55 - fl * 0.6, -1.32], 0.17, fc2);
      }
    }
  }
}

/* Anjing astronaut Mars (telinga terkulai, moncong panjang) */
function buildDog(polys: Poly[], cat: CatPose) {
  const S = cat.scale ?? 1;
  const fur = cat.fur ?? "#c98a5a";
  const T: Xform = (x, y, z) => add(cat.pos, add(add(scl(cat.right, x * S), scl(cat.up, y * S)), scl(cat.fwd, z * S)));
  const swing = cat.walk ? Math.sin(cat.walk) * 0.32 : 0;
  const wag = Math.sin(cat.time * 9) * 0.5;
  tube(polys, T, [0, 1.2, -0.9], [wag, 2.2, -1.7], 0.26, fur);
  box(polys, T, 0, 2.25, -1.05, 1.7, 2.1, 0.75, "#ff8a5a");
  for (const s of [-1, 1] as const) {
    tube(polys, T, [s * 0.5, 1.3, 0], [s * 0.56, 0.5, s * swing], 0.34, "#f4f7ff");
    box(polys, T, s * 0.56, 0.26, 0.18 + s * swing, 0.78, 0.52, 1.2, "#38d6f5");
  }
  ellipsoid(polys, T, 0, 2.1, 0, 1.08, 1.18, 0.92, "#f4f7ff");
  ellipsoid(polys, T, 0, 1.3, 0, 1.1, 0.3, 0.94, "#ff8a5a");
  tube(polys, T, [-1.0, 2.8, 0], [-1.65, 1.55, 0.4 - swing], 0.32, "#eef2ff");
  ellipsoid(polys, T, -1.68, 1.42, 0.44 - swing, 0.42, 0.44, 0.42, fur);
  const w = cat.wave;
  const paw: V = [1.68 + Math.sin(cat.time * 7) * 0.55 * w, 1.5 + 2.85 * w, 0.42];
  tube(polys, T, [1.0, 2.8, 0], [1.65, 2.1 + 1.1 * w, 0.2], 0.32, "#eef2ff");
  tube(polys, T, [1.65, 2.1 + 1.1 * w, 0.2], paw, 0.29, "#eef2ff");
  ellipsoid(polys, T, paw[0], paw[1] + 0.12, paw[2], 0.46, 0.5, 0.44, fur);
  ellipsoid(polys, T, 0, 3.9, 0.05, 1.02, 0.95, 0.95, fur);
  for (const s of [-1, 1] as const) {
    ellipsoid(polys, T, s * 1.05, 3.85, 0, 0.34, 0.85, 0.55, shadeHex(fur, 0.65));
    ellipsoid(polys, T, s * 0.4, 4.15, 0.9, 0.15, 0.2, 0.09, "#26304d", undefined, true);
    ellipsoid(polys, T, s * 0.45, 4.23, 0.98, 0.05, 0.07, 0.04, "#ffffff", undefined, true);
  }
  ellipsoid(polys, T, 0, 3.55, 0.95, 0.52, 0.4, 0.62, "#fff3e0");
  ellipsoid(polys, T, 0, 3.72, 1.52, 0.24, 0.18, 0.14, "#26304d", undefined, true);
  ellipsoid(polys, T, 0, 3.28, 1.25, 0.2, 0.3, 0.12, "#ff8fab", undefined, true);
  ellipsoid(polys, T, 0, 4.05, 0, 1.42, 1.5, 1.42, "#ffd9c2", 0.16, true);
  ellipsoid(polys, T, 0, 2.98, 0, 1.18, 0.3, 1.18, "#ff8a5a");
}

/* ===== Mobil luar angkasa / robot penjelajah ===== */
interface RoverPose {
  pos: V; right: V; up: V; fwd: V;
  wheel: number; leg: number; arm: number; weap: number;
  catWave: number; showCat: boolean; time: number; scale?: number;
}
interface CityData { pos: V }
interface Rock { pos: V; size: number; alive: boolean; seed: number; big: boolean; height: number }
/* Ketinggian permukaan batu di titik (x,z): profil kubah yang sama persis
   dengan mesh batu yang digambar, 0 di tepinya dan tertinggi di tengah. */
function rockHeightAt(rock: Rock, x: number, z: number): number {
  if (!rock.alive) return 0;
  const dx = (x - rock.pos[0]) / rock.size;
  const dz = (z - rock.pos[2]) / (rock.size * 0.88);
  const q = dx * dx + dz * dz;
  if (q >= 1) return 0;
  return rock.height * Math.pow(1 - q, 0.85);
}
/* Ketinggian tanah konsisten: permukaan tertinggi di bawah titik itu
   (tanah datar y=0 atau permukaan batu yang sedang dipanjat). */
function surfaceHeightAt(x: number, z: number, rocks: Rock[]): number {
  let h = 0;
  for (const rock of rocks) {
    if (Math.abs(x - rock.pos[0]) > rock.size || Math.abs(z - rock.pos[2]) > rock.size) continue;
    const rh = rockHeightAt(rock, x, z);
    if (rh > h) h = rh;
  }
  return h;
}
interface Shot { pos: V; vel: V; life: number; color: string }
interface Particle { pos: V; vel: V; life: number; color: string; size: number }
interface CranePose { shoulder: V; elbow: V; claw: V; grip: number }

function buildRover(polys: Poly[], cfg: RoverConfig, p: RoverPose) {
  const SC = p.scale ?? 1;
  const T: Xform = (x, y, z) => add(p.pos, add(add(scl(p.right, x * SC), scl(p.up, y * SC)), scl(p.fwd, z * SC)));
  const col = cfg.color;
  const dark = shadeHex(col, 0.62);
  // Kaki robot (bergerak bergantian seperti laba-laba)
  const legAt = (side: number, z: number, idx: number) => {
    const phase = p.leg + ((idx + (side > 0 ? 1 : 0)) % 2) * Math.PI;
    const swing = Math.sin(phase) * 0.95;
    const lift = Math.max(0, Math.cos(phase)) * 0.85;
    const hip: V = [side * 2.6, 2.9, z];
    const knee: V = [side * 4.7, 3.9 + lift, z + swing * 0.5];
    const foot: V = [side * 5.3, 0.3 + lift, z + swing];
    tube(polys, T, hip, knee, 0.42, "#39415e");
    tube(polys, T, knee, foot, 0.34, "#59648a");
    ellipsoid(polys, T, knee[0], knee[1], knee[2], 0.55, 0.55, 0.55, "#ffb340");
    box(polys, T, foot[0], foot[1] - 0.075, foot[2] + 0.3, 1.1, 0.45, 1.7, dark);
  };
  // Roda besar (berputar, jari-jari terlihat)
  const wheelAt = (side: number, z: number, r: number) => {
    const cx = side * 3.25, cy = r;
    tube(polys, T, [cx - side * 0.55, cy, z], [cx + side * 0.55, cy, z], r, "#232a42");
    tube(polys, T, [cx + side * 0.5, cy, z], [cx + side * 0.72, cy, z], r * 0.42, "#ffb340");
    for (let i = 0; i < 3; i++) {
      const a = p.wheel + (i * Math.PI * 2) / 3;
      tube(polys, T, [cx + side * 0.68, cy, z], [cx + side * 0.68, cy + Math.sin(a) * r * 0.85, z + Math.cos(a) * r * 0.85], 0.17, "#e8ecf7");
    }
    tube(polys, T, [side * 2.4, 2.7, z], [cx, cy, z], 0.3, "#39415e");
  };
  if (cfg.drive === "roda4") { for (const s of [-1, 1]) { wheelAt(s, 2.8, 1.5); wheelAt(s, -2.8, 1.5); } }
  else if (cfg.drive === "roda6") { for (const s of [-1, 1]) for (const z of [3.1, 0, -3.1]) wheelAt(s, z, 1.32); }
  else if (cfg.drive === "kaki6") { for (const s of [-1, 1]) [-2.9, 0, 2.9].forEach((z, i) => legAt(s, z, i)); }
  else { for (const s of [-1, 1]) { wheelAt(s, -3.0, 1.65); legAt(s, 0.6, 0); legAt(s, 3.1, 1); } }

  // Badan mobil
  box(polys, T, 0, 2.75, 0, 5.7, 1.9, 7.8, col);
  box(polys, T, 0, 1.95, 0, 6.1, 0.55, 8.1, dark);
  box(polys, T, 0, 2.45, 4.25, 4.7, 1.25, 1.1, dark);
  box(polys, T, -1.55, 2.6, 4.85, 0.95, 0.6, 0.18, "#ffe9b0", true);
  box(polys, T, 1.55, 2.6, 4.85, 0.95, 0.6, 0.18, "#ffe9b0", true);
  box(polys, T, 0, 3.78, -0.2, 5.0, 0.35, 6.4, shadeHex(col, 1.12));
  box(polys, T, -2.9, 3.1, -2.2, 0.35, 1.1, 3.4, "#2b7fe0"); // panel surya
  box(polys, T, 2.9, 3.1, -2.2, 0.35, 1.1, 3.4, "#2b7fe0");
  tube(polys, T, [-2.2, 3.9, -3.4], [-2.2, 6.4, -3.7], 0.11, "#c8d2f2");
  ellipsoid(polys, T, -2.2, 6.55, -3.72, 0.3, 0.3, 0.3, Math.sin(p.time * 5) > 0 ? "#ff5a5a" : "#7a2e3f", undefined, true);
  // Kursi + kucing di dalam kubah kaca
  box(polys, T, 0, 3.95, 0.15, 2.5, 0.5, 2.5, "#7a2e3f");
  box(polys, T, 0, 4.6, -1.05, 2.5, 1.7, 0.45, "#8c3649");
  if (p.showCat) {
    buildCat(polys, {
      pos: T(0, 4.05, 0.25), right: p.right, up: p.up, fwd: p.fwd,
      wave: p.catWave, walk: 0, headTilt: p.catWave * 0.14, time: p.time, scale: 0.5 * SC,
    });
  }
  ellipsoid(polys, T, 0, 4.05, 0.25, 2.55, 0.42, 2.55, "#ffb340");
  ellipsoid(polys, T, 0, 5.15, 0.25, 2.35, 1.95, 2.35, "#aee6ff", 0.2, true);

  // Tangan robot capit bersendi
  const armAt = (side: number) => {
    const a = p.arm; // 0 diam, 1 menjulur penuh
    const shoulder: V = [side * 2.95, 3.55, 2.7];
    const elbow: V = [side * (4.15 + a * 0.5), 4.7 + a * 0.7, 3.6 + a * 1.6];
    const wrist: V = [side * (3.7 - a * 0.4), 3.4 - a * 1.5, 5.6 + a * 3.4];
    box(polys, T, shoulder[0], shoulder[1], shoulder[2], 1.15, 1.15, 1.15, "#39415e");
    tube(polys, T, shoulder, elbow, 0.42, "#ffb340");
    ellipsoid(polys, T, elbow[0], elbow[1], elbow[2], 0.58, 0.58, 0.58, "#39415e");
    tube(polys, T, elbow, wrist, 0.36, "#c8d2f2");
    ellipsoid(polys, T, wrist[0], wrist[1], wrist[2], 0.5, 0.5, 0.5, "#ff5a5a");
    const open = 0.55 + Math.sin(Math.min(1, a) * Math.PI) * 0.75;
    for (const f of [-1, 1]) {
      const tip: V = [wrist[0] + f * open, wrist[1] - 0.55, wrist[2] + 1.65];
      tube(polys, T, wrist, [wrist[0] + f * open * 1.25, wrist[1] + 0.1, wrist[2] + 0.85], 0.2, "#39415e");
      tube(polys, T, [wrist[0] + f * open * 1.25, wrist[1] + 0.1, wrist[2] + 0.85], tip, 0.16, "#39415e");
    }
  };
  if (cfg.arms >= 1) armAt(1);
  if (cfg.arms >= 2) armAt(-1);

  // Senjata / alat di atas mobil (kartun)
  cyl(polys, T, 3.85, 4.75, 1.05, 1.2, "#39415e", 8);
  // geser basis senjata ke belakang dengan kotak alas
  box(polys, T, 0, 4.05, -2.75, 2.5, 0.7, 2.5, "#2c3350");
  if (cfg.weapon === "laser") {
    box(polys, T, 0, 5.15, -2.75, 1.7, 1.15, 2.2, "#59648a");
    for (const s of [-0.45, 0.45]) tube(polys, T, [s, 5.35, -1.9], [s, 5.5, 1.6], 0.24, "#39415e");
    ellipsoid(polys, T, 0, 5.95, -2.75, 0.52, 0.72, 0.52, "#38d6f5", undefined, true);
    ellipsoid(polys, T, -0.45, 5.52, 1.75, 0.3, 0.3, 0.3, "#7df3ff", undefined, true);
    ellipsoid(polys, T, 0.45, 5.52, 1.75, 0.3, 0.3, 0.3, "#7df3ff", undefined, true);
  } else if (cfg.weapon === "bola") {
    box(polys, T, 0, 5.0, -2.75, 1.9, 1.3, 2.0, "#59648a");
    tube(polys, T, [0, 5.35, -2.2], [0, 6.15, 0.9], 0.72, "#39415e");
    ellipsoid(polys, T, 0, 6.2, 1.05, 0.78, 0.78, 0.78, "#b78bff", undefined, true);
    ellipsoid(polys, T, -1.15, 4.75, -3.5, 0.55, 0.55, 0.55, "#b78bff", undefined, true);
    ellipsoid(polys, T, 1.15, 4.75, -3.5, 0.55, 0.55, 0.55, "#ffd166", undefined, true);
  } else {
    box(polys, T, 0, 5.0, -2.6, 1.8, 1.25, 2.1, "#59648a");
    const spin = p.weap * 14;
    tube(polys, T, [0, 5.2, -1.8], [0, 4.55, 1.2], 0.62, "#ffb340");
    tube(polys, T, [0, 4.55, 1.2], [0, 4.15, 2.9], 0.34, "#c8d2f2");
    tube(polys, T, [0, 4.15, 2.9], [0, 3.95, 3.9], 0.1, "#39415e");
    for (let i = 0; i < 3; i++) {
      const a = spin + (i * Math.PI * 2) / 3;
      box(polys, T, Math.cos(a) * 0.62, 4.5 + Math.sin(a) * 0.62, 1.7, 0.34, 0.34, 1.5, "#ff5a5a");
    }
  }
}

/* Sparepart tambahan mobil (semua gratis) — digambar di koordinat lokal mobil */
function buildRoverMods(polys: Poly[], glows: { p: V; r: number; color: string }[], p: RoverPose) {
  const SC = p.scale ?? 1;
  const T: Xform = (x, y, z) => add(p.pos, add(add(scl(p.right, x * SC), scl(p.up, y * SC)), scl(p.fwd, z * SC)));
  const m = GX.roverMods;
  if (m.lampuSorot) {
    for (const s of [-1.55, 1.55]) {
      ellipsoid(polys, T, s * 1.2, 1.2, 11, 1.7, 1.1, 5.5, "#ffe9b0", 0.13, true);
      ellipsoid(polys, T, s * 1.35, 0.35, 16.5, 2.3, 0.22, 3.2, "#ffe9b0", 0.3, true);
      glows.push({ p: T(s, 2.6, 5.2), r: 22, color: "rgba(255,233,176,0.35)" });
    }
  }
  if (m.bendera) {
    tube(polys, T, [2.5, 3.4, -3.8], [2.5, 8.6, -4.1], 0.11, "#c8d2f2");
    const wav = Math.sin(p.time * 7) * 0.35;
    quad(polys, T(2.5, 8.5, -4.1), T(2.5, 8.1 + wav, -6.4), T(2.5, 6.9 + wav, -6.4), T(2.5, 7.3, -4.1), "#ff5a8a", undefined, true);
    ellipsoid(polys, T, 2.5, 7.7 + wav * 0.5, -5.25, 0.08, 0.42, 0.5, "#ffffff", undefined, true);
  }
  if (m.sayapKecil) {
    for (const s of [-1, 1]) {
      quad(polys, T(s * 2.6, 3.6, -1.2), T(s * 6.6, 4.5, -3.4), T(s * 6.6, 4.5, -4.6), T(s * 2.6, 3.6, -3.6), "#38d6f5");
      quad(polys, T(s * 6.6, 4.5, -3.4), T(s * 6.6, 5.6, -4.4), T(s * 6.6, 4.5, -4.6), T(s * 6.6, 4.5, -4.6), "#ff5a5a");
    }
  }
  if (m.antena) {
    tube(polys, T, [2.3, 3.9, 2.6], [2.7, 7.6, 2.2], 0.09, "#c8d2f2");
    ellipsoid(polys, T, 2.72, 7.85, 2.18, 0.34, 0.34, 0.34, Math.sin(p.time * 6) > 0 ? "#3fe0a0" : "#1d7a52", undefined, true);
    glows.push({ p: T(2.72, 7.85, 2.18), r: 13, color: "rgba(63,224,160,0.35)" });
  }
  if (m.perisai) {
    const pulse = 1 + Math.sin(p.time * 3.2) * 0.05;
    ellipsoid(polys, T, 0, 3.6, 0, 6.4 * pulse, 5.4 * pulse, 7.6 * pulse, "#7df3ff", 0.14 + 0.05 * Math.sin(p.time * 3.2), true);
    ellipsoid(polys, T, 0, 3.6, 0, 6.4 * pulse, 0.35, 7.6 * pulse, "#38d6f5", 0.35, true);
  }
}

/* Tangan robot besar bengkel (lengan bersendi + capit) */
function buildCrane(polys: Poly[], cr: CranePose) {
  const base: V = [52, 0, -38];
  box(polys, ident(), base[0], 3, base[2], 11, 6, 11, "#39415e");
  cyl(polys, ident(base[0], 0, base[2]), 5, 50, 3.4, 2.7, "#ffb340", 8);
  box(polys, ident(), base[0], 52, base[2], 8, 5, 8, "#39415e");
  tube(polys, ident(), cr.shoulder, cr.elbow, 1.75, "#ffb340");
  tube(polys, ident(), cr.elbow, cr.claw, 1.35, "#f59a3c");
  ellipsoid(polys, ident(), cr.shoulder[0], cr.shoulder[1], cr.shoulder[2], 3.1, 3.1, 3.1, "#39415e");
  ellipsoid(polys, ident(), cr.elbow[0], cr.elbow[1], cr.elbow[2], 2.7, 2.7, 2.7, "#ff5a5a");
  ellipsoid(polys, ident(), cr.claw[0], cr.claw[1], cr.claw[2], 2.1, 2.1, 2.1, "#39415e");
  box(polys, ident(), cr.claw[0], cr.claw[1] - 1.6, cr.claw[2], 6.4, 1.7, 6.4, "#59648a");
  const spread = 4.6 - cr.grip * 1.5;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const top: V = [cr.claw[0] + sx * spread, cr.claw[1] - 2.2, cr.claw[2] + sz * spread];
    const mid: V = [cr.claw[0] + sx * (spread + 0.7), cr.claw[1] - 5.6, cr.claw[2] + sz * (spread + 0.7)];
    const tip: V = [cr.claw[0] + sx * (spread - cr.grip * 1.1), cr.claw[1] - 8.2, cr.claw[2] + sz * (spread - cr.grip * 1.1)];
    tube(polys, ident(), top, mid, 0.55, "#39415e");
    tube(polys, ident(), mid, tip, 0.45, "#39415e");
  }
}

/* Kota para kucing di Bulan */
function buildCity(polys: Poly[], labels: Label[], glows: { p: V; r: number; color: string }[], city: CityData, time: number,
  anim: { t: number; roverPos: V } | null = null) {
  /* Kota menapak di tanah DATAR y=0; gerbang (z lokal negatif) menghadap pemain yang datang dari selatan */
  const S = 0.58;
  /* Semua bangunan menapak di atas permukaan pad kota (y=0,15), pad menapak di tanah datar y=0 */
  const T: Xform = (x, y, z) => [city.pos[0] + x * S, 0.15 + y * S, city.pos[2] - z * S];
  const pad: V[] = [];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; pad.push([city.pos[0] + Math.cos(a) * 27 * S, 0.12, city.pos[2] - Math.sin(a) * 27 * S]); }
  polys.push({ pts: pad, color: "#8f95a1", flat: true });
  const dome = (x: number, z: number, r: number, house: string) => {
    cyl(polys, (lx, ly, lz) => T(lx + x, ly, lz + z), 0, 1.8, r, r, "#59648a", 10);
    box(polys, T, x, r * 0.42, z, r * 1.05, r * 0.85, r * 1.05, house);
    box(polys, T, x, r * 0.95, z, r * 1.3, r * 0.32, r * 1.3, "#ff5a5a");
    box(polys, T, x, 1.7, z - r * 0.56, 1.7, 3.2, 0.35, "#39415e");
    box(polys, T, x - r * 0.3, r * 0.55, z - r * 0.54, 1.1, 1.1, 0.3, "#ffe9b0", true);
    box(polys, T, x + r * 0.3, r * 0.55, z - r * 0.54, 1.1, 1.1, 0.3, "#ffe9b0", true);
    /* Kubah kaca hanya setengah bola atas: tepinya tepat menapak di pad,
       tidak ada bagian kaca yang masuk ke dalam tanah */
    {
      const segN = 12, ringN = 4;
      const ptAt = (ri: number, i: number): V => {
        const phi = (ri / ringN) * (Math.PI / 2);
        const a = (i / segN) * Math.PI * 2;
        return T(x + Math.cos(a) * r * Math.sin(phi), 1.2 + r * 0.92 * Math.cos(phi), z + Math.sin(a) * r * Math.sin(phi));
      };
      for (let ri = 0; ri < ringN; ri++) for (let i = 0; i < segN; i++) {
        const j = (i + 1) % segN;
        polys.push({ pts: [ptAt(ri, i), ptAt(ri, j), ptAt(ri + 1, j), ptAt(ri + 1, i)], color: "#aee6ff", alpha: 0.18, flat: true });
      }
    }
    glows.push({ p: T(x, r * 0.8, z), r: 22, color: "rgba(255,220,150,0.22)" });
  };
  dome(-13, -4, 7, "#ffd9a0");
  dome(12, -7, 6, "#ffc2d1");
  dome(-5, 13, 5.5, "#b8f4d8");
  dome(15, 9, 4.6, "#c9d8ff");
  dome(2, 2, 4, "#fff3b0");
  // Menara kecil + bendera
  cyl(polys, (lx, ly, lz) => T(lx - 17, ly, lz + 11), 0, 15, 2.3, 1.8, "#e8ecf7", 8);
  ellipsoid(polys, T, -17, 15.8, 11, 2.7, 2.2, 2.7, "#38d6f5", 0.35, true);
  tube(polys, T, [-17, 17, 11], [-17, 21.5, 11], 0.14, "#39415e");
  const wav = Math.sin(time * 6) * 0.5;
  quad(polys, T(-17, 21.4, 11), T(-13.4, 20.9 + wav, 11), T(-13.4, 19.3 + wav, 11), T(-17, 19.7, 11), "#ff5a5a", undefined, true);
  ellipsoid(polys, T, -17, 21.8, 11, 0.45, 0.45, 0.45, Math.sin(time * 4) > 0 ? "#ffd166" : "#8a6a2a", undefined, true);
  // Lampu-lampu kota
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const x = Math.cos(a) * 21, z = Math.sin(a) * 21;
    tube(polys, T, [x, 0, z], [x, 5.2, z], 0.22, "#39415e");
    ellipsoid(polys, T, x, 5.6, z, 0.75, 0.75, 0.75, "#ffe9b0", undefined, true);
    glows.push({ p: T(x, 5.6, z), r: 16, color: "rgba(255,225,160,0.3)" });
  }
  // Gerbang + papan nama
  box(polys, T, -6, 4.5, -20, 1.2, 9, 1.2, "#ffb340");
  box(polys, T, 6, 4.5, -20, 1.2, 9, 1.2, "#ffb340");
  box(polys, T, 0, 9.4, -20, 14, 2.4, 1, "#39415e");
  labels.push({ p: T(0, 9.4, -20.8), text: GX.planet === "mars" ? "🐶 KOLONI ANJING 🔴" : "🐱 KOTA KUCING 🌙", color: "#ffd166", size: 15 });
  // Kucing koloni: bersembunyi di kubah, keluar menyambut saat animasi penyambutan
  if (anim) {
    const origins: { x: number; z: number; fur: string }[] = [
      { x: -13, z: -10.5, fur: "#9aa3b5" },
      { x: 12, z: -13, fur: "#f2f2f2" },
      { x: -5, z: 7.5, fur: "#4a4a5e" },
      { x: 15, z: 4.5, fur: "#f7d9a8" },
      { x: 2, z: -2, fur: "#c98a5a" },
    ];
    const toCityRaw = sub(city.pos, anim.roverPos);
    const toCity = norm([toCityRaw[0], 0, toCityRaw[2]]);
    const side = norm(cross(toCity, [0, 1, 0]));
    origins.forEach((g, i) => {
      const start = T(g.x, 0, g.z);
      const end = add(anim.roverPos, add(scl(toCity, 8 + (i % 2) * 3), scl(side, (i - 2) * 4)));
      const u = smooth((anim.t - 0.4 - i * 0.35) / 3.6);
      const hop = u > 0 && u < 1 ? Math.abs(Math.sin(time * 6 + i * 1.4)) * 0.55 : Math.abs(Math.sin(time * 3 + i * 1.3)) * 0.22;
      const raw = lerpV(start, end, u);
      /* Kaki tepat di permukaan: di atas pad kota y=0,15, di tanah Bulan y=0 */
      const groundY = Math.hypot(raw[0] - city.pos[0], raw[2] - city.pos[2]) < 15.4 ? 0.15 : 0;
      const pos: V = [raw[0], groundY + hop, raw[2]];
      const up: V = [0, 1, 0];
      const toRoverRaw = sub(anim.roverPos, pos);
      const fwd = norm([toRoverRaw[0], 0, toRoverRaw[2]]);
      (GX.planet === "mars" ? buildDog : buildCat)(polys, {
        pos, right: norm(cross(fwd, up)), up, fwd,
        wave: smooth((anim.t - 0.8) / 1.2),
        walk: u > 0 && u < 1 ? time * 9 + i : 0,
        headTilt: 0.12 + Math.sin(time * 2 + i) * 0.06,
        time: time + i * 0.7, scale: 0.92, fur: g.fur,
      });
    });
  }
}

/* Bintang dibatasi: 170 titik arah tetap */
const STARS: { dir: V; r: number; tw: number }[] = Array.from({ length: 170 }, (_, i) => {
  const rnd = (n: number) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
  const th = rnd(1) * Math.PI * 2, ph = Math.acos(2 * rnd(2) - 1);
  return { dir: [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)], r: 0.7 + rnd(3) * 1.6, tw: rnd(4) * 6.28 };
});

/* Cahaya melayang di bawah kendaraan: disc lantai + kerucut berkas + glow */
function buildHoverLight(polys: Poly[], glows: { p: V; r: number; color: string }[], cx: number, cz: number, radius: number, color: string, glowColor: string, intensity: number, height: number, time: number, phase: number) {
  if (intensity <= 0.02) return;
  const pulse = 0.72 + 0.28 * Math.sin(time * 2.1 + phase);
  const a = clamp(intensity * pulse, 0, 1);
  const segN = 18;
  const disc = (rad: number, y: number) => {
    const pts: V[] = [];
    for (let i = 0; i < segN; i++) { const ang = (i / segN) * Math.PI * 2; pts.push([cx + Math.cos(ang) * rad, y, cz + Math.sin(ang) * rad]); }
    return pts;
  };
  polys.push({ pts: disc(radius, 0.22), color, alpha: 0.32 * a, flat: true });
  polys.push({ pts: disc(radius * 0.62, 0.3), color: "#ffffff", alpha: 0.22 * a, flat: true });
  // ring luar
  for (let i = 0; i < segN; i++) {
    const a0 = (i / segN) * Math.PI * 2, a1 = ((i + 1) / segN) * Math.PI * 2;
    quad(polys,
      [cx + Math.cos(a0) * radius, 0.26, cz + Math.sin(a0) * radius],
      [cx + Math.cos(a1) * radius, 0.26, cz + Math.sin(a1) * radius],
      [cx + Math.cos(a1) * radius * 0.82, 0.26, cz + Math.sin(a1) * radius * 0.82],
      [cx + Math.cos(a0) * radius * 0.82, 0.26, cz + Math.sin(a0) * radius * 0.82],
      color, 0.55 * a, true);
  }
  // kerucut berkas cahaya dari lantai ke kendaraan
  const topR = radius * 0.34;
  const topY = height;
  for (let i = 0; i < segN; i++) {
    const a0 = (i / segN) * Math.PI * 2, a1 = ((i + 1) / segN) * Math.PI * 2;
    quad(polys,
      [cx + Math.cos(a0) * radius, 0.25, cz + Math.sin(a0) * radius],
      [cx + Math.cos(a1) * radius, 0.25, cz + Math.sin(a1) * radius],
      [cx + Math.cos(a1) * topR, topY, cz + Math.sin(a1) * topR],
      [cx + Math.cos(a0) * topR, topY, cz + Math.sin(a0) * topR],
      color, 0.09 * a, true);
  }
  glows.push({ p: [cx, height * 0.55, cz], r: radius * 3.2, color: glowColor });
}

/* ---------- Membangun adegan ---------- */
interface SceneOpts {
  config: Config; rocketPos: V; F: V; R: V; B: V;
  roofOpen: number; flame: number; time: number; throttle: number;
  showExterior: boolean; showInterior: boolean; speedKms: number; fuel: number; fuelMax: number;
  doorOpen: number; dust: number; cat: CatPose | null;
  roverCfg: RoverConfig; roverPose: RoverPose | null; crane: CranePose | null;
  cargoOpen: number; rampOpen: number; city: CityData | null;
  rocks: Rock[]; craters: { pos: V; size: number }[];
  shots: Shot[]; particles: Particle[];
  beam: { a: V; b: V; color: string } | null;
  earthOverride: V | null; showHangar: boolean; flatMoon: boolean;
  cityAnim: { t: number; roverPos: V } | null;
  landNormal: V | null; trail: { from: V; to: V } | null;
  rocketLight: number; roverLight: number;
}
interface Label { p: V; text: string; color: string; size: number }

function buildScene(o: SceneOpts): { polys: Poly[]; labels: Label[]; glows: { p: V; r: number; color: string }[] } {
  const polys: Poly[] = [];
  const labels: Label[] = [];
  const glows: { p: V; r: number; color: string }[] = [];
  const c = o.config;
  const T: Xform = (x, y, z) => add(o.rocketPos, add(add(scl(o.R, x), scl(o.F, y)), scl(o.B, z)));

  /* Bumi & Bulan low-poly. Bola Bulan hanya terlihat dari luar angkasa saat terbang;
     di map datar yang digambar hanya Bumi di langit. */
  const showSpace = !o.flatMoon && (!o.showHangar || o.roofOpen > 0.5);
  if (o.flatMoon && o.earthOverride) {
    sphere(polys, o.earthOverride, 85, (la, lo) => {
      if (la === 0 || la === 8) return "#eaf6ff";
      const h = Math.sin(la * 12.9 + lo * 78.2) * 43758.5;
      const f = h - Math.floor(h);
      return f > 0.62 ? "#3fbe6e" : f > 0.5 ? "#57c785" : f > 0.18 ? "#2b7fe0" : "#1c5fc4";
    }, 9, 14, o.time * 0.008);
  } else if (showSpace) {
  sphere(polys, EARTH, EARTH_R, (la, lo) => {
    if (la === 0 || la === 8) return "#eaf6ff";
    const h = Math.sin(la * 12.9 + lo * 78.2) * 43758.5;
    const f = h - Math.floor(h);
    return f > 0.62 ? "#3fbe6e" : f > 0.5 ? "#57c785" : f > 0.18 ? "#2b7fe0" : "#1c5fc4";
  }, 9, 14, o.time * 0.008);
  sphere(polys, MOON, MOON_R, (la, lo) => {
    const h = Math.sin(la * 39.7 + lo * 17.3) * 24634.6;
    const f = h - Math.floor(h);
    return f > 0.8 ? "#8b8f98" : f > 0.45 ? "#b9bcc2" : "#cfd1d6";
  }, 9, 14, 0.6);
  }

  /* ===== BENGKEL / HANGAR ===== */
  if (o.showHangar) {
  const W = 68, H = 58; // setengah lebar, tinggi dinding
  // Platform & lantai ubin
  box(polys, ident(), 0, -3.5, 0, W * 2 + 8, 7, W * 2 + 8, "#26356b");
  const tiles = 8, ts = (W * 2) / tiles;
  for (let i = 0; i < tiles; i++) for (let j = 0; j < tiles; j++) {
    const x = -W + i * ts, z = -W + j * ts;
    quad(polys, [x, 0.05, z], [x + ts, 0.05, z], [x + ts, 0.05, z + ts], [x, 0.05, z + ts],
      (i + j) % 2 ? "#2a3866" : "#232f57");
  }
  // Landasan melingkar
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 1) / 16) * Math.PI * 2;
    quad(polys,
      [Math.cos(a0) * 13, 0.12, Math.sin(a0) * 13], [Math.cos(a1) * 13, 0.12, Math.sin(a1) * 13],
      [Math.cos(a1) * 17, 0.12, Math.sin(a1) * 17], [Math.cos(a0) * 17, 0.12, Math.sin(a0) * 17],
      i % 2 ? "#ffb340" : "#39415e");
  }
  // Dinding belakang & samping (panel + jendela)
  const wall = (fixed: number, axis: "x" | "z") => {
    const segs = 6, sw = (W * 2) / segs;
    for (let i = 0; i < segs; i++) {
      const s = -W + i * sw;
      const P = (u: number, y: number): V => axis === "z" ? [u, y, fixed] : [fixed, y, u];
      quad(polys, P(s, 0), P(s + sw, 0), P(s + sw, 30), P(s, 30), i % 2 ? "#33427a" : "#2c3a6e");
      quad(polys, P(s, 30), P(s + sw, 30), P(s + sw, 44), P(s, 44), "#7fd0ff", 0.4, true);
      quad(polys, P(s, 44), P(s + sw, 44), P(s + sw, H), P(s, H), i % 2 ? "#2c3a6e" : "#33427a");
    }
  };
  wall(-W, "z"); wall(-W, "x"); wall(W, "x");
  // Dinding depan rendah + gerbang terbuka
  quad(polys, [-W, 0, W], [-22, 0, W], [-22, 14, W], [-W, 14, W], "#2c3a6e");
  quad(polys, [22, 0, W], [W, 0, W], [W, 14, W], [22, 14, W], "#2c3a6e");
  box(polys, ident(), -22, 20, W, 4, 40, 4, "#ffb340");
  box(polys, ident(), 22, 20, W, 4, 40, 4, "#ffb340");
  box(polys, ident(), 0, 41, W, 48, 3.5, 4, "#39415e");
  // Tiang rangka
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(polys, ident(), sx * (W - 2), H / 2, sz * (W - 2), 3.5, H, 3.5, "#46538a");
  for (const sx of [-1, 1]) box(polys, ident(), sx * (W - 2), H / 2, 0, 3.5, H, 3.5, "#46538a");
  box(polys, ident(), 0, H / 2, -(W - 2), 3.5, H, 3.5, "#46538a");
  // Balok atas dinding
  box(polys, ident(), 0, H, -W + 2, W * 2, 3, 3, "#46538a");
  box(polys, ident(), -W + 2, H, 0, 3, 3, W * 2, "#46538a");
  box(polys, ident(), W - 2, H, 0, 3, 3, W * 2, "#46538a");

  /* Atap dua sisi yang bergeser membuka ke kiri-kanan */
  for (const side of [-1, 1]) {
    const off = side * o.roofOpen * 64;
    const lift = o.roofOpen * 5;
    const xEdge = side * (W + 3) + off, xRidge = off;
    const yEdge = H + 1 + lift, yRidge = H + 11 + lift;
    const segsX = 5, segsZ = 4;
    for (let i = 0; i < segsX; i++) for (let j = 0; j < segsZ; j++) {
      const fx0 = i / segsX, fx1 = (i + 1) / segsX;
      const z0 = -W - 3 + (j / segsZ) * (W * 2 + 6), z1 = -W - 3 + ((j + 1) / segsZ) * (W * 2 + 6);
      const px = (f: number) => xRidge + (xEdge - xRidge) * f;
      const py = (f: number) => yRidge + (yEdge - yRidge) * f;
      quad(polys, [px(fx0), py(fx0), z0], [px(fx1), py(fx1), z0], [px(fx1), py(fx1), z1], [px(fx0), py(fx0), z1],
        (i + j) % 2 ? "#4a5a9e" : "#3d4c8c");
    }
    // Rangka tepi atap + lampu gantung ikut bergeser
    box(polys, ident(), xRidge, yRidge, 0, 3, 2.5, W * 2 + 6, "#ffb340");
    box(polys, ident(), xEdge, yEdge, 0, 3, 2.5, W * 2 + 6, "#39415e");
    for (const lz of [-40, 0, 40]) {
      const lx = xRidge + (xEdge - xRidge) * 0.5, ly = yRidge + (yEdge - yRidge) * 0.5;
      box(polys, ident(), lx, ly - 4, lz, 1, 7, 1, "#39415e");
      box(polys, ident(), lx, ly - 8.5, lz, 7, 2, 7, "#ffe9b0", true);
      glows.push({ p: [lx, ly - 10, lz], r: 26, color: "rgba(255,220,150,0.20)" });
    }
  }
  // Peralatan bengkel: peti, drum bahan bakar, lemari alat
  box(polys, ident(), -52, 5, -48, 16, 10, 12, "#8a5a33");
  box(polys, ident(), -50, 13.5, -48, 11, 7, 9, "#a06a3a");
  box(polys, ident(), 54, 6, -44, 14, 12, 10, "#b78bff");
  box(polys, ident(), 56, 4, 40, 12, 8, 16, "#3fe0a0");
  box(polys, ident(), -56, 4, 34, 12, 8, 14, "#ff5a5a");
  for (let i = 0; i < 3; i++) cyl(polys, ident(48 + i * 9, 0, 52), 0, 11, 3.6, 3.6, i === 1 ? "#ffb340" : "#38d6f5", 8);
  for (let i = 0; i < 2; i++) cyl(polys, ident(-48 - i * 9, 0, -20), 0, 11, 3.6, 3.6, "#59648a", 8);
  if (o.crane) buildCrane(polys, o.crane);
  }

  /* ===== ROKET (eksterior, badan diperbesar + ruang kargo) ===== */
  const r = rocketRadius(c.tank);
  const bodyTop = rocketTop(c.tank);
  const bodyBot = -13;
  if (o.showExterior) {
    if (o.flame > 0.02) {
      const fl = (9 + o.flame * 20) * (0.9 + 0.16 * Math.sin(o.time * 38));
      const [fc1, fc2] = flameColors(o.time);
      cyl(polys, T, bodyBot - 2.5 - fl, bodyBot - 2.5, 0.4, r * 0.42, fc1, 8, false);
      cyl(polys, T, bodyBot - 2.5 - fl * 0.62, bodyBot - 2.5, 0.25, r * 0.26, fc2, 8, false);
      glows.push({ p: T(0, bodyBot - 6, 0), r: 30 + o.flame * 40, color: "rgba(255,190,90,0.30)" });
      if (GX.flame === "bintang") {
        for (let i = 0; i < 7; i++) {
          const a = o.time * 3 + i * 0.9;
          const yy = bodyBot - 4 - ((o.time * 14 + i * 3.7) % Math.max(4, fl));
          ellipsoid(polys, T, Math.cos(a) * r * 0.4, yy, Math.sin(a) * r * 0.4, 0.42, 0.42, 0.42, "#fff6d8", undefined, true);
        }
      }
    }
    const finCount = c.fins === "tiga" ? 3 : c.fins === "empat" ? 4 : 0;
    if (finCount > 0) {
      // Sirip tidak di depan agar pintu kargo mobil tidak terhalang
      fin(polys, T, -1, r, shadeHex(c.color, 0.72), "x");
      fin(polys, T, 1, r, shadeHex(c.color, 0.72), "x");
      if (finCount === 3) fin(polys, T, -1, r, shadeHex(c.color, 0.6), "z");
      if (finCount === 4) {
        const diag: Xform = (x, y, z) => T(x * 0.707 + z * 0.707, y, -x * 0.707 + z * 0.707);
        fin(polys, diag, 1, r, shadeHex(c.color, 0.85), "x");
        const diag2: Xform = (x, y, z) => T(-x * 0.707 + z * 0.707, y, -x * 0.707 - z * 0.707);
        fin(polys, diag2, 1, r, shadeHex(c.color, 0.8), "x");
      }
    }
    cyl(polys, T, bodyBot, bodyTop, r, r, c.color, 12);
    cyl(polys, T, bodyBot + 4.5, bodyBot + 6.2, r + 0.07, r + 0.07, "#39415e", 12, false);
    cyl(polys, T, bodyTop - 3.4, bodyTop - 1.8, r + 0.07, r + 0.07, "#ffb340", 12, false);
    // Hidung / kapsul (bisa emas ✨ gratis)
    const noseCol = GX.rocketMods.hidungEmas ? "#f5c542" : c.color;
    if (c.nose === "kerucut") {
      cyl(polys, T, bodyTop, bodyTop + 5, r, r * 0.55, noseCol, 12, false);
      cyl(polys, T, bodyTop + 5, bodyTop + 10.5, r * 0.55, 0.15, noseCol, 12, false);
    } else if (c.nose === "kubah") {
      cyl(polys, T, bodyTop, bodyTop + 3.4, r, r * 0.82, noseCol, 12, false);
      cyl(polys, T, bodyTop + 3.4, bodyTop + 6.2, r * 0.82, r * 0.42, noseCol, 12, false);
      cyl(polys, T, bodyTop + 6.2, bodyTop + 7.6, r * 0.42, 0.15, noseCol, 12, false);
    } else {
      cyl(polys, T, bodyTop, bodyTop + 8, r, r * 0.34, noseCol, 12, false);
      cyl(polys, T, bodyTop + 8, bodyTop + 15, r * 0.34, 0.12, noseCol, 12, false);
    }
    if (GX.rocketMods.hidungEmas) glows.push({ p: T(0, bodyTop + 5, 0), r: 26, color: "rgba(245,197,66,0.30)" });
    // Jendela kapsul (depan): bulat / bintang / hati
    const wy = bodyTop + 1.6, wz = r * 0.97;
    const win: V[] = [];
    if (GX.rocketMods.jendela === "bintang") {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rad = i % 2 === 0 ? 2.05 : 0.92;
        win.push(T(Math.cos(a) * rad, wy + Math.sin(a) * rad, wz - Math.abs(Math.cos(a)) * 0.3));
      }
    } else if (GX.rocketMods.jendela === "hati") {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(a), 3) / 11;
        const hy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 11;
        win.push(T(hx * 1.15, wy + hy * 1.15, wz - Math.abs(hx) * 0.18));
      }
    } else {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        win.push(T(Math.cos(a) * 1.7, wy + Math.sin(a) * 1.7, wz - Math.abs(Math.cos(a)) * 0.35));
      }
    }
    polys.push({ pts: win, color: GX.rocketMods.jendela === "hati" ? "#ff8fab" : "#38d6f5", flat: true });
    // Nosel mesin
    cyl(polys, T, bodyBot - 3, bodyBot, r * 0.55, r * 0.36, "#39415e", 10, false);
    /* Pintu kapsul di sisi depan + tangga keluar */
    quad(polys, T(-1.65, -1.6, r + 0.01), T(1.65, -1.6, r + 0.01), T(1.65, 5.2, r + 0.01), T(-1.65, 5.2, r + 0.01), "#141d3d", undefined, true);
    box(polys, T, 0, 5.38, r + 0.02, 3.95, 0.36, 0.24, "#39415e");
    box(polys, T, 0, -1.78, r + 0.02, 3.95, 0.36, 0.24, "#39415e");
    box(polys, T, -1.86, 1.8, r + 0.02, 0.36, 7.1, 0.24, "#39415e");
    box(polys, T, 1.86, 1.8, r + 0.02, 0.36, 7.1, 0.24, "#39415e");
    const dAng = o.doorOpen * 1.85;
    const dCos = Math.cos(dAng), dSin = Math.sin(dAng);
    const dPt = (f: number, y: number, lift = 0): V => T(-1.65 + 3.3 * f * dCos, y, r + 0.1 + lift + 3.3 * f * dSin);
    quad(polys, dPt(0, -1.6), dPt(1, -1.6), dPt(1, 5.2), dPt(0, 5.2), shadeHex(c.color, 0.8));
    quad(polys, dPt(0.32, 3.1, 0.05), dPt(0.68, 3.1, 0.05), dPt(0.68, 4.5, 0.05), dPt(0.32, 4.5, 0.05), "#38d6f5", undefined, true);
    tube(polys, T, [-1.65 + 3.3 * 0.9 * dCos, 1.25, r + 0.3 + 3.3 * 0.9 * dSin], [-1.65 + 3.3 * 0.9 * dCos, 2.35, r + 0.3 + 3.3 * 0.9 * dSin], 0.1, "#39415e");
    if (o.doorOpen > 0.04) {
      const ext = o.doorOpen;
      for (const sx of [-1.05, 1.05]) {
        tube(polys, T, [sx, -1.7, r + 0.55], [sx, -1.7 - 13.8 * ext, r + 0.55 + 1.3 * ext], 0.14, "#c8d2f2");
      }
      const rungs = Math.floor(ext * 7);
      for (let i = 1; i <= rungs; i++) {
        const f = i / 7;
        tube(polys, T, [-1.05, -1.7 - 13.8 * f, r + 0.55 + 1.3 * f], [1.05, -1.7 - 13.8 * f, r + 0.55 + 1.3 * f], 0.11, "#ffb340");
      }
    }
    /* Pintu kargo besar di bagian bawah (tempat mobil luar angkasa) */
    const cw = Math.min(4.1, r * 0.72); // setengah lebar pintu kargo
    const cy0 = -12.6, cy1 = -3.2, cz = r * 0.94;
    quad(polys, T(-cw, cy0, cz), T(cw, cy0, cz), T(cw, cy1, cz), T(-cw, cy1, cz), "#0d1430", undefined, true);
    box(polys, T, 0, cy1 + 0.35, cz + 0.1, cw * 2 + 1.1, 0.7, 0.5, "#ffb340");
    box(polys, T, 0, cy0 - 0.35, cz + 0.1, cw * 2 + 1.1, 0.7, 0.5, "#ffb340");
    box(polys, T, -cw - 0.35, (cy0 + cy1) / 2, cz + 0.1, 0.7, cy1 - cy0 + 0.7, 0.5, "#39415e");
    box(polys, T, cw + 0.35, (cy0 + cy1) / 2, cz + 0.1, 0.7, cy1 - cy0 + 0.7, 0.5, "#39415e");
    // Panel pintu bergeser ke samping saat terbuka
    const slide = o.cargoOpen * (cw * 2 + 0.6);
    quad(polys, T(-cw - slide, cy0, cz + 0.28), T(cw - slide, cy0, cz + 0.28), T(cw - slide, cy1, cz + 0.28), T(-cw - slide, cy1, cz + 0.28), shadeHex(c.color, 0.78));
    for (let i = 0; i < 4; i++) {
      const yy = cy0 + 1.4 + i * 2.1;
      quad(polys, T(-cw - slide + 0.4, yy, cz + 0.34), T(cw - slide - 0.4, yy, cz + 0.34), T(cw - slide - 0.4, yy + 0.85, cz + 0.34), T(-cw - slide + 0.4, yy + 0.85, cz + 0.34), i % 2 ? "#ffb340" : "#39415e", undefined, true);
    }
    labels.push({ p: T(-slide, cy1 - 1.15, cz + 0.6), text: "📦 KARGO MOBIL", color: "#231600", size: 12 });
    /* Landasan / ramp turun dari pintu kargo sampai menyentuh permukaan Bulan */
    if (o.rampOpen > 0.02) {
      const ext = o.rampOpen;
      const rz = cz + (18 - cz) * ext;
      const surfY = -16.22; // ujung ramp menyentuh tanah datar y=0 (pusat roket di y=16,3)
      const ry = cy0 + (surfY - cy0) * ext;
      quad(polys, T(-cw + 0.3, cy0, cz), T(cw - 0.3, cy0, cz), T(cw - 0.3, ry, rz), T(-cw + 0.3, ry, rz), "#59648a");
      for (let i = 1; i <= 4; i++) {
        const f = (i / 5) * ext;
        const fz = cz + (18 - cz) * f;
        const fy = cy0 + (surfY - cy0) * f;
        tube(polys, T, [-cw + 0.3, fy + 0.15, fz], [cw - 0.3, fy + 0.15, fz], 0.14, "#ffb340");
      }
      tube(polys, T, [-cw + 0.2, cy0 + 1.6, cz], [-cw + 0.2, ry + 1.6, rz], 0.16, "#c8d2f2");
      tube(polys, T, [cw - 0.2, cy0 + 1.6, cz], [cw - 0.2, ry + 1.6, rz], 0.16, "#c8d2f2");
    }
  }

  /* ===== SPAREPART ROKET BARU (semua GRATIS) ===== */
  if (o.showExterior) {
    const m = GX.rocketMods;
    if (m.sayap) for (const s of [-1, 1]) {
      quad(polys, T(s * (r - 0.5), -1, 0.8), T(s * (r + 9.5), -3.6, -3.8), T(s * (r + 9.5), -3.6, -6.2), T(s * (r - 0.5), -1, -3.4), "#38d6f5");
      quad(polys, T(s * (r + 9.5), -3.6, -3.8), T(s * (r + 9.5), -0.6, -5.6), T(s * (r + 9.5), -3.6, -6.2), T(s * (r + 9.5), -3.6, -6.2), "#ff5a5a");
      ellipsoid(polys, T, s * (r + 9.5), -3.4, -5, 0.5, 0.5, 0.5, Math.sin(o.time * 5 + s) > 0 ? "#ff5a5a" : "#3fe0a0", undefined, true);
    }
    if (m.panelSurya) {
      const open = 0.55 + 0.45 * Math.sin(o.time * 0.7);
      for (const s of [-1, 1]) {
        tube(polys, T, [s * r, 3.5, -1], [s * (r + 3.2), 3.5, -1], 0.32, "#c8d2f2");
        for (let i = 0; i < 3; i++) {
          const x0 = s * (r + 3.2 + i * 4.4 * open), x1 = s * (r + 3.2 + (i + 1) * 4.4 * open);
          quad(polys, T(x0, 6.6, -1), T(x1, 6.6, -1), T(x1, 0.4, -1), T(x0, 0.4, -1), i % 2 ? "#1c5fc4" : "#2b7fe0", undefined, true);
          quad(polys, T(x0, 6.6, -0.82), T(x1, 6.6, -0.82), T(x1, 6.25, -0.82), T(x0, 6.25, -0.82), "#7df3ff", undefined, true);
        }
      }
    }
    if (m.booster) for (const s of [-1, 1]) {
      const bx = s * (r + 2.6);
      const BT: Xform = (x, y, z) => T(x + bx, y, z - 0.5);
      cyl(polys, BT, -12.5, 1.5, 2.05, 2.05, shadeHex(c.color, 0.85), 9);
      cyl(polys, BT, 1.5, 5.2, 2.05, 0.2, "#ff5a5a", 9, false);
      cyl(polys, BT, -14.2, -12.5, 1.5, 1.0, "#39415e", 9, false);
      tube(polys, T, [s * (r - 0.5), -2, -0.5], [bx, -2, -0.5], 0.45, "#39415e");
      tube(polys, T, [s * (r - 0.5), -9, -0.5], [bx, -9, -0.5], 0.45, "#39415e");
      if (o.flame > 0.02) {
        const [fc1, fc2] = flameColors(o.time);
        const bfl = (6 + o.flame * 13) * (0.9 + 0.16 * Math.sin(o.time * 36 + s));
        cyl(polys, BT, -14.2 - bfl, -14.2, 0.3, 1.05, fc1, 8, false);
        cyl(polys, BT, -14.2 - bfl * 0.6, -14.2, 0.2, 0.65, fc2, 8, false);
      }
    }
    if (m.radar) {
      tube(polys, T, [r * 0.72, bodyTop - 2.5, -r * 0.4], [r * 0.72, bodyTop + 2.2, -r * 0.4], 0.3, "#c8d2f2");
      const ra = o.time * 1.8;
      const dishC: V = [r * 0.72 + Math.cos(ra) * 1.6, bodyTop + 2.9, -r * 0.4 + Math.sin(ra) * 1.6];
      ellipsoid(polys, T, dishC[0], dishC[1], dishC[2], 2.1, 2.1, 0.7, "#e8ecf7");
      ellipsoid(polys, T, dishC[0], dishC[1], dishC[2], 1.5, 1.5, 0.85, "#38d6f5", undefined, true);
      ellipsoid(polys, T, r * 0.72, bodyTop + 2.3, -r * 0.4, 0.45, 0.45, 0.45, Math.sin(o.time * 6) > 0 ? "#ff5a5a" : "#7a2e3f", undefined, true);
    }
    if (m.siripNaga) for (const s of [-1, 1]) {
      const cols = ["#ff5a3c", "#ff8a3c", "#ffd166"];
      for (let i = 0; i < 3; i++) {
        const y0 = -4 - i * 3.4;
        const tip: V = [s * (r + 5.6 - i * 0.7), y0 - 3.8, -2.6];
        polys.push({ pts: [T(s * (r - 0.4), y0, -1.2), T(...tip), T(s * (r - 0.4), y0 - 3.6, -3.4)], color: cols[i], flat: true });
        polys.push({ pts: [T(s * (r - 0.4), y0, -1.0), T(s * (r - 0.4), y0 - 3.6, -3.2), T(tip[0], tip[1], tip[2] + 0.2)], color: cols[(i + 1) % 3], flat: true });
      }
    }
    if (m.stiker) {
      const star: V[] = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rad = i % 2 === 0 ? 1.9 : 0.85;
        star.push(T(-r * 0.62 + Math.cos(a) * rad, 6.4 + Math.sin(a) * rad, r * 0.8));
      }
      polys.push({ pts: star, color: "#ffd166", flat: true });
      // jejak kaki kucing 🐾 di badan kanan
      ellipsoid(polys, T, r * 0.6, 5.2, r * 0.82, 1.15, 0.95, 0.18, "#ff8fab", undefined, true);
      for (const [dx, dy] of [[-1.15, 1.25], [-0.4, 1.65], [0.45, 1.65], [1.2, 1.2]] as [number, number][]) {
        ellipsoid(polys, T, r * 0.6 + dx, 5.2 + dy, r * 0.8, 0.42, 0.52, 0.16, "#ff8fab", undefined, true);
      }
    }
    if (m.neon) {
      const neonCols = ["#38d6f5", "#ff5a8a", "#3fe0a0"];
      [bodyTop - 5.2, -1.2, bodyBot + 8.2].forEach((yy, i) => {
        const col = neonCols[(i + Math.floor(o.time * 2)) % 3];
        cyl(polys, T, yy, yy + 0.55, r + 0.16, r + 0.16, col, 14, false);
        glows.push({ p: T(0, yy, 0), r: 30, color: "rgba(125,243,255,0.16)" });
      });
    }
  }

  /* ===== INTERIOR KOKPIT (menempel mengikuti roket) ===== */
  if (o.showInterior) {
    const eyeY = bodyTop + 2.2;
    // Lantai & dinding dalam kapsul (sumbu lokal: y = ke hidung, z = ke atas)
    box(polys, T, 0, eyeY - 0.5, -5.9, 9.8, 13, 0.8, "#232c4e");
    box(polys, T, -4.9, eyeY - 1, -0.6, 0.8, 10.5, 7.6, "#2c3866");
    box(polys, T, 4.9, eyeY - 1, -0.6, 0.8, 10.5, 7.6, "#2c3866");
    box(polys, T, 0, eyeY - 6.5, -0.6, 10.4, 0.8, 7.6, "#26325c");
    box(polys, T, 0, eyeY - 1.2, 3.9, 10.4, 10.8, 0.8, "#2c3866");
    // Panel kontrol miring di depan
    const py = eyeY + 4.6;
    quad(polys, T(-4.4, py + 1.1, -3.4), T(4.4, py + 1.1, -3.4), T(4.4, py - 1.1, 0.6), T(-4.4, py - 1.1, 0.6), "#39415e");
    box(polys, T, 0, py + 0.6, -4.4, 9.2, 2.6, 2.2, "#2c3350");
    // Layar-layar menyala
    const screen = (x0: number, x1: number, color: string) => {
      quad(polys, T(x0, py + 0.72, -2.62), T(x1, py + 0.72, -2.62), T(x1, py - 0.72, 0.02), T(x0, py - 0.72, 0.02), color, undefined, true);
    };
    screen(-1.75, 1.75, "#0d3a4a");
    screen(-4.05, -2.15, "#123a2a");
    screen(2.15, 4.05, "#3a2a10");
    labels.push({ p: T(0, py, -1.3), text: `${o.speedKms.toFixed(1)} km/dtk`, color: "#7df3ff", size: 15 });
    labels.push({ p: T(0, py - 0.05, -2.05), text: `BBM ${Math.round(o.fuel)}/${o.fuelMax}`, color: "#b8f4ff", size: 11 });
    labels.push({ p: T(-3.1, py, -1.3), text: "NAV", color: "#3fe0a0", size: 11 });
    labels.push({ p: T(3.1, py, -1.3), text: "MESIN", color: "#ffd166", size: 11 });
    // Tombol-tombol panel
    const btnColors = ["#ff5a5a", "#3fe0a0", "#ffd166", "#38d6f5", "#b78bff", "#ff9f43"];
    for (let i = 0; i < 6; i++) {
      const bx = -3.6 + i * 1.45;
      const blink = Math.sin(o.time * 3 + i * 1.7) > -0.2;
      box(polys, T, bx, py + 1.25, -3.15, 0.85, 0.55, 0.5, blink ? btnColors[i] : "#59648a", true);
    }
    for (let i = 0; i < 4; i++) box(polys, T, -2.7 + i * 1.8, py - 1.45, 0.75, 1.1, 0.5, 0.45, btnColors[(i + 2) % 6], true);
    // Tuas throttle (bergerak sesuai throttle)
    box(polys, T, 3.55, eyeY - 4.6, -3.2, 1.5, 3.4, 1.6, "#2c3350");
    const leverBase: V = [3.55, eyeY - 3.6, -2.3];
    const leverTop: V = [3.55, eyeY - 3.6 + (o.throttle - 0.5) * 2.6, -2.3 + 2.5];
    tube(polys, T, leverBase, leverTop, 0.22, "#c8d2f2");
    box(polys, T, leverTop[0], leverTop[1], leverTop[2], 0.95, 0.8, 0.95, "#ff5a5a", true);
    labels.push({ p: T(3.55, eyeY - 5.6, -1.6), text: "THROTTLE", color: "#a5b4e0", size: 10 });
    // Kursi pilot (kanan, kosong = tempatmu) & kursi kopilot + helm
    for (const sx of [-2.35, 2.35]) {
      box(polys, T, sx, eyeY - 5.6, -1.1, 3.1, 0.9, 5.2, "#7a2e3f"); // sandaran
      box(polys, T, sx, eyeY - 3.6, -3.4, 3.3, 3.4, 0.9, "#8c3649"); // dudukan
      box(polys, T, sx, eyeY - 5.7, 1.9, 1.9, 0.8, 1.5, "#5e2231"); // sandaran kepala
      box(polys, T, sx, eyeY - 4.4, -5.2, 2.4, 2.4, 0.7, "#39415e"); // kaki kursi
    }
    sphere(polys, T(-2.35, eyeY - 3.4, -1.7), 1.25, () => "#eef2ff", 6, 9);
    sphere(polys, T(-2.35, eyeY - 2.6, -1.5), 0.85, () => "#1668a8", 5, 8);
    // Rangka kaca kokpit + kaca transparan
    const gy = eyeY + 6.4;
    box(polys, T, -4.55, gy, 0.9, 0.75, 1, 7.6, "#39415e");
    box(polys, T, 4.55, gy, 0.9, 0.75, 1, 7.6, "#39415e");
    box(polys, T, 0, gy, 4.35, 9.8, 1, 0.8, "#39415e");
    box(polys, T, 0, gy + 0.4, -2.9, 9.8, 1.8, 0.8, "#2c3350");
    box(polys, T, 0, gy, 0.9, 0.55, 0.8, 7.2, "#39415e");
    quad(polys, T(-4.3, gy, -2.6), T(4.3, gy, -2.6), T(4.3, gy, 4.1), T(-4.3, gy, 4.1), "#aee6ff", 0.13, true);
    // Kaca samping kokpit
    quad(polys, T(-4.55, eyeY + 4.2, -2.6), T(-4.55, gy, -2.6), T(-4.55, gy, 4.1), T(-4.55, eyeY + 4.2, 4.1), "#aee6ff", 0.1, true);
    quad(polys, T(4.55, gy, -2.6), T(4.55, eyeY + 4.2, -2.6), T(4.55, eyeY + 4.2, 4.1), T(4.55, gy, 4.1), "#aee6ff", 0.1, true);
    // Lampu kabin di langit-langit
    box(polys, T, 0, eyeY - 1, 3.45, 3.4, 1.8, 0.3, "#ffe9b0", true);
  }

  /* Debu Bulan beterbangan di kaki roket saat menyentuh tanah */
  if (o.dust >= 0 && o.dust <= 1) {
    const base: V = o.flatMoon ? [o.rocketPos[0], 0.35, o.rocketPos[2]] : add(o.rocketPos, scl(o.F, -15.3));
    const rnd = (i: number, n: number) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < 34; i++) {
      const ang = rnd(i, 1) * Math.PI * 2;
      const rad = (2.5 + rnd(i, 2) * 11) * (0.25 + 0.75 * o.dust);
      const height = Math.sin(Math.min(1, o.dust * 1.15) * Math.PI) * (0.6 + rnd(i, 3) * 3.2);
      const p = add(base, add(add(scl(o.R, Math.cos(ang) * rad), scl(o.B, Math.sin(ang) * rad)), scl(o.F, height)));
      const size = 0.7 + rnd(i, 4) * 1.5 * (0.5 + o.dust);
      box(polys, ident(), p[0], p[1], p[2], size, size * 0.62, size,
        rnd(i, 5) > 0.5 ? "#c9ccd4" : "#9aa0ab", true, (1 - o.dust) * 0.8);
    }
  }
  if (o.cat) buildCat(polys, o.cat);
  /* ===== TANAH BULAN DATAR open world: satu plane luas berubin prosedural ringan ===== */
  const focus: V = o.roverPose?.pos ?? o.rocketPos;
  if (o.flatMoon) {
    // Lapisan dasar sampai ujung map (horizon datar), lalu ubin abu-abu di sekitar pemain
    quad(polys, [MAP.minX, -0.18, MAP.minZ], [MAP.maxX, -0.18, MAP.minZ],
      [MAP.maxX, -0.18, MAP.maxZ], [MAP.minX, -0.18, MAP.maxZ], GX.planet === "mars" ? "#8a3b26" : "#767c88", undefined, true);
    const tile = 55;
    const grays = GX.planet === "mars"
      ? ["#c1603c", "#b35433", "#cc6b45", "#a64a2e", "#bd5a38"]
      : ["#9aa0ab", "#a8adb6", "#8f95a1", "#b2b6bd", "#969ca7"];
    for (let gx = MAP.minX; gx < MAP.maxX; gx += tile) {
      for (let gz = MAP.minZ; gz < MAP.maxZ; gz += tile) {
        const cx = gx + tile / 2, cz = gz + tile / 2;
        const distF = Math.hypot(cx - focus[0], cz - focus[2]);
        if (distF > 720) continue;
        const hsh = Math.abs(Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453) % 1;
        const checker = (Math.round(gx / tile) + Math.round(gz / tile)) % 2 === 0;
        const col = grays[Math.min(grays.length - 1, Math.floor(hsh * grays.length) + (checker ? 0 : 1)) % grays.length];
        quad(polys, [gx, 0, gz], [gx + tile, 0, gz], [gx + tile, 0, gz + tile], [gx, 0, gz + tile], col, undefined, true);
        if (distF < 300 && hsh > 0.45) {
          const sx = gx + 8 + hsh * 36, sz = gz + 10 + ((hsh * 7) % 1) * 34;
          quad(polys, [sx, 0.05, sz], [sx + 3.2, 0.05, sz], [sx + 3.2, 0.05, sz + 3.2], [sx, 0.05, sz + 3.2],
            hsh > 0.8 ? "#7d838f" : "#c2c6cc", undefined, true);
        }
      }
    }
    /* Penanda batas map: tiang bercahaya di sekeliling ujung tanah datar */
    const edgePts: V[] = [];
    for (let x = MAP.minX; x <= MAP.maxX; x += 110) { edgePts.push([x, 0, MAP.minZ]); edgePts.push([x, 0, MAP.maxZ]); }
    for (let z = MAP.minZ + 110; z < MAP.maxZ; z += 110) { edgePts.push([MAP.minX, 0, z]); edgePts.push([MAP.maxX, 0, z]); }
    for (const bp of edgePts) {
      if (Math.hypot(bp[0] - focus[0], bp[2] - focus[2]) > 680) continue;
      box(polys, ident(), bp[0], 3.4, bp[2], 1.1, 6.8, 1.1, "#39415e");
      ellipsoid(polys, ident(), bp[0], 7.4, bp[2], 1.15, 1.15, 1.15,
        Math.sin(o.time * 3 + bp[0] * 0.05) > 0 ? "#ffd166" : "#8a6a2a", undefined, true);
      glows.push({ p: [bp[0], 7.4, bp[2]], r: 17, color: "rgba(255,209,102,0.30)" });
    }
  }
  /* Kawah datar, batu Bulan, dan Kota Kucing di permukaan datar */
  for (const cr of o.craters ?? []) {
    if (Math.hypot(cr.pos[0] - focus[0], cr.pos[2] - focus[2]) > 580) continue;
    const side: V = [1, 0, 0];
    const fwd2: V = [0, 0, 1];
    const center: V = [cr.pos[0], 0.07, cr.pos[2]];
    const disc: V[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const p = add(center, add(scl(side, Math.cos(a) * cr.size), scl(fwd2, Math.sin(a) * cr.size)));
      disc.push(p);
    }
    polys.push({ pts: disc, color: "#787e89", flat: true });
    const inner: V[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const p = add(center, add(scl(side, Math.cos(a) * cr.size * 0.62), scl(fwd2, Math.sin(a) * cr.size * 0.62)));
      inner.push([p[0], 0.13, p[2]]);
    }
    polys.push({ pts: inner, color: "#5f656f", flat: true });
  }
  for (const rock of o.rocks ?? []) {
    if (!rock.alive) continue;
    if (Math.hypot(rock.pos[0] - focus[0], rock.pos[2] - focus[2]) > 580) continue;
    /* Mesh kubah batu mengikuti profil rockHeightAt persis: tepi menapak y=0,
       permukaan atasnya sama dengan yang dipijak roda/kaki mobil saat memanjat. */
    const segN = rock.big ? 12 : 9;
    const rings = [0, 0.24, 0.46, 0.68, 0.86, 1];
    const ptAt = (rf: number, i: number): V => {
      const a = (i / segN) * Math.PI * 2 + rock.seed * 2.1;
      return [
        rock.pos[0] + Math.cos(a) * rock.size * rf,
        rock.height * Math.pow(Math.max(0, 1 - rf * rf), 0.85),
        rock.pos[2] + Math.sin(a) * rock.size * 0.88 * rf,
      ];
    };
    const grays = GX.planet === "mars"
      ? ["#9c452c", "#b35433", "#8a3b26", "#c1603c"]
      : rock.big ? ["#8b919d", "#9aa0ab", "#7d838f", "#a8adb6"] : ["#9aa0ab", "#848b96", "#b2b6bd", "#8f95a1"];
    for (let ri = 0; ri < rings.length - 1; ri++) {
      for (let i = 0; i < segN; i++) {
        const j = (i + 1) % segN;
        const col = grays[Math.abs(Math.floor(rock.seed * 13) + ri * 2 + i) % grays.length];
        quad(polys, ptAt(rings[ri], i), ptAt(rings[ri], j), ptAt(rings[ri + 1], j), ptAt(rings[ri + 1], i), col);
      }
    }
    if (!rock.big && rock.seed > 0.78) {
      const cx = rock.pos[0] - rock.size * 0.55;
      ellipsoid(polys, ident(), cx, rockHeightAt(rock, cx, rock.pos[2]) + 0.45, rock.pos[2], 0.42, 0.8, 0.42, "#38d6f5", undefined, true);
    }
    if (rock.big) {
      /* Kristal penanda di kaki batu besar: batu ini untuk dipanjat, tidak hancur */
      for (const sgn of [-1, 1]) {
        const cx = rock.pos[0] + sgn * rock.size * 0.92;
        ellipsoid(polys, ident(), cx, 0.85, rock.pos[2] + rock.size * 0.35, 0.4, 0.85, 0.4, "#ffd166", undefined, true);
      }
    }
  }
  /* Bayangan + lingkaran debu di bawah roket yang menapak di tanah datar */
  if (o.landNormal && o.flatMoon) {
    for (const [rad, col, al] of [[19, "#8f95a1", 0.35], [14.5, "#3c414d", 0.5]] as [number, string, number][]) {
      const pts: V[] = [];
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        pts.push([LAND_POS[0] + Math.cos(a) * rad, 0.09, LAND_POS[2] + Math.sin(a) * rad]);
      }
      polys.push({ pts, color: col, alpha: al, flat: true });
    }
  }
  /* Bukit-bukit rendah di kejauhan: menghalangi pandangan ke koloni dari titik pendaratan */
  if (o.flatMoon && o.city) {
    const hills: [number, number, number][] = [
      [-170, -1880, 78], [260, -2020, 92], [-240, -2260, 100], [360, -2380, 84],
      [-470, -2020, 125], [520, -2240, 130], [-120, -2720, 105], [470, -2760, 115],
      [-560, -2520, 120], [90, -2140, 46], [-330, -1660, 66], [390, -1720, 72],
    ];
    for (const [hx, hz, rad] of hills) {
      if (Math.hypot(hx - focus[0], hz - focus[2]) > 900) continue;
      const HT: Xform = (x, y, z) => [hx + x, y, hz + z];
      ellipsoid(polys, HT, 0, -rad * 0.05, 0, rad, rad * 0.2, rad * 0.78, GX.planet === "mars" ? "#b35433" : "#a3a8b2");
      ellipsoid(polys, HT, rad * 0.35, rad * 0.04, rad * 0.18, rad * 0.55, rad * 0.15, rad * 0.45, GX.planet === "mars" ? "#9c452c" : "#969ca7");
    }
  }
  /* Jejak kaki kucing + lampu penanda di sepanjang rute jauh menuju koloni */
  if (o.trail && o.city) {
    const routeRaw = sub(o.trail.to, o.trail.from);
    const fwdT = norm([routeRaw[0], 0, routeRaw[2]]);
    const sideT = norm(cross(fwdT, [0, 1, 0]));
    for (let i = 0; i < 27; i++) {
      const f = 0.035 + (i / 27) * 0.93;
      const curve = Math.sin(f * Math.PI * 2.2) * 26;
      const center = add(lerpV(o.trail.from, o.trail.to, f),
        add(scl(sideT, curve + (i % 2 ? 2.2 : -2.2)), [0, 0.14, 0]));
      if (Math.hypot(center[0] - focus[0], center[2] - focus[2]) > 580) continue;
      const pawDisc = (off: V, rad: number) => {
        const pts: V[] = [];
        for (let j = 0; j < 8; j++) {
          const ang = (j / 8) * Math.PI * 2;
          const p = add(add(center, off), add(scl(sideT, Math.cos(ang) * rad), scl(fwdT, Math.sin(ang) * rad * 1.25)));
          pts.push([p[0], 0.14, p[2]]);
        }
        polys.push({ pts, color: "#5f656f", alpha: 0.9, flat: true });
      };
      pawDisc([0, 0, 0], 1.25);
      for (const tx of [-1.25, 0, 1.25]) pawDisc(add(scl(sideT, tx), scl(fwdT, 2.1)), 0.55);
      if (i % 4 === 2) {
        const lampBase = add(center, scl(sideT, 12));
        const lampTop: V = [lampBase[0], 7.6, lampBase[2]];
        tube(polys, ident(), [lampBase[0], 0, lampBase[2]], lampTop, 0.3, "#39415e");
        ellipsoid(polys, ident(), lampTop[0], lampTop[1], lampTop[2], 1.05, 1.05, 1.05, "#ffe9b0", undefined, true);
        glows.push({ p: lampTop, r: 17, color: "rgba(255,225,160,0.32)" });
      }
    }
  }
  /* Koloni hanya digambar saat sudah dekat: dari titik pendaratan tidak terlihat */
  if (o.city && Math.hypot(o.city.pos[0] - focus[0], o.city.pos[2] - focus[2]) < 580) {
    buildCity(polys, labels, glows, o.city, o.time, o.cityAnim);
  }
  if (o.showHangar) {
    buildHoverLight(polys, glows, o.rocketPos[0], o.rocketPos[2], 15, "#38d6f5", "rgba(56,214,245,0.30)", o.rocketLight, 13, o.time, 0);
    if (o.roverPose) {
      buildHoverLight(polys, glows, o.roverPose.pos[0], o.roverPose.pos[2], 11, "#b78bff", "rgba(183,139,255,0.30)", o.roverLight, 9, o.time, 1.7);
    }
  }
  /* Kristal Bulan bercahaya 💎 */
  if (o.flatMoon) for (const cr of GX.crystals) {
    if (cr.taken) continue;
    if (Math.hypot(cr.pos[0] - focus[0], cr.pos[2] - focus[2]) > 560) continue;
    const bob = Math.sin(o.time * 2.4 + cr.seed * 9) * 0.45;
    const cy = cr.pos[1] + 2.1 + bob;
    const rot = o.time * 1.6 + cr.seed * 6;
    const top: V = [cr.pos[0], cy + 2.3, cr.pos[2]];
    const bot: V = [cr.pos[0], cy - 2.3, cr.pos[2]];
    const ring: V[] = [];
    for (let i = 0; i < 6; i++) {
      const a = rot + (i / 6) * Math.PI * 2;
      ring.push([cr.pos[0] + Math.cos(a) * 1.25, cy, cr.pos[2] + Math.sin(a) * 1.25]);
    }
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      polys.push({ pts: [top, ring[i], ring[j]], color: cr.color, flat: true });
      polys.push({ pts: [bot, ring[j], ring[i]], color: shadeHex(cr.color, 0.65), flat: true });
    }
    ellipsoid(polys, ident(), cr.pos[0], cy, cr.pos[2], 0.55, 1.1, 0.55, "#ffffff", undefined, true);
    glows.push({ p: [cr.pos[0], cy, cr.pos[2]], r: 26, color: "rgba(125,243,255,0.35)" });
  }
  /* Meteor kartun ☄️ */
  for (const mt of GX.meteors) {
    if (!mt.alive) continue;
    ellipsoid(polys, ident(), mt.pos[0], mt.pos[1], mt.pos[2], 1.7, 1.7, 1.7, "#8a5a33");
    ellipsoid(polys, ident(), mt.pos[0], mt.pos[1] + 0.5, mt.pos[2], 1.15, 1.15, 1.15, "#ff8a3c", undefined, true);
    const tail = add(mt.pos, scl(norm(mt.vel), -13));
    tube(polys, ident(), mt.pos, tail, 0.85, "#ff7a3c");
    tube(polys, ident(), mt.pos, add(mt.pos, scl(norm(mt.vel), -8)), 0.45, "#ffd166");
    glows.push({ p: mt.pos, r: 34, color: "rgba(255,140,60,0.4)" });
  }
  /* Interior rumah kubah koloni 🏠 */
  if (GX.interior) {
    const [ix, , iz] = INTERIOR_POS;
    const IT: Xform = (x, y, z) => [ix + x, y, iz + z];
    box(polys, IT, 0, -0.4, 0, 34, 0.8, 30, "#8a5a33");
    box(polys, IT, 0, 0.12, 0, 30, 0.25, 26, "#c98a5a");
    box(polys, IT, 0, 7, -15, 34, 14, 1, "#ffe3c2");
    box(polys, IT, -17, 7, 0, 1, 14, 30, "#ffd9a0");
    box(polys, IT, 17, 7, 0, 1, 14, 30, "#ffd9a0");
    box(polys, IT, 0, 14.4, 0, 34, 1, 30, "#ffb3c2");
    // jendela besar melihat Bumi & bintang
    box(polys, IT, 0, 8.2, -14.4, 15, 8.6, 0.5, "#0a1430", true);
    sphere(polys, [ix - 3.5, 9.4, iz - 15.2], 2.5, (la, lo) => (la === 0 || la === 8 ? "#eaf6ff" : (la + lo) % 3 === 0 ? "#3fbe6e" : "#2b7fe0"), 7, 10, o.time * 0.05);
    for (let i = 0; i < 12; i++) {
      const sx = -6.5 + (i * 37 % 13), sy = 5 + (i * 23 % 7);
      ellipsoid(polys, IT, sx, sy, -14.1, 0.16, 0.16, 0.1, "#ffffff", undefined, true);
    }
    box(polys, IT, 0, 12.7, -14.2, 15.8, 0.7, 0.7, "#8a5a33");
    box(polys, IT, 0, 3.7, -14.2, 15.8, 0.7, 0.7, "#8a5a33");
    // tempat tidur kucing
    box(polys, IT, -10.5, 1.1, -8, 9, 2.2, 7, "#7a2e3f");
    box(polys, IT, -10.5, 2.4, -8, 8.2, 0.9, 6.2, "#ff9fbe");
    box(polys, IT, -13.2, 3.1, -8, 2.6, 1.1, 4.6, "#ffffff");
    ellipsoid(polys, IT, -9.6, 3.4, -8, 1.7, 0.8, 1.2, "#9aa3b5");
    // meja + kursi + mangkuk susu
    box(polys, IT, 3, 3.4, -6, 8, 0.6, 5, "#a06a3a");
    for (const [lx, lz] of [[-0.4, -8], [6.4, -8], [-0.4, -4], [6.4, -4]] as [number, number][]) box(polys, IT, lx, 1.6, lz, 0.7, 3.2, 0.7, "#8a5a33");
    ellipsoid(polys, IT, 3, 3.95, -6, 1.3, 0.45, 1.3, "#38d6f5", undefined, true);
    box(polys, IT, 3, 1.7, -1.6, 3.4, 3.4, 0.7, "#59648a");
    // dapur kecil
    box(polys, IT, 13.4, 2.6, -9, 6.4, 5.2, 9, "#b8f4d8");
    box(polys, IT, 13.4, 5.5, -9, 6.8, 0.6, 9.4, "#59648a");
    cyl(polys, (x, y, z) => IT(x + 13.4, y, z - 11), 5.8, 7.6, 1.25, 1.0, "#ff5a5a", 8);
    box(polys, IT, 13.4, 8.6, -5.5, 5.4, 4.4, 0.6, "#39415e");
    box(polys, IT, 13.4, 8.6, -5.1, 4.4, 3.4, 0.3, "#7df3ff", true);
    // karpet jejak kaki + lampu gantung
    ellipsoid(polys, IT, 0, 0.32, 3, 6.5, 0.22, 4.6, "#b78bff", undefined, true);
    ellipsoid(polys, IT, 0, 0.5, 3, 1.7, 0.2, 1.4, "#ff8fab", undefined, true);
    tube(polys, IT, [0, 14, 0], [0, 11.4, 0], 0.16, "#39415e");
    ellipsoid(polys, IT, 0, 10.8, 0, 1.5, 1.1, 1.5, "#ffe9b0", undefined, true);
    glows.push({ p: [ix, 10.8, iz], r: 40, color: "rgba(255,225,160,0.35)" });
    // kucing koloni di dalam rumah
    buildCat(polys, {
      pos: [ix + 7.5, 0.25, iz + 2], right: [-1, 0, 0], up: [0, 1, 0], fwd: [0, 0, 1],
      wave: 1, walk: 0, headTilt: 0.14, time: o.time, scale: 0.95, fur: "#f2f2f2",
    });
    labels.push({ p: [ix + 7.5, 7.6, iz + 2], text: "🐱 Halo, masuklah!", color: "#39415e", size: 14 });
  }
  if (o.roverPose) {
    buildRover(polys, o.roverCfg, o.roverPose);
    buildRoverMods(polys, glows, o.roverPose);
    /* Cahaya neon di bawah mobil saat menyetir di Bulan/Mars */
    if (o.flatMoon && !GX.interior) {
      buildHoverLight(polys, glows, o.roverPose.pos[0], o.roverPose.pos[2], 10.5,
        GX.planet === "mars" ? "#ff8a5a" : "#b78bff", "rgba(183,139,255,0.28)", 0.85, Math.max(2, o.roverPose.pos[1] + 2.5), o.time, 1.7);
    }
  }
  if (GX.walkCat) buildCat(polys, GX.walkCat);
  for (const sh of o.shots ?? []) {
    ellipsoid(polys, ident(), sh.pos[0], sh.pos[1], sh.pos[2], 0.85, 0.85, 0.85, sh.color, undefined, true);
    glows.push({ p: sh.pos, r: 20, color: "rgba(183,139,255,0.4)" });
  }
  if (o.beam) {
    tube(polys, ident(), o.beam.a, o.beam.b, 0.22, o.beam.color);
    tube(polys, ident(), o.beam.a, o.beam.b, 0.09, "#ffffff");
    glows.push({ p: o.beam.b, r: 26, color: "rgba(125,243,255,0.45)" });
  }
  for (const pt of o.particles ?? []) {
    box(polys, ident(), pt.pos[0], pt.pos[1], pt.pos[2], pt.size, pt.size, pt.size, pt.color, true, clamp(pt.life, 0, 1));
  }
  return { polys, labels, glows };
}
function shadeHex(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const to = (v: number) => clamp(Math.round(v * f), 0, 255).toString(16).padStart(2, "0");
  return `#${to((n >> 16) & 255)}${to((n >> 8) & 255)}${to(n & 255)}`;
}

/* ================= Catatan misi ================= */
interface MissionLog { result: string; rocket: string; fuelLeft: number; seconds: number; rover?: string; }
interface RecordRow { id: string; value: MissionLog; created_at: string; }

interface AudioState {
  ctx: AudioContext; master: GainNode; buffer: AudioBuffer;
  engineGain: GainNode; noiseFilter: BiquadFilterNode; noiseGain: GainNode;
  osc: OscillatorNode; oscGain: GainNode; ion: OscillatorNode; ionGain: GainNode;
  lfo: OscillatorNode; lfoGain: GainNode; engineOn: boolean;
}

function GameApp() {
  const [stage, setStage] = useState<Stage>("bengkel");
  const [config, setConfig] = useState<Config>({ nose: "kerucut", tank: "sedang", engine: "standar", fins: "tiga", color: "#e8ecf7" });
  const [roverCfg, setRoverCfg] = useState<RoverConfig>({ drive: "roda4", arms: 2, weapon: "laser", color: "#ffb340" });
  const rStats = useMemo(() => roverStats(roverCfg), [roverCfg]);
  const stats = useMemo(() => computeStats(config, rStats.weight), [config, rStats.weight]);
  const [tab, setTab] = useState<"roket" | "mobil" | "kucing">("roket");
  const [cam, setCam] = useState<CamMode>("kokpit");
  const [roverCam, setRoverCam] = useState<RoverCam>("belakang");
  const [driveHud, setDriveHud] = useState({ speed: 0, distCity: 0, rocksLeft: 0, msg: "", climbing: false, px: LAND_POS[0], pz: LAND_POS[2] });
  const [sambutMsg, setSambutMsg] = useState("");
  const [sambutDone, setSambutDone] = useState(false);
  const [throttle, setThrottle] = useState(0);
  const [fact, setFact] = useState(FACTS[0]);
  const [factKey, setFactKey] = useState(0);
  const [factOpen, setFactOpen] = useState(false);
  const [prepMsg, setPrepMsg] = useState("");
  const [hud, setHud] = useState({ distKm: DISTANCE_KM, speed: 0, fuel: stats.fuel, progress: 0, guide: "", done: "" as "" | "sukses" | "gagal" | "nabrak" | "bumi", seconds: 0, airborne: false });
  const [logs, setLogs] = useState<RecordRow[]>([]);
  const [logNote, setLogNote] = useState("");
  const [pressed, setPressed] = useState<Set<string>>(new Set());
  const [landMsg, setLandMsg] = useState("");
  const [landPhaseIdx, setLandPhaseIdx] = useState(0);
  const [landDone, setLandDone] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  /* --- Update besar --- */
  const [rocketMods, setRocketMods] = useState<RocketMods>(GX.rocketMods);
  const [roverMods, setRoverMods] = useState<RoverMods>(GX.roverMods);
  const [catCustom, setCatCustom] = useState<CatCustom>(GX.cat);
  const [flameColor, setFlameColor] = useState<FlameColor>("oranye");
  const [crystals, setCrystals] = useState(0);
  const [upgrades, setUpgrades] = useState<Upgrades>({ speed: 0, weapon: 0, jetpack: 0 });
  const [walkMode, setWalkMode] = useState(false);
  const [photoMode, setPhotoMode] = useState(false);
  const [photoZoom, setPhotoZoom] = useState(1);
  const [flash, setFlash] = useState(false);
  const [interior, setInterior] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogText, setDialogText] = useState("");
  const [colonyMode, setColonyMode] = useState(false);
  const [planet, setPlanet] = useState<"bulan" | "mars">("bulan");
  const [sideMission, setSideMission] = useState<"" | "kristal" | "batu" | "paket">("");
  const [missionNote, setMissionNote] = useState("");
  const [saveNote, setSaveNote] = useState("");
  GX.rocketMods = rocketMods; GX.roverMods = roverMods; GX.cat = catCustom;
  GX.flame = flameColor; GX.planet = planet; GX.interior = interior; GX.photoZoom = photoZoom;
  /* PENTING: ref-ref di bawah (crystalsRef, upgradesRef, colonyModeRef,
     photoRef, interiorRef) BARU dideklarasikan setelah blok ini. Mengaksesnya
     di sini membuat render pertama meledak (halaman blank) sebelum bengkel
     sempat tampil. Pengisian ref dilakukan setelah semua ref dibuat. */

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef(stage); stageRef.current = stage;
  const camRef = useRef(cam); camRef.current = cam;
  const configRef = useRef(config); configRef.current = config;
  const roverCfgRef = useRef(roverCfg); roverCfgRef.current = roverCfg;
  const rStatsRef = useRef(rStats); rStatsRef.current = rStats;
  const tabRef = useRef(tab); tabRef.current = tab;
  const roverCamRef = useRef(roverCam); roverCamRef.current = roverCam;
  const statsRef = useRef(stats); statsRef.current = stats;
  const throttleRef = useRef(throttle); throttleRef.current = throttle;

  const sim = useRef({
    pos: [...START_POS] as V, yaw: 0, pitch: 1.52, speed: 0, fuel: 115, seconds: 0,
    done: "" as "" | "sukses" | "gagal" | "nabrak" | "bumi", airborne: false,
    milestones: new Set<number>(), saved: false, roofOpen: 0, prepT: 0, bank: 0, prepPhase: "",
    landT: 0, landFrom: [...START_POS] as V, landTarget: [...START_POS] as V,
    landNormal: [0, 1, 0] as V, landR: [1, 0, 0] as V, landB: [0, 0, 1] as V,
    landFromF: [0, 1, 0] as V, landFromR: [1, 0, 0] as V, landFromB: [0, 0, 1] as V,
    curF: [0, 1, 0] as V, curR: [1, 0, 0] as V, curB: [0, 0, 1] as V,
    doorOpen: 0, dust: -1, flame: 0, landPhase: "", landDoneShown: false,
    muatT: 0, muatPhase: "", cargoOpen: 0, rampOpen: 0, hover: 1,
  });
  const catRef = useRef<CatPose | null>(null);
  const roverPoseRef = useRef<RoverPose | null>(null);
  const craneRef = useRef<CranePose | null>(null);
  const cityRef = useRef<CityData | null>(null);
  const rocksRef = useRef<Rock[]>([]);
  const cratersRef = useRef<{ pos: V; size: number }[]>([]);
  const shotsRef = useRef<Shot[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const beamRef = useRef<{ a: V; b: V; color: string; until: number } | null>(null);
  const actionRef = useRef({ arm: false, fire: false });
  const driveRef = useRef({
    pos: [...LAND_POS] as V, heading: [0, 0, -1] as V, speed: 0,
    wheel: 0, leg: 0, armT: -1, weapT: -1, cooldown: 0, welcomed: false, msg: "", msgUntil: 0, scale: 1,
    groundY: 0, up: [0, 1, 0] as V, slope: 0, climbMsgAt: 0,
  });
  const sambutRef = useRef({ t: 0, saved: false, phase: "" });
  const crystalsRef = useRef(0);
  const upgradesRef = useRef<Upgrades>({ speed: 0, weapon: 0, jetpack: 0 });
  const walkRef = useRef({ on: false, pos: [0, 0, -1570] as V, heading: [0, 0, -1] as V, vy: 0, groundY: 0, walkPhase: 0, jetFuel: 1, moving: false });
  const meteorRef = useRef({ nextAt: 26, warnUntil: 0, activeUntil: 0, spawnAt: 0, shake: 0 });
  const missionRef = useRef({ kind: "" as "" | "kristal" | "batu" | "paket", startCrystals: 0, rocksShot: 0, hasPackage: false });
  const marsRef = useRef({ t: 0 });
  const progressIdRef = useRef<string | null>(null);
  const progressLoadedRef = useRef(false);
  const colonyModeRef = useRef(false);
  const photoRef = useRef(false);
  const interiorRef = useRef(false);
  /* Semua ref sudah dibuat di atas; sekarang aman mengisinya dari state. */
  crystalsRef.current = crystals; upgradesRef.current = upgrades;
  colonyModeRef.current = colonyMode; photoRef.current = photoMode; interiorRef.current = interior;
  const dustAtRef = useRef(0);
  const view = useRef({
    az: 0.55, el: 0.3, lookYaw: 0, lookPitch: 0, extAz: 0, extEl: 0.32, farAz: 0,
    camPos: [40, 38, 52] as V, camTarget: [0, 17, 0] as V, focal: 400, init: false, roverAz: 0,
  });
  const keys = useRef<Set<string>>(new Set());
  const drag = useRef({ down: false, x: 0, y: 0 });
  const audio = useRef<AudioState | null>(null);
  const soundOnRef = useRef(true);
  const lastWarnRef = useRef(0);

  const loadLogs = useCallback(async () => {
    try {
      const res = await fetch("actions", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "records.list", args: { collection: "misi_roket", limit: 8 } }),
      });
      const json = await res.json();
      if (!res.ok || json.error) throw new Error(json.error || "gagal");
      setLogs(((json.data.records ?? []) as RecordRow[])
        .filter((l) => l && l.value && typeof l.value.result === "string" && typeof l.value.rocket === "string")
        .slice().reverse());
    } catch { /* catatan misi tidak tersedia di pratinjau */ }
  }, []);
  useEffect(() => { loadLogs(); }, [loadLogs]);

  /* ===== SIMPAN PROGRES (kristal, upgrade mobil, kustom kucing, modif terakhir) ===== */
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("actions", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "records.list", args: { collection: "progres_game", limit: 1 } }),
        });
        const json = await res.json();
        if (!res.ok || json.error) throw new Error(json.error || "gagal");
        const rec = json.data.records?.[0];
        if (rec) {
          progressIdRef.current = rec.id;
          const v = rec.value ?? {};
          /* Data tersimpan lama/rusak tidak boleh membuat game blank:
             hanya terima nilai yang bentuknya dikenal, sisanya pakai bawaan. */
          if (typeof v.crystals === "number" && Number.isFinite(v.crystals)) setCrystals(Math.max(0, Math.floor(v.crystals)));
          if (v.upgrades && typeof v.upgrades === "object") setUpgrades({
            speed: clamp(Math.floor(v.upgrades.speed) || 0, 0, 3),
            weapon: clamp(Math.floor(v.upgrades.weapon) || 0, 0, 3),
            jetpack: clamp(Math.floor(v.upgrades.jetpack) || 0, 0, 3),
          });
          if (v.catCustom && typeof v.catCustom === "object") setCatCustom({
            name: typeof v.catCustom.name === "string" && v.catCustom.name.trim() ? v.catCustom.name.slice(0, 16) : "Momo",
            fur: FUR_COLORS.some((c) => c.hex === v.catCustom.fur) ? v.catCustom.fur : "#f59a3c",
            suit: SUIT_COLORS.some((c) => c.hex === v.catCustom.suit) ? v.catCustom.suit : "#f4f7ff",
            accessory: ["tanpa", "pita", "topi", "syal"].includes(v.catCustom.accessory) ? v.catCustom.accessory : "pita",
          });
          if (v.rocketMods && typeof v.rocketMods === "object") setRocketMods((prev) => ({
            ...prev, ...v.rocketMods,
            jendela: ["bulat", "bintang", "hati"].includes(v.rocketMods.jendela) ? v.rocketMods.jendela : prev.jendela,
          }));
          if (v.roverMods && typeof v.roverMods === "object") setRoverMods((prev) => ({ ...prev, ...v.roverMods }));
          if (FLAMES.some((f) => f.id === v.flameColor)) setFlameColor(v.flameColor);
          if (v.config && NOSES.some((n) => n.id === v.config.nose) && TANKS.some((t) => t.id === v.config.tank)
            && ENGINES.some((e) => e.id === v.config.engine) && FINS.some((f) => f.id === v.config.fins)) {
            setConfig({ ...v.config, color: COLORS.some((c) => c.hex === v.config.color) ? v.config.color : "#e8ecf7" });
          }
          if (v.roverCfg && DRIVES.some((d) => d.id === v.roverCfg.drive) && WEAPONS.some((w) => w.id === v.roverCfg.weapon)) {
            setRoverCfg({ ...v.roverCfg, arms: [0, 1, 2].includes(v.roverCfg.arms) ? v.roverCfg.arms : 2,
              color: COLORS.some((c) => c.hex === v.roverCfg.color) ? v.roverCfg.color : "#ffb340" });
          }
          setSaveNote("💾 Progres tersimpan dimuat lagi. Selamat datang kembali!");
        }
      } catch { /* pratinjau belum terhubung */ }
      progressLoadedRef.current = true;
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!progressLoadedRef.current) return;
    const timer = window.setTimeout(async () => {
      const value = { crystals, upgrades, catCustom, rocketMods, roverMods, flameColor, config, roverCfg };
      try {
        const res = await fetch("actions", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify(progressIdRef.current
            ? { action: "records.replace", args: { collection: "progres_game", id: progressIdRef.current, value } }
            : { action: "records.create", args: { collection: "progres_game", value } }),
        });
        const json = await res.json();
        if (!res.ok || json.error) throw new Error(json.error || "gagal");
        if (json.data?.id) progressIdRef.current = json.data.id;
        setSaveNote("💾 Progres tersimpan otomatis.");
      } catch { setSaveNote("Progres belum bisa tersimpan saat ini."); }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [crystals, upgrades, catCustom, rocketMods, roverMods, flameColor, config, roverCfg]);

  const saveLog = useCallback(async (result: string, fuelLeft: number, seconds: number) => {
    const c = configRef.current;
    const rocket = `${NOSES.find(n => n.id === c.nose)!.label} · Tangki ${TANKS.find(t => t.id === c.tank)!.label} · Mesin ${ENGINES.find(e => e.id === c.engine)!.label} · ${FINS.find(f => f.id === c.fins)!.label}`;
    const rc = roverCfgRef.current;
    const rover = `${DRIVES.find(d => d.id === rc.drive)!.label} · ${ARM_OPTS.find(a => a.id === rc.arms)!.label} · ${WEAPONS.find(w => w.id === rc.weapon)!.label}`;
    try {
      const res = await fetch("actions", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "records.create", args: { collection: "misi_roket", value: { result, rocket, rover, fuelLeft: Math.round(fuelLeft), seconds: Math.round(seconds) } } }),
      });
      const json = await res.json();
      if (!res.ok || json.error) throw new Error(json.error || "gagal");
      setLogNote("Hasil misi tersimpan di catatan misi.");
      loadLogs();
    } catch { setLogNote("Hasil misi belum bisa tersimpan saat ini."); }
  }, [loadLogs]);

  const showFact = useCallback((f: typeof FACTS[number]) => { setFact(f); setFactKey((k) => k + 1); setFactOpen(true); }, []);
  const randomFact = () => {
    let next = FACTS[Math.floor(Math.random() * FACTS.length)];
    if (next.title === fact.title) next = FACTS[(FACTS.indexOf(next) + 1) % FACTS.length];
    showFact(next);
  };

  /* ===== Efek suara sintetis (Web Audio API, tanpa file eksternal) ===== */
  const ensureAudio = useCallback((): AudioState | null => {
    try {
      if (audio.current) {
        if (audio.current.ctx.state === "suspended") audio.current.ctx.resume().catch(() => {});
        return audio.current;
      }
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.ratio.value = 6;
      comp.connect(ctx.destination);
      const master = ctx.createGain();
      master.gain.value = soundOnRef.current ? 0.8 : 0;
      master.connect(comp);
      // Buffer noise putih untuk deru mesin / hembusan
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      // Rangkaian suara mesin yang bunyi terus (gain-nya diatur throttle)
      const engineGain = ctx.createGain(); engineGain.gain.value = 0; engineGain.connect(master);
      const noise = ctx.createBufferSource(); noise.buffer = buffer; noise.loop = true;
      const noiseFilter = ctx.createBiquadFilter(); noiseFilter.type = "lowpass"; noiseFilter.frequency.value = 400;
      const noiseGain = ctx.createGain(); noiseGain.gain.value = 0.5;
      noise.connect(noiseFilter).connect(noiseGain).connect(engineGain); noise.start();
      const osc = ctx.createOscillator(); osc.type = "sawtooth"; osc.frequency.value = 50;
      const oscGain = ctx.createGain(); oscGain.gain.value = 0;
      osc.connect(oscGain).connect(engineGain); osc.start();
      const ion = ctx.createOscillator(); ion.type = "sine"; ion.frequency.value = 600;
      const ionGain = ctx.createGain(); ionGain.gain.value = 0;
      ion.connect(ionGain).connect(engineGain); ion.start();
      const lfo = ctx.createOscillator(); lfo.frequency.value = 11;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0;
      lfo.connect(lfoGain).connect(noiseGain.gain); lfo.start();
      audio.current = { ctx, master, buffer, engineGain, noiseFilter, noiseGain, osc, oscGain, ion, ionGain, lfo, lfoGain, engineOn: false };
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return audio.current;
    } catch { return null; /* suara tidak diizinkan browser, game tetap jalan */ }
  }, []);

  const tone = useCallback((freq: number, dur: number, vol = 0.1, type: OscillatorType = "sine", delay = 0, slideTo?: number) => {
    const a = audio.current; if (!a) return;
    try {
      const t0 = a.ctx.currentTime + delay;
      const o = a.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      const g = a.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(a.master); o.start(t0); o.stop(t0 + dur + 0.05);
    } catch { /* abaikan */ }
  }, []);
  const beep = useCallback((freq: number) => tone(freq, 0.28, 0.11), [tone]);
  const clickSound = useCallback(() => tone(950, 0.06, 0.055, "triangle", 0, 620), [tone]);
  const warningBeep = useCallback(() => { tone(1180, 0.1, 0.09, "square"); tone(1180, 0.1, 0.09, "square", 0.16); }, [tone]);
  const successSound = useCallback(() => { tone(660, 0.22, 0.11, "triangle"); tone(880, 0.22, 0.11, "triangle", 0.16); tone(1175, 0.4, 0.12, "triangle", 0.32); }, [tone]);

  const noiseBurst = useCallback((dur: number, f0: number, f1: number, vol: number, type: BiquadFilterType = "lowpass") => {
    const a = audio.current; if (!a) return;
    try {
      const t0 = a.ctx.currentTime;
      const src = a.ctx.createBufferSource(); src.buffer = a.buffer; src.loop = true;
      const flt = a.ctx.createBiquadFilter(); flt.type = type; flt.Q.value = 0.8;
      flt.frequency.setValueAtTime(f0, t0);
      flt.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
      const g = a.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt).connect(g).connect(a.master); src.start(t0); src.stop(t0 + dur + 0.05);
    } catch { /* abaikan */ }
  }, []);
  /* Ledakan/hembusan awal saat mesin menyala & lepas landas */
  const blast = useCallback(() => {
    const type = configRef.current.engine;
    noiseBurst(1.3, type === "ion" ? 1400 : 1900, 120, type === "turbo" ? 0.42 : type === "ion" ? 0.2 : 0.34);
    tone(type === "ion" ? 320 : 95, 1.1, type === "ion" ? 0.1 : 0.3, type === "ion" ? "sine" : "triangle", 0, type === "ion" ? 720 : 36);
  }, [noiseBurst, tone]);
  const doorSound = useCallback(() => noiseBurst(0.8, 500, 2400, 0.09, "bandpass"), [noiseBurst]);
  const thudSound = useCallback((big = false) => {
    tone(big ? 110 : 95, big ? 0.6 : 0.45, big ? 0.42 : 0.3, "sine", 0, 36);
    noiseBurst(big ? 0.55 : 0.4, 260, 70, big ? 0.3 : 0.18);
  }, [noiseBurst, tone]);

  const zapSound = useCallback(() => tone(1500, 0.28, 0.1, "sawtooth", 0, 180), [tone]);
  const boomSound = useCallback(() => { tone(120, 0.45, 0.3, "triangle", 0, 40); noiseBurst(0.45, 900, 90, 0.24); }, [noiseBurst, tone]);
  const servoSound = useCallback(() => tone(240, 0.5, 0.05, "square", 0, 420), [tone]);
  const drillSound = useCallback(() => noiseBurst(0.55, 500, 1600, 0.14, "bandpass"), [noiseBurst]);
  const launchBallSound = useCallback(() => { noiseBurst(0.4, 400, 1800, 0.13, "bandpass"); tone(300, 0.35, 0.08, "sine", 0, 760); }, [noiseBurst, tone]);
  const tingSound = useCallback(() => { tone(1560, 0.35, 0.12, "sine"); tone(2340, 0.45, 0.1, "sine", 0.07); }, [tone]);
  const shutterSound = useCallback(() => { noiseBurst(0.09, 3200, 900, 0.16, "highpass"); tone(1200, 0.07, 0.08, "square", 0.09); }, [noiseBurst, tone]);
  const meteorSound = useCallback(() => noiseBurst(1.1, 2400, 180, 0.16, "bandpass"), [noiseBurst]);

  /* Suara "meong" lucu: frekuensi naik lalu turun, ada getaran kecil */
  const meow = useCallback((dur = 0.46, vol = 0.15) => {
    const a = audio.current; if (!a) return;
    try {
      const t0 = a.ctx.currentTime;
      const base = 0.94 + Math.random() * 0.14;
      const flt = a.ctx.createBiquadFilter(); flt.type = "bandpass"; flt.frequency.value = 1050; flt.Q.value = 1.1;
      const g = a.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.05);
      g.gain.setValueAtTime(vol, t0 + dur * 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      flt.connect(g).connect(a.master);
      const mk = (mult: number, amp: number, type: OscillatorType) => {
        const o = a.ctx.createOscillator(); o.type = type;
        o.frequency.setValueAtTime(620 * base * mult, t0);
        o.frequency.exponentialRampToValueAtTime(950 * base * mult, t0 + dur * 0.35);
        o.frequency.exponentialRampToValueAtTime(830 * base * mult, t0 + dur * 0.62);
        o.frequency.exponentialRampToValueAtTime(520 * base * mult, t0 + dur);
        const og = a.ctx.createGain(); og.gain.value = amp;
        o.connect(og).connect(flt); o.start(t0); o.stop(t0 + dur + 0.05);
        return o;
      };
      const main = mk(1, 1, "triangle");
      mk(2, 0.32, "sine");
      const vib = a.ctx.createOscillator(); vib.frequency.value = 23;
      const vibGain = a.ctx.createGain(); vibGain.gain.value = 13;
      vib.connect(vibGain).connect(main.frequency); vib.start(t0); vib.stop(t0 + dur + 0.05);
    } catch { /* abaikan */ }
  }, []);

  /* Deru mesin mengikuti throttle & karakter mesin pilihan */
  const updateEngine = useCallback((level: number, active: boolean) => {
    const a = audio.current; if (!a) return;
    try {
      const t = a.ctx.currentTime;
      const type = configRef.current.engine;
      const lv = clamp(level, 0, 1);
      const target = !active || lv < 0.02 ? 0
        : type === "turbo" ? 0.1 + lv * 0.3
        : type === "ion" ? 0.03 + lv * 0.13
        : 0.06 + lv * 0.24;
      a.engineGain.gain.setTargetAtTime(target, t, target > 0 ? 0.09 : 0.16);
      a.noiseFilter.frequency.setTargetAtTime(type === "turbo" ? 450 + lv * 1300 : type === "ion" ? 700 + lv * 900 : 320 + lv * 750, t, 0.1);
      a.noiseGain.gain.setTargetAtTime(type === "turbo" ? 0.8 : type === "ion" ? 0.1 : 0.55, t, 0.1);
      a.osc.frequency.setTargetAtTime(type === "turbo" ? 40 + lv * 58 : type === "ion" ? 55 : 48 + lv * 36, t, 0.1);
      a.oscGain.gain.setTargetAtTime(type === "turbo" ? 0.3 : type === "ion" ? 0.02 : 0.16, t, 0.1);
      a.ion.frequency.setTargetAtTime(520 + lv * 520, t, 0.08);
      a.ionGain.gain.setTargetAtTime(type === "ion" ? 0.6 : 0, t, 0.1);
      a.lfo.frequency.setTargetAtTime(9 + lv * 8, t, 0.1);
      a.lfoGain.gain.setTargetAtTime(type === "turbo" ? lv * 0.22 : 0, t, 0.1);
      a.engineOn = target > 0;
    } catch { /* abaikan */ }
  }, []);
  const stopEngine = useCallback((whoosh = false) => {
    const a = audio.current; if (!a) return;
    try {
      const wasOn = a.engineOn;
      a.engineGain.gain.setTargetAtTime(0, a.ctx.currentTime, 0.1);
      a.engineOn = false;
      if (whoosh && wasOn) noiseBurst(0.75, 900, 110, 0.15);
    } catch { /* abaikan */ }
  }, [noiseBurst]);

  const toggleSound = () => {
    const next = !soundOnRef.current;
    soundOnRef.current = next;
    setSoundOn(next);
    if (next) {
      const a = ensureAudio();
      if (a) a.master.gain.setTargetAtTime(0.8, a.ctx.currentTime, 0.03);
      clickSound();
    } else {
      stopEngine(false);
      if (audio.current) audio.current.master.gain.setTargetAtTime(0, audio.current.ctx.currentTime, 0.03);
    }
  };

  const resetFlight = useCallback(() => {
    stopEngine(false);
    sim.current = {
      pos: [...START_POS] as V, yaw: 0, pitch: 1.52, speed: 0, fuel: statsRef.current.fuel, seconds: 0,
      done: "", airborne: false, milestones: new Set(), saved: false,
      roofOpen: sim.current.roofOpen, prepT: 0, bank: 0, prepPhase: "",
      landT: 0, landFrom: [...START_POS] as V, landTarget: [...START_POS] as V,
      landNormal: [0, 1, 0] as V, landR: [1, 0, 0] as V, landB: [0, 0, 1] as V,
      landFromF: [0, 1, 0] as V, landFromR: [1, 0, 0] as V, landFromB: [0, 0, 1] as V,
      curF: [0, 1, 0] as V, curR: [1, 0, 0] as V, curB: [0, 0, 1] as V,
      doorOpen: 0, dust: -1, flame: 0, landPhase: "", landDoneShown: false,
      muatT: 0, muatPhase: "", cargoOpen: 0, rampOpen: 0, hover: 1,
    };
    catRef.current = null;
    roverPoseRef.current = null;
    cityRef.current = null;
    rocksRef.current = []; cratersRef.current = [];
    shotsRef.current = []; particlesRef.current = []; beamRef.current = null;
    GX.crystals = []; GX.meteors = []; GX.walkCat = null; GX.jetpackFlame = 0;
    walkRef.current.on = false; setWalkMode(false); setPhotoMode(false); setInterior(false); setDialogOpen(false);
    driveRef.current.speed = 0; driveRef.current.welcomed = false;
    driveRef.current.armT = -1; driveRef.current.weapT = -1; driveRef.current.msg = "";
    setSambutDone(false); setSambutMsg("");
    sambutRef.current = { t: 0, saved: false, phase: "" };
    setLandDone(false); setLandMsg(""); setLandPhaseIdx(0);
    view.current.lookYaw = 0; view.current.lookPitch = 0; view.current.extAz = 0;
    setThrottle(0); throttleRef.current = 0;
    setLogNote("");
    setHud({ distKm: DISTANCE_KM, speed: 0, fuel: statsRef.current.fuel, progress: 0, guide: "", done: "", seconds: 0, airborne: false });
  }, [stopEngine]);

  /* Kristal tersebar: di rute, di atas batu besar, di dalam kawah */
  const spawnCrystals = useCallback(() => {
    const cols = ["#38d6f5", "#ff8fab", "#b78bff", "#3fe0a0", "#ffd166"];
    const list: Crystal[] = [];
    const cityPos = cityRef.current?.pos ?? CITY_POS;
    const routeRaw = sub(cityPos, LAND_POS);
    const rf = norm([routeRaw[0], 0, routeRaw[2]]);
    const rs = norm(cross(rf, [0, 1, 0]));
    for (let i = 0; i < 16; i++) {
      const f = 0.05 + (i / 16) * 0.9;
      const p = add(lerpV(LAND_POS, cityPos, f), scl(rs, Math.sin(f * Math.PI * 2.2) * 26 + (i % 2 ? 9 : -9)));
      list.push({ pos: [p[0], 0, p[2]], taken: false, seed: i * 0.37, color: cols[i % cols.length] });
    }
    rocksRef.current.filter((r) => r.big).slice(0, 6).forEach((r, i) => {
      list.push({ pos: [r.pos[0], r.height, r.pos[2]], taken: false, seed: 0.5 + i * 0.41, color: cols[(i + 2) % cols.length] });
    });
    cratersRef.current.slice(0, 6).forEach((cr, i) => {
      list.push({ pos: [cr.pos[0], 0, cr.pos[2]], taken: false, seed: 0.8 + i * 0.33, color: cols[(i + 1) % cols.length] });
    });
    GX.crystals = list;
  }, []);
  const continueColony = () => {
    ensureAudio();
    setColonyMode(true);
    driveRef.current.welcomed = true;
    driveRef.current.msg = `🐱 ${catCustom.name} sekarang warga koloni! Ngobrol dengan kucing koloni, masuk rumah kubah, atau ambil misi sampingan.`;
    driveRef.current.msgUntil = performance.now() / 1000 + 6;
    setStage(planet === "mars" ? "mars" : "jelajah");
    meow(0.45, 0.14);
    scrollGameTop();
  };
  const startMarsMission = () => {
    ensureAudio();
    setPlanet("mars"); GX.planet = "mars";
    setColonyMode(false); setDialogOpen(false); setInterior(false); setPhotoMode(false);
    walkRef.current.on = false; setWalkMode(false); GX.walkCat = null; GX.jetpackFlame = 0; GX.meteors = [];
    marsRef.current.t = 0;
    sim.current.pos = [LAND_POS[0], 60, LAND_POS[2]];
    sim.current.curF = [0, 1, 0]; sim.current.curR = [-1, 0, 0]; sim.current.curB = [0, 0, -1];
    setStage("marsTerbang");
    blast();
    scrollGameTop();
  };
  const setupMars = useCallback(() => {
    const s = sim.current;
    s.pos = [LAND_POS[0], 16.3, LAND_POS[2]];
    s.landTarget = [LAND_POS[0], 16.3, LAND_POS[2]];
    s.curF = [0, 1, 0]; s.curR = [-1, 0, 0]; s.curB = [0, 0, -1];
    s.cargoOpen = 1; s.rampOpen = 1; s.flame = 0;
    cityRef.current = { pos: [120, 0, -2250] as V };
    const rnd = (i: number, n: number) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
    rocksRef.current = Array.from({ length: 30 }, (_, i) => {
      const big = i % 4 === 1;
      const f = 0.08 + rnd(i, 1) * 0.85;
      const p = lerpV(LAND_POS, cityRef.current!.pos, f);
      const size = big ? 6.5 + rnd(i, 3) * 3 : 1.9 + rnd(i, 3) * 2.2;
      return { pos: [p[0] + (rnd(i, 2) - 0.5) * (big ? 36 : 90), 0, p[2]] as V, size, alive: true, seed: rnd(i, 4), big, height: big ? size * 0.6 : size * 0.8 };
    });
    cratersRef.current = Array.from({ length: 12 }, (_, i) => {
      const p = lerpV(LAND_POS, cityRef.current!.pos, 0.06 + rnd(i + 40, 1) * 0.88);
      return { pos: [p[0] + (rnd(i + 40, 2) - 0.5) * 180, 0, p[2]] as V, size: 6 + rnd(i + 40, 3) * 8 };
    });
    spawnCrystals();
    const d = driveRef.current;
    d.pos = [LAND_POS[0], 0, LAND_POS[2] - 18]; d.heading = [0, 0, -1]; d.speed = 0;
    d.groundY = 0; d.up = [0, 1, 0]; d.welcomed = false;
    d.msg = "🔴 Selamat datang di Mars! Setir mobilmu mencari Koloni Anjing Astronaut 🐶 Ikuti panah kuning!";
    d.msgUntil = performance.now() / 1000 + 6;
    setStage("mars");
  }, [spawnCrystals, blast]);
  const toggleWalk = () => {
    ensureAudio();
    const d = driveRef.current; const wk = walkRef.current;
    if (!wk.on) {
      wk.on = true;
      wk.pos = [d.pos[0] + d.heading[2] * 7, d.groundY, d.pos[2] - d.heading[0] * 7];
      wk.heading = [...d.heading] as V; wk.vy = 0; wk.jetFuel = 1;
      d.speed = 0;
      setWalkMode(true);
      meow(0.4, 0.13);
    } else {
      const dist = Math.hypot(wk.pos[0] - d.pos[0], wk.pos[2] - d.pos[2]);
      if (dist < 14) {
        wk.on = false; GX.walkCat = null; GX.jetpackFlame = 0;
        setWalkMode(false);
        meow(0.35, 0.12);
      } else {
        d.msg = `🚙 Mobilmu masih jauh (${Math.round(dist)} m). Dekati mobil untuk naik lagi!`;
        d.msgUntil = performance.now() / 1000 + 3;
        warningBeep();
      }
    }
  };
  const buyUpgrade = (kind: keyof Upgrades) => {
    const lvl = upgrades[kind];
    const cost = 5 + lvl * 5;
    if (lvl >= 3) return;
    if (crystals < cost) { warningBeep(); setMissionNote(`💎 Kristal kurang! Butuh ${cost}, kamu punya ${crystals}. Kumpulkan kristal di Bulan ya.`); return; }
    setCrystals(crystals - cost);
    setUpgrades({ ...upgrades, [kind]: lvl + 1 });
    tingSound(); successSound();
    setMissionNote("⬆️ Upgrade mobil berhasil! (Modif roket tetap gratis selamanya 🚀)");
  };
  const talkCat = (who: string) => {
    ensureAudio(); meow(0.42, 0.13);
    setDialogOpen(true);
    const name = catCustom.name || "Momo";
    if (who === "kristal") {
      if (sideMission === "kristal") { setDialogText(`🐱 Luna: "Sudah dapat ${Math.min(3, crystals - missionRef.current.startCrystals)} dari 3 kristal, ${name}. Semangat!"`); return; }
      missionRef.current = { kind: "kristal", startCrystals: crystals, rocksShot: 0, hasPackage: false };
      setSideMission("kristal");
      setDialogText(`🐱 Luna: "Halo ${name}! Tolong ambilkan 3 kristal Bulan 💎 untuk lampu rumahku ya. Hadiahnya 6 kristal!"`);
    } else if (who === "batu") {
      if (sideMission === "batu") { setDialogText(`🐱 Bintang: "Baru ${missionRef.current.rocksShot} dari 5 batu hancur. Tembak lagi!"`); return; }
      missionRef.current = { kind: "batu", startCrystals: crystals, rocksShot: 0, hasPackage: false };
      setSideMission("batu");
      setDialogText(`🐱 Bintang: "${name}, jalan ke koloni ketutupan batu! Hancurkan 5 batu kecil pakai senjatamu. Hadiah 6 kristal!"`);
    } else if (who === "paket") {
      if (sideMission === "paket") { setDialogText(`🐱 Susu: "Paketnya antar ke kubah hijau di sebelah ya, ${name}!"`); return; }
      missionRef.current = { kind: "paket", startCrystals: crystals, rocksShot: 0, hasPackage: true };
      setSideMission("paket");
      setDialogText(`🐱 Susu: "Ini paket ikan kaleng 📦, tolong antar ke kubah hijau di sebelah koloni ya ${name}. Hadiah 5 kristal!"`);
    } else {
      setDialogText(`🐱 Kapten Kumis: "Selamat datang di koloni, ${name}! Kamu boleh masuk rumah kubah kami, foto-foto, atau terbang ke Mars 🔴 kalau berani!"`);
    }
  };

  const startPrep = () => {
    ensureAudio();
    resetFlight();
    sim.current.roofOpen = 0;
    sim.current.prepT = 0;
    sim.current.muatT = 0;
    setCam("kokpit");
    setFactOpen(false);
    setPrepMsg("🤖 Tangan robot bengkel bergerak…");
    setStage("muat");
    scrollGameTop();
    servoSound();
  };
  const skipLoading = useCallback(() => {
    sim.current.cargoOpen = 0;
    sim.current.roofOpen = 0;
    sim.current.prepT = 0;
    sim.current.prepPhase = "";
    roverPoseRef.current = null;
    setPrepMsg("⚠️ Peringatan: semua menjauh dari landasan!");
    setStage("persiapan");
    beep(520);
  }, [beep]);
  const finishPrep = useCallback(() => {
    sim.current.roofOpen = 1;
    setCam("kokpit");
    setStage("terbang");
    blast();
    showFact(FACTS[6]);
  }, [showFact, blast]);
  const backToHangar = () => {
    stopEngine(true);
    setPlanet("bulan"); GX.planet = "bulan"; setColonyMode(false);
    resetFlight();
    sim.current.roofOpen = 0;
    setStage("bengkel");
    scrollGameTop();
  };
  const playAgain = () => {
    ensureAudio();
    const roof = 1;
    resetFlight();
    sim.current.roofOpen = roof;
    setCam("kokpit");
    setStage("terbang");
    blast();
    scrollGameTop();
  };
  const replayCat = () => {
    ensureAudio();
    stopEngine(false);
    const s = sim.current;
    s.landT = 4.9; // mulai lagi dari pintu kargo akan terbuka, roket sudah mendarat
    roverPoseRef.current = null; catRef.current = null;
    s.landFrom = [...s.landTarget] as V;
    s.landFromF = s.landNormal; s.landFromR = s.landR; s.landFromB = s.landB;
    s.landPhase = ""; s.landDoneShown = false;
    s.cargoOpen = 0; s.rampOpen = 0;
    setLandDone(false);
    setStage("mendarat");
    scrollGameTop();
  };
  const startExplore = () => {
    ensureAudio();
    const pose = roverPoseRef.current;
    const d = driveRef.current;
    if (pose) {
      d.pos = [pose.pos[0], 0, pose.pos[2]];
      d.heading = norm([pose.fwd[0], 0, pose.fwd[2]]);
      d.scale = pose.scale ?? 1;
    }
    d.groundY = surfaceHeightAt(d.pos[0], d.pos[2], rocksRef.current);
    d.pos[1] = d.groundY;
    d.up = [0, 1, 0]; d.slope = 0;
    d.msg = "Misi: Temukan Koloni Kucing di Bulan 🐱 Koloninya jauh, ikuti jejak kaki & panah kuning!";
    d.msgUntil = performance.now() / 1000 + 5;
    d.speed = 0; d.armT = -1; d.weapT = -1;
    setRoverCam("belakang");
    view.current.roverAz = 0; view.current.lookYaw = 0; view.current.lookPitch = 0;
    keys.current.clear(); setPressed(new Set());
    setFactOpen(false);
    setStage("jelajah");
    meow(0.4, 0.13);
    scrollGameTop();
  };
  const cycleRoverCam = useCallback(() => {
    setRoverCam((c) => (c === "belakang" ? "kubah" : c === "kubah" ? "jauh" : "belakang"));
  }, []);
  const cycleCam = useCallback(() => {
    setCam((c) => (c === "kokpit" ? "luar" : c === "luar" ? "jauh" : "kokpit"));
  }, []);

  /* ---------- Keyboard ---------- */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (k === "c" && !e.repeat && stageRef.current === "terbang") cycleCam();
      if (k === "c" && !e.repeat && (stageRef.current === "jelajah" || stageRef.current === "mars")) cycleRoverCam();
      if (k === "f" && !e.repeat && (stageRef.current === "jelajah" || stageRef.current === "mars")) actionRef.current.arm = true;
      if (k === " " && (stageRef.current === "jelajah" || stageRef.current === "mars")) actionRef.current.fire = true;
      if (!keys.current) keys.current = new Set<string>();
      keys.current.add(k);
      setPressed(new Set(keys.current));
    };
    const up = (e: KeyboardEvent) => { keys.current.delete(e.key.toLowerCase()); setPressed(new Set(keys.current)); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [cycleCam, cycleRoverCam]);

  /* Audio baru boleh mulai setelah interaksi pertama; klik tombol berbunyi klik */
  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      ensureAudio();
      if ((e.target as HTMLElement).closest?.("button")) clickSound();
    };
    const onKey = () => ensureAudio();
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("pointerdown", onPointer); window.removeEventListener("keydown", onKey); };
  }, [ensureAudio, clickSound]);

  /* ---------- Loop utama: fisika + render 3D ---------- */
  useEffect(() => {
    let raf = 0; let last = performance.now(); let hudAt = 0; let frameErrors = 0;
    const frameBody = (tms: number) => {
      const dt = Math.min(0.05, (tms - last) / 1000); last = tms;
      const t = tms / 1000;
      const s = sim.current; const st = statsRef.current; const vw = view.current;
      const stageNow = stageRef.current; const camNow = camRef.current;
      const k = keys.current;
      const held = (...names: string[]) => names.some((n) => k.has(n));
      const hoverTarget = (stageNow === "bengkel" || stageNow === "muat" || stageNow === "persiapan") ? 1 : 0;
      s.hover += (hoverTarget - s.hover) * Math.min(1, dt * 1.6);

      /* --- Posisi mobil & tangan robot di bengkel / animasi memuat --- */
      const seg = (a: number, b: number, x: number) => smooth((x - a) / (b - a));
      const craneFrom = (claw: V, grip: number): CranePose => {
        const shoulder: V = [52, 52, -38];
        const elbow = add(lerpV(shoulder, claw, 0.45), [6, 15, -4]);
        return { shoulder, elbow, claw, grip };
      };
      const roverHome: V = [34, 0, 26];
      const roverHomeFwd = norm([-0.55, 0, 0.835]);
      if (stageNow === "bengkel") {
        const fwd = roverHomeFwd;
        const roverHoverY = s.hover * (2.15 + Math.sin(t * 1.15 + 1.7) * 0.5);
        roverPoseRef.current = {
          pos: [roverHome[0], roverHoverY, roverHome[2]], right: norm(cross([0, 1, 0], fwd)), up: [0, 1, 0], fwd,
          wheel: 0, leg: t * 1.2, arm: 0.25 + Math.sin(t * 1.4) * 0.2, weap: t,
          catWave: tabRef.current !== "roket" ? 1 : 0, showCat: true, time: t,
        };
        craneRef.current = craneFrom([44, 36 + Math.sin(t * 0.8) * 1.5, -30], 0);
        s.cargoOpen = 0; s.rampOpen = 0;
      }
      if (stageNow === "muat") {
        s.muatT += dt;
        const mt = s.muatT;
        const rr = rocketRadius(configRef.current.tank);
        s.cargoOpen = seg(0.2, 1.2, mt) * (1 - seg(8.6, 9.3, mt));
        const liftY = 19;
        const roverHoverY = s.hover * (2.15 + Math.sin(t * 1.15 + 1.7) * 0.5);
        const roverHomeHover: V = [roverHome[0], roverHoverY, roverHome[2]];
        const rocketHoverOff = s.hover * (2.4 + Math.sin(t * 0.9) * 0.55);
        const frontPos: V = [0, 4.6 + rocketHoverOff, rr + 15];
        const insidePos: V = [0, 4.6 + rocketHoverOff, -0.5];
        let pos: V;
        if (mt < 2.4) pos = roverHomeHover;
        else if (mt < 4.2) pos = lerpV(roverHomeHover, [roverHomeHover[0], liftY, roverHomeHover[2]], seg(2.4, 4.2, mt));
        else if (mt < 6.8) pos = lerpV([roverHome[0], liftY, roverHome[2]], [frontPos[0], liftY, frontPos[2]], seg(4.2, 6.8, mt));
        else if (mt < 7.6) pos = lerpV([frontPos[0], liftY, frontPos[2]], frontPos, seg(6.8, 7.6, mt));
        else pos = lerpV(frontPos, insidePos, seg(7.6, 8.6, mt));
        const fwd = norm(lerpV(roverHomeFwd, [0, 0, -1], seg(4.2, 6.8, mt)));
        roverPoseRef.current = mt >= 8.7 ? null : {
          pos, right: norm(cross([0, 1, 0], fwd)), up: [0, 1, 0], fwd,
          wheel: 0, leg: t * 2, arm: 0.3, weap: t,
          catWave: mt > 2.4 && mt < 8.6 ? 1 : 0, showCat: true, time: t,
        };
        const gripTop = add(pos, [0, 8.6, 0]);
        let claw: V;
        if (mt < 1.6) claw = lerpV([44, 36, -30], add(roverHomeHover, [0, 17, 0]), seg(0, 1.6, mt));
        else if (mt < 2.4) claw = lerpV(add(roverHomeHover, [0, 17, 0]), gripTop, seg(1.6, 2.4, mt));
        else if (mt < 8.6) claw = gripTop;
        else claw = lerpV(add(insidePos, [0, 8.6, 0]), [44, 38, -30], seg(8.6, 9.8, mt));
        const grip = seg(2.1, 2.45, mt) * (1 - seg(8.55, 8.85, mt));
        craneRef.current = craneFrom(claw, grip);
        const phases: [number, string][] = [
          [0, "🤖 Tangan robot bengkel bergerak…"],
          [1.6, "🦾 Mencapit mobil luar angkasamu…"],
          [2.4, "⬆️ Mengangkat mobil perlahan…"],
          [4.2, "🚙 Memindahkan mobil ke roket…"],
          [6.8, "📦 Memasukkan mobil ke ruang kargo…"],
          [8.6, "🚪 Pintu kargo menutup…"],
          [9.3, "✅ Mobil aman di dalam roket!"],
        ];
        let idx = 0; phases.forEach((p, i) => { if (mt >= p[0]) idx = i; });
        if (phases[idx][1] !== s.muatPhase) {
          s.muatPhase = phases[idx][1]; setPrepMsg(phases[idx][1]);
          if (idx === 1 || idx === 3) servoSound();
          else if (idx === 2) { meow(0.36, 0.12); servoSound(); }
          else if (idx === 5) doorSound();
          else if (idx === 6) successSound();
        }
        if (mt >= 10.1) skipLoading();
      }
      if (stageNow === "persiapan" || stageNow === "terbang") {
        roverPoseRef.current = null; craneRef.current = null;
        s.cargoOpen = 0; s.rampOpen = 0;
      }

      /* --- Kristal, meteor, misi sampingan (dipakai mobil & kucing jalan kaki) --- */
      const completeMission = (reward: number, text: string) => {
        missionRef.current.kind = ""; missionRef.current.hasPackage = false;
        setSideMission("");
        setCrystals((c) => c + reward);
        setMissionNote(text);
        driveRef.current.msg = text; driveRef.current.msgUntil = t + 5;
        successSound(); tingSound();
      };
      const noteRockShot = () => {
        if (missionRef.current.kind !== "batu") return;
        missionRef.current.rocksShot += 1;
        if (missionRef.current.rocksShot >= 5) {
          completeMission(6, "🎉 Misi Bintang selesai! Jalan koloni bersih! Hadiah +6 kristal 💎");
        }
      };
      const collectCrystals = (px: number, py: number, pz: number, radius: number) => {
        for (const cr of GX.crystals) {
          if (cr.taken) continue;
          if (Math.hypot(cr.pos[0] - px, cr.pos[2] - pz) < radius && Math.abs(cr.pos[1] + 2 - py) < 7) {
            cr.taken = true;
            setCrystals((c) => c + 1);
            tingSound();
            driveRef.current.msg = "💎 Kristal didapat! +1 (untuk upgrade mobil saja, modif roket tetap gratis)";
            driveRef.current.msgUntil = t + 2.6;
            for (let i = 0; i < 14; i++) particlesRef.current.push({ pos: [cr.pos[0], cr.pos[1] + 2.4, cr.pos[2]], vel: add(scl(norm([Math.random() - 0.5, Math.random(), Math.random() - 0.5]), 4 + Math.random() * 5), [0, 3.5, 0]), life: 1, color: i % 2 ? cr.color : "#ffffff", size: 0.5 });
            if (missionRef.current.kind === "kristal" && crystalsRef.current + 1 - missionRef.current.startCrystals >= 3) {
              completeMission(6, "🎉 Misi Luna selesai! Terima kasih! Hadiah +6 kristal 💎");
            }
          }
        }
        if (missionRef.current.kind === "paket" && missionRef.current.hasPackage && cityRef.current) {
          const greenDome: V = [cityRef.current.pos[0] - 3, 0, cityRef.current.pos[2] - 8];
          if (Math.hypot(px - greenDome[0], pz - greenDome[2]) < 13) {
            completeMission(5, "🎉 Paket terkirim ke kubah hijau! Terima kasih! Hadiah +5 kristal 💎");
          }
        }
      };
      const updateMeteors = (px: number, pz: number) => {
        const mr = meteorRef.current;
        if (t > mr.nextAt && t > mr.activeUntil) {
          mr.warnUntil = t + 3; mr.activeUntil = t + 13; mr.spawnAt = t + 3; mr.nextAt = t + 55 + Math.random() * 35;
          driveRef.current.msg = "☄️ Hujan Meteor! Menghindar atau tembak meteornya jadi bintang!";
          driveRef.current.msgUntil = t + 3.4;
          warningBeep(); meteorSound();
        }
        if (t < mr.activeUntil && t > mr.spawnAt) {
          mr.spawnAt = t + 0.85;
          const ang = Math.random() * Math.PI * 2;
          GX.meteors.push({
            pos: [px + Math.cos(ang) * 55, 62 + Math.random() * 18, pz + Math.sin(ang) * 55],
            vel: [(Math.random() - 0.5) * 16, -26 - Math.random() * 8, (Math.random() - 0.5) * 16],
            alive: true, seed: Math.random(),
          });
        }
        for (const mt of GX.meteors) {
          if (!mt.alive) continue;
          mt.pos = add(mt.pos, scl(mt.vel, dt));
          if (mt.pos[1] <= 1) {
            mt.alive = false;
            boomSound();
            const near = Math.hypot(mt.pos[0] - px, mt.pos[2] - pz);
            if (near < 20) { mr.shake = 1; driveRef.current.msg = "💥 Meteor jatuh dekat! Mobilmu terguncang, tapi aman!"; driveRef.current.msgUntil = t + 2.4; }
            for (let i = 0; i < 12; i++) particlesRef.current.push({ pos: [mt.pos[0], 1.5, mt.pos[2]], vel: add(scl(norm([Math.random() - 0.5, Math.random(), Math.random() - 0.5]), 5 + Math.random() * 6), [0, 5, 0]), life: 0.9, color: i % 3 ? "#ff8a3c" : "#ffd166", size: 0.55 });
          }
        }
        GX.meteors = GX.meteors.filter((m) => m.alive);
        mr.shake = Math.max(0, mr.shake - dt * 1.6);
      };

      /* --- Menyetir mobil menjelajahi Bulan / Mars --- */
      if ((stageNow === "jelajah" || stageNow === "mars") && interiorRef.current) {
        /* Di dalam rumah kubah: mobil parkir di luar, kucing pemain di dalam */
        GX.walkCat = {
          pos: [INTERIOR_POS[0] - 3, 0.25, INTERIOR_POS[2] + 4],
          right: [1, 0, 0], up: [0, 1, 0], fwd: [0, 0, -1],
          wave: 1, walk: 0, headTilt: 0.12, time: t, scale: 0.95,
        };
      } else if (stageNow === "jelajah" || stageNow === "mars") {
        if (walkRef.current.on) {
          /* MODE JALAN KAKI + JETPACK: kendali hanya untuk kucing */
          const wk = walkRef.current; const d = driveRef.current;
          const fwdIn = (held("w", "arrowup", "maju") ? 1 : 0) - (held("s", "arrowdown", "mundur") ? 1 : 0);
          const turnIn = (held("a", "arrowleft", "kiri") ? 1 : 0) - (held("d", "arrowright", "kanan") ? 1 : 0);
          const rightOfW = norm(cross(wk.heading, [0, 1, 0]));
          if (turnIn !== 0) {
            const ang = turnIn * 1.7 * dt;
            wk.heading = norm(add(scl(wk.heading, Math.cos(ang)), scl(rightOfW, -Math.sin(ang))));
          }
          wk.moving = fwdIn !== 0;
          if (fwdIn !== 0) {
            wk.pos = add(wk.pos, scl(wk.heading, fwdIn * 7.5 * dt));
            wk.pos[0] = clamp(wk.pos[0], MAP.minX + 16, MAP.maxX - 16);
            wk.pos[2] = clamp(wk.pos[2], MAP.minZ + 16, MAP.maxZ - 16);
            wk.walkPhase += dt * 8;
          }
          wk.groundY = surfaceHeightAt(wk.pos[0], wk.pos[2], rocksRef.current);
          const jetHeld = held("jetpack", " ");
          const jetMax = 2.2 + upgradesRef.current.jetpack * 1.1;
          if (jetHeld && wk.jetFuel > 0) {
            wk.vy = Math.min(wk.vy + dt * 22, 9);
            wk.jetFuel = Math.max(0, wk.jetFuel - dt / jetMax);
            GX.jetpackFlame = 1;
            updateEngine(0.45, true);
            if (Math.random() < 0.5) particlesRef.current.push({ pos: [wk.pos[0], wk.pos[1] + 1.6, wk.pos[2]], vel: [0, -6, 0], life: 0.55, color: "#ffd166", size: 0.42 });
          } else {
            GX.jetpackFlame = 0;
            wk.vy -= dt * 7.5; // gravitasi Bulan: melayang pelan
            if (wk.pos[1] <= wk.groundY + 0.01) wk.jetFuel = Math.min(1, wk.jetFuel + dt * 0.7);
          }
          wk.pos[1] += wk.vy * dt;
          if (wk.pos[1] <= wk.groundY) {
            if (wk.vy < -7) { /* mendarat agak keras, tetap aman */ }
            wk.pos[1] = wk.groundY; wk.vy = 0;
            if (held("lompat") && !jetHeld) wk.vy = 6.5;
          }
          const hop = wk.pos[1] <= wk.groundY + 0.05 && wk.moving ? Math.abs(Math.sin(wk.walkPhase)) * 0.5 : 0;
          GX.walkCat = {
            pos: [wk.pos[0], wk.pos[1] + hop, wk.pos[2]],
            right: norm(cross(wk.heading, [0, 1, 0])), up: [0, 1, 0], fwd: wk.heading,
            wave: 0, walk: wk.moving ? wk.walkPhase : 0, headTilt: 0, time: t, scale: 1,
          };
          roverPoseRef.current = {
            pos: [d.pos[0], d.groundY, d.pos[2]], right: norm(cross(d.heading, [0, 1, 0])), up: d.up, fwd: d.heading,
            wheel: d.wheel, leg: d.leg, arm: 0.12, weap: t, catWave: 0, showCat: false, time: t, scale: d.scale,
          };
          collectCrystals(wk.pos[0], wk.pos[1] + 2.5, wk.pos[2], 4.2);
          updateMeteors(wk.pos[0], wk.pos[2]);
        } else {
        const d = driveRef.current;
        const rc = roverCfgRef.current;
        /* Kecepatan di tanah datar: rute ±1.000 m ditempuh sekitar 1-2 menit */
        const maxWorld = (rStatsRef.current.speed / 2.4) * (1 + upgradesRef.current.speed * 0.18);
        const fwdIn = (held("w", "arrowup", "maju") ? 1 : 0) - (held("s", "arrowdown", "mundur") ? 1 : 0);
        const turnIn = (held("a", "arrowleft", "kiri") ? 1 : 0) - (held("d", "arrowright", "kanan") ? 1 : 0);
        /* Menanjak batu terasa lebih berat, menurun lebih ringan */
        const target = fwdIn * maxWorld * (fwdIn < 0 ? 0.55 : 1) * clamp(1 - Math.max(0, d.slope) * 0.32, 0.58, 1);
        d.speed += clamp(target - d.speed, -dt * 16, dt * 9);
        if (Math.abs(d.speed) < 0.02 && fwdIn === 0) d.speed = 0;
        const rightOf = (hd: V): V => norm(cross(hd, [0, 1, 0]));
        if (turnIn !== 0) {
          const ang = turnIn * 1.05 * dt * (d.speed < -0.2 ? -1 : 1);
          d.heading = norm(add(scl(d.heading, Math.cos(ang)), scl(rightOf(d.heading), -Math.sin(ang))));
        }
        if (d.speed !== 0) {
          const next = add(d.pos, scl(d.heading, d.speed * dt));
          const clampedX = clamp(next[0], MAP.minX + 24, MAP.maxX - 24);
          const clampedZ = clamp(next[2], MAP.minZ + 24, MAP.maxZ - 24);
          if (clampedX !== next[0] || clampedZ !== next[2]) {
            if (t > d.msgUntil) { d.msg = "🛑 Batas area penjelajahan! Lihat tiang bercahaya, putar balik ya."; d.msgUntil = t + 2.5; warningBeep(); }
          }
          d.pos = [clampedX, d.groundY, clampedZ];
        }
        d.wheel += (d.speed * dt) / 1.45;
        if (Math.abs(d.speed) > 0.15) d.leg += dt * (2.5 + Math.abs(d.speed) * 0.9);
        updateEngine(Math.abs(d.speed) / maxWorld * 0.55, Math.abs(d.speed) > 0.15);
        /* === Menapak tepat & memanjat batu ===
           Ketinggian permukaan disampel di 4 titik roda/kaki. Rata-ratanya
           jadi ketinggian titik tumpu mobil (roda/kaki menyentuh permukaan,
           tidak tenggelam, tidak melayang), dan selisih depan-belakang /
           kiri-kanan membuat badan miring mengikuti kemiringan batu saat
           naik, di atas batu, dan turun di sisi lainnya. Di tanah datar
           semua sampel 0 sehingga mobil tepat di permukaan y=0. */
        const right = rightOf(d.heading);
        const fOff = 2.9 * d.scale;
        const rOff = (rc.drive === "kaki6" || rc.drive === "campuran" ? 4.7 : 3.15) * d.scale;
        const hAt = (f: number, r: number) => surfaceHeightAt(
          d.pos[0] + d.heading[0] * f + right[0] * r,
          d.pos[2] + d.heading[2] * f + right[2] * r, rocksRef.current);
        const hFL = hAt(fOff, -rOff), hFR = hAt(fOff, rOff);
        const hBL = hAt(-fOff, -rOff), hBR = hAt(-fOff, rOff);
        const avgH = (hFL + hFR + hBL + hBR) / 4;
        const slopeF = clamp(((hFL + hFR) / 2 - (hBL + hBR) / 2) / (2 * fOff), -1.05, 1.05);
        const slopeR = clamp(((hFR + hBR) / 2 - (hFL + hBL) / 2) / (2 * rOff), -1.05, 1.05);
        d.slope = slopeF;
        const hRate = avgH > d.groundY ? 18 : 11;
        d.groundY += (avgH - d.groundY) * Math.min(1, dt * hRate);
        if (Math.abs(avgH - d.groundY) < 0.01) d.groundY = avgH;
        d.pos[1] = d.groundY;
        const targetUp = norm(sub(sub([0, 1, 0] as V, scl(d.heading, slopeF)), scl(right, slopeR)));
        d.up = norm(lerpV(d.up, targetUp, Math.min(1, dt * 10)));
        const tiltFwd = norm(sub(d.heading, scl(d.up, dot(d.heading, d.up))));
        const tiltRight = norm(cross(tiltFwd, d.up));
        if (d.groundY > 1.1 && t > d.climbMsgAt && t > d.msgUntil) {
          d.msg = "🧗 Memanjat batu besar! Badan mobil miring mengikuti permukaan batu.";
          d.msgUntil = t + 2.4; d.climbMsgAt = t + 14;
        }
        const roverPos: V = [d.pos[0], d.groundY, d.pos[2]];
        // Aksi tangan robot
        if (actionRef.current.arm) {
          actionRef.current.arm = false;
          if (rc.arms === 0) { d.msg = "Mobilmu tidak punya tangan robot. Pasang di bengkel ya!"; d.msgUntil = t + 2.5; warningBeep(); }
          else if (d.armT < 0) { d.armT = 0; servoSound(); }
        }
        if (d.armT >= 0) {
          d.armT += dt / 0.95;
          if (d.armT >= 0.5 && d.armT - dt / 0.95 < 0.5) {
            const clawPos = add(roverPos, add(scl(tiltFwd, 9), scl(d.up, 2)));
            const rock = rocksRef.current.find((r) => r.alive && len(sub([r.pos[0], r.height * 0.55, r.pos[2]], clawPos)) < r.size + 3.4);
            if (rock && rock.big) {
              d.msg = "🪨 Batu besar tidak hancur — panjat saja naik ke atasnya! 🧗"; d.msgUntil = t + 2.5; warningBeep();
            } else if (rock) {
              rock.alive = false; boomSound(); meow(0.3, 0.1); noteRockShot();
              d.msg = "🦾 Capit berhasil menghancurkan batu Bulan!"; d.msgUntil = t + 2.5;
              for (let i = 0; i < 14; i++) particlesRef.current.push({ pos: [rock.pos[0], rock.height * 0.6, rock.pos[2]], vel: add(scl(norm([Math.random() - 0.5, Math.random(), Math.random() - 0.5]), 5 + Math.random() * 6), [0, 4, 0]), life: 0.9, color: i % 3 ? "#9aa0ab" : "#ffd166", size: 0.55 });
            }
          }
          if (d.armT >= 1) d.armT = -1;
        }
        // Aksi senjata
        d.cooldown -= dt * (1 + upgradesRef.current.weapon * 0.35);
        if (d.weapT >= 0) { d.weapT += dt; if (d.weapT > 0.7) d.weapT = -1; }
        if (actionRef.current.fire) {
          actionRef.current.fire = false;
          if (d.cooldown <= 0) {
            d.weapT = 0;
            const muzzle = add(roverPos, add(scl(d.up, 5.5), scl(tiltFwd, 2)));
            const explode = (rock: Rock) => {
              if (rock.big) {
                d.msg = "🪨 Batu besar tidak hancur — panjat saja naik ke atasnya! 🧗"; d.msgUntil = t + 2.5; warningBeep();
                for (let i = 0; i < 8; i++) particlesRef.current.push({ pos: [rock.pos[0], rock.height * 0.7, rock.pos[2]], vel: add(scl(norm([Math.random() - 0.5, Math.random(), Math.random() - 0.5]), 4 + Math.random() * 4), [0, 3, 0]), life: 0.7, color: "#ffd166", size: 0.45 });
                return;
              }
              rock.alive = false; boomSound(); noteRockShot();
              d.msg = "💥 Batu Bulan hancur jadi partikel!"; d.msgUntil = t + 2.2;
              for (let i = 0; i < 16; i++) particlesRef.current.push({ pos: [rock.pos[0], rock.height * 0.6, rock.pos[2]], vel: add(scl(norm([Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5]), 6 + Math.random() * 7), [0, 4.5, 0]), life: 1, color: i % 3 ? "#9aa0ab" : "#7df3ff", size: 0.6 });
            };
            if (rc.weapon === "laser") {
              d.cooldown = 0.38; zapSound();
              let end = add(muzzle, add(scl(d.heading, 46), [0, -2.5, 0]));
              let best: Rock | null = null; let bestDist = 48;
              for (const rock of rocksRef.current) {
                if (!rock.alive) continue;
                const rp: V = [rock.pos[0], rock.height * 0.55, rock.pos[2]];
                const to = sub(rp, muzzle);
                const along = dot(to, d.heading);
                if (along < 2 || along > 48) continue;
                const perp = len(sub(to, scl(d.heading, along)));
                if (perp < rock.size + 1.6 && along < bestDist) { best = rock; bestDist = along; end = rp; }
              }
              beamRef.current = { a: muzzle, b: end, color: "#38d6f5", until: t + 0.22 };
              if (best) explode(best);
            } else if (rc.weapon === "bola") {
              d.cooldown = 0.65; launchBallSound();
              shotsRef.current.push({ pos: muzzle, vel: add(scl(d.heading, 34), [0, 6, 0]), life: 3, color: "#b78bff" });
            } else {
              d.cooldown = 0.3; drillSound();
              const tip = add(roverPos, add(scl(tiltFwd, 8.5), scl(d.up, 3.5)));
              const rock = rocksRef.current.find((r) => r.alive && len(sub([r.pos[0], r.height * 0.55, r.pos[2]], tip)) < r.size + 3.6);
              if (rock) explode(rock);
              else { d.msg = "Bor hanya bisa menghancurkan batu dari dekat!"; d.msgUntil = t + 2; }
            }
          }
        }
        // Bola energi terbang
        for (const sh of shotsRef.current) {
          sh.life -= dt;
          sh.vel = add(sh.vel, [0, -7 * dt, 0]);
          sh.pos = add(sh.pos, scl(sh.vel, dt));
          const rock = rocksRef.current.find((r) => r.alive && len(sub([r.pos[0], r.height * 0.55, r.pos[2]], sh.pos)) < r.size + 1.2);
          if (rock && rock.big) {
            sh.life = 0;
            d.msg = "🪨 Batu besar tidak hancur — panjat saja naik ke atasnya! 🧗"; d.msgUntil = t + 2.5; warningBeep();
            for (let i = 0; i < 10; i++) particlesRef.current.push({ pos: sh.pos, vel: scl(norm([Math.random() - 0.5, Math.random(), Math.random() - 0.5]), 5 + Math.random() * 5), life: 0.8, color: "#ffd166", size: 0.5 });
          } else if (rock) {
            rock.alive = false; sh.life = 0; boomSound(); noteRockShot();
            d.msg = "💥 Bola energi menghancurkan batu Bulan!"; d.msgUntil = t + 2.2;
            for (let i = 0; i < 16; i++) particlesRef.current.push({ pos: sh.pos, vel: scl(norm([Math.random() - 0.5, Math.random(), Math.random() - 0.5]), 6 + Math.random() * 7), life: 1, color: i % 3 ? "#b78bff" : "#ffd166", size: 0.6 });
          } else if (sh.pos[1] < 0.4) {
            sh.life = 0; boomSound();
            for (let i = 0; i < 10; i++) particlesRef.current.push({ pos: sh.pos, vel: add(scl(norm([Math.random() - 0.5, Math.random(), Math.random() - 0.5]), 5), [0, 4, 0]), life: 0.8, color: "#c9ccd4", size: 0.5 });
          }
        }
        shotsRef.current = shotsRef.current.filter((sh) => sh.life > 0);
        if (beamRef.current && t > beamRef.current.until) beamRef.current = null;
        // Tiba di Koloni Kucing -> animasi penyambutan sinematik (kendali disembunyikan)
        if (cityRef.current && !d.welcomed) {
          const distCityNow = Math.hypot(d.pos[0] - cityRef.current.pos[0], d.pos[2] - cityRef.current.pos[2]);
          if (distCityNow < CITY_TRIGGER) {
            d.welcomed = true;
            d.speed = 0;
            keys.current.clear(); setPressed(new Set());
            stopEngine(false);
            sambutRef.current = { t: 0, saved: false, phase: "" };
            setSambutDone(false); setSambutMsg("🐱 Kucing-kucing koloni keluar dari kubah rumah mereka…");
            setFactOpen(false);
            setStage("sambutan");
            [0, 450, 900, 1400].forEach((ms) => window.setTimeout(() => { if (stageRef.current === "sambutan") meow(0.45, 0.14); }, ms));
            successSound();
          }
        }
        roverPoseRef.current = {
          pos: roverPos, right: tiltRight, up: d.up, fwd: tiltFwd,
          wheel: d.wheel, leg: d.leg,
          arm: d.armT >= 0 ? Math.sin(Math.min(1, d.armT) * Math.PI) : 0.12,
          weap: d.weapT >= 0 ? d.weapT : 0,
          catWave: d.welcomed ? 1 : 0, showCat: roverCamRef.current !== "kubah", time: t, scale: d.scale,
        };
        collectCrystals(d.pos[0], d.groundY + 3, d.pos[2], 7.5);
        updateMeteors(d.pos[0], d.pos[2]);
        /* Jejak debu Bulan di belakang roda/kaki */
        if (Math.abs(d.speed) > 2.5 && t - dustAtRef.current > 0.09) {
          dustAtRef.current = t;
          const back = add(roverPos, scl(d.heading, -4.5));
          particlesRef.current.push({ pos: [back[0] + (Math.random() - 0.5) * 3, d.groundY + 0.5, back[2] + (Math.random() - 0.5) * 3], vel: add(scl(d.heading, -d.speed * 0.25), [0, 1.6, 0]), life: 0.85, color: GX.planet === "mars" ? "#d98a63" : "#c9ccd4", size: 0.85 });
        }
        } // akhir mode menyetir (bukan jalan kaki)
      }
      // Partikel selalu diperbarui
      for (const pt of particlesRef.current) {
        pt.life -= dt * 0.9;
        pt.vel = add(pt.vel, [0, -5 * dt, 0]);
        pt.pos = add(pt.pos, scl(pt.vel, dt));
      }
      particlesRef.current = particlesRef.current.filter((pt) => pt.life > 0).slice(-70);

      /* --- Persiapan sinematik --- */
      if (stageNow === "persiapan") {
        s.prepT += dt;
        s.roofOpen = smooth((s.prepT - 1.1) / 3.3);
        const phase = s.prepT < 1.1 ? "⚠️ Peringatan: semua menjauh dari landasan!"
          : s.prepT < 4.4 ? "🏠 Atap bengkel membuka… langit dan bintang terlihat!"
          : s.prepT < 5.4 ? "3" : s.prepT < 6.4 ? "2" : s.prepT < 7.3 ? "1" : "Masuk ke kokpit! 🧑‍🚀";
        if (phase !== s.prepPhase) {
          s.prepPhase = phase; setPrepMsg(phase);
          if (phase === "3" || phase === "2" || phase === "1") beep(phase === "1" ? 880 : 620);
        }
        if (s.prepT >= 7.9) finishPrep();
      }

      /* --- Kendali & fisika terbang --- */
      if (stageNow === "terbang" && !s.done) {
        s.seconds += dt;
        if (held("w")) { const v = clamp(throttleRef.current + dt * 55, 0, 100); throttleRef.current = v; setThrottle(Math.round(v)); }
        if (held("s")) { const v = clamp(throttleRef.current - dt * 55, 0, 100); throttleRef.current = v; setThrottle(Math.round(v)); }
        const turn = (held("d", "arrowright") ? 1 : 0) - (held("a", "arrowleft") ? 1 : 0);
        const pitchIn = (held("arrowup", "naik") ? 1 : 0) - (held("arrowdown", "turun") ? 1 : 0);
        const steerPower = clamp(1.15 - st.stability / 160, 0.55, 1);
        s.yaw += turn * 0.52 * steerPower * dt;
        const minPitch = s.pos[1] < 85 && Math.hypot(s.pos[0], s.pos[2]) < 90 ? 0.75 : -0.55;
        s.pitch = clamp(s.pitch + pitchIn * 0.44 * steerPower * dt, minPitch, 1.54);
        s.bank += ((turn * -0.5) - s.bank) * Math.min(1, dt * 4);

        const th = throttleRef.current / 100;
        if (th > 0.01 && s.fuel > 0) {
          s.fuel = Math.max(0, s.fuel - st.burn * (0.15 + Math.pow(th, 1.3) * 2) * st.waste * dt);
        }
        updateEngine(th, s.fuel > 0);
        if (s.airborne && s.fuel > 0 && s.fuel / st.fuel < 0.2 && t - lastWarnRef.current > 3) {
          lastWarnRef.current = t;
          warningBeep();
        }
        const target = s.fuel > 0 ? Math.max(0.8, st.maxSpeed * th) : 0.8;
        const accel = configRef.current.engine === "ion" ? 0.35 : 0.75;
        s.speed += (target - s.speed) * Math.min(1, dt * accel);
        if (!s.airborne && th >= 0.35 && s.speed > 2.6) s.airborne = true;
        if (s.airborne) {
          const F: V = [Math.sin(s.yaw) * Math.cos(s.pitch), Math.sin(s.pitch), -Math.cos(s.yaw) * Math.cos(s.pitch)];
          const wob = Math.max(0, 62 - st.stability) * 0.0006;
          const dir = norm(add(F, [Math.sin(t * 2.7) * wob, Math.cos(t * 3.1) * wob, 0]));
          s.pos = add(s.pos, scl(dir, s.speed * 2 * dt));
          if (s.pos[1] < 17 && Math.hypot(s.pos[0], s.pos[2]) < 80) s.pos[1] = 17;
        }
        const distMoon = len(sub(MOON, s.pos));
        const progress = clamp(1 - (distMoon - (MOON_R + 8)) / (INIT_DIST - (MOON_R + 8)), 0, 1);
        if (!s.milestones) s.milestones = new Set<number>();
        for (const m of [25, 50, 75]) {
          if (progress * 100 >= m && !s.milestones.has(m)) {
            s.milestones.add(m);
            showFact(m === 25 ? FACTS[1] : m === 50 ? FACTS[2] : FACTS[4]);
          }
        }
        if (distMoon <= MOON_R + 26 && s.speed <= 7.5 && s.airborne) {
          /* Transisi ke MAP DATAR: roket selalu tegak (hidung ke +Y dunia),
             pintu kargo menghadap -Z ke arah koloni yang jauh. Kamera memakai
             up dunia (0,1,0) sehingga tidak pernah terbalik/roll. */
          s.landT = 0;
          s.landFrom = [LAND_POS[0], 54, LAND_POS[2]];
          s.pos = [...s.landFrom] as V;
          /* Nosel (-16) & sirip (-15,5) berhenti tepat di atas tanah datar y=0 */
          s.landTarget = [LAND_POS[0], 16.3, LAND_POS[2]];
          s.landNormal = [0, 1, 0]; s.landR = [-1, 0, 0]; s.landB = [0, 0, -1];
          s.landFromF = [0, 1, 0]; s.landFromR = [-1, 0, 0]; s.landFromB = [0, 0, -1];
          s.curF = [0, 1, 0]; s.curR = [-1, 0, 0]; s.curB = [0, 0, -1];
          s.landPhase = ""; s.landDoneShown = false; s.doorOpen = 0; s.dust = -1;
          s.cargoOpen = 0; s.rampOpen = 0;
          driveRef.current.pos = [LAND_POS[0], 0, LAND_POS[2] - 18];
          driveRef.current.heading = [0, 0, -1];
          driveRef.current.speed = 0;
          driveRef.current.groundY = 0; driveRef.current.up = [0, 1, 0]; driveRef.current.slope = 0;
          /* Koloni jauh di utara (±1.000 m); batu & kawah tersebar di sepanjang rute */
          {
            cityRef.current = { pos: [...CITY_POS] as V };
            const rnd = (i: number, n: number) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
            const routeRaw = sub(CITY_POS, LAND_POS);
            const routeFwd = norm([routeRaw[0], 0, routeRaw[2]]);
            const routeSide = norm(cross(routeFwd, [0, 1, 0]));
            const posAt = (f: number, sideOff: number): V => {
              const p = add(lerpV(LAND_POS, CITY_POS, f), scl(routeSide, sideOff));
              return [clamp(p[0], MAP.minX + 40, MAP.maxX - 40), 0, clamp(p[2], MAP.minZ + 40, MAP.maxZ - 40)];
            };
            rocksRef.current = Array.from({ length: 46 }, (_, i) => {
              /* Setiap batu ke-4 adalah BATU BESAR yang bisa dipanjat (tidak
                 hancur); sisanya batu kecil yang bisa ditembak hancur. */
              const big = i % 4 === 1;
              const f = big ? 0.1 + rnd(i, 1) * 0.78 : 0.06 + rnd(i, 1) * 0.87;
              const near = i < 30;
              const sideOff = big
                ? (rnd(i, 2) - 0.5) * 34
                : near
                  ? (rnd(i, 2) > 0.5 ? 1 : -1) * (7 + rnd(i, 5) * 30)
                  : (rnd(i, 2) - 0.5) * 420;
              const size = big ? 6.5 + rnd(i, 3) * 3 : 1.9 + rnd(i, 3) * 2.2;
              return {
                pos: posAt(f, sideOff),
                size, alive: true, seed: rnd(i, 4), big,
                height: big ? size * 0.6 : size * 0.8,
              };
            });
            cratersRef.current = Array.from({ length: 22 }, (_, i) => ({
              pos: posAt(0.04 + rnd(i + 60, 1) * 0.92, (rnd(i + 60, 2) - 0.5) * (i < 14 ? 150 : 520)),
              size: 6 + rnd(i + 60, 3) * 8,
            }));
            spawnCrystals();
          }
          s.speed = 0;
          throttleRef.current = 0; setThrottle(0);
          keys.current.clear(); setPressed(new Set());
          if (!s.saved) { s.saved = true; saveLog("Berhasil mendarat di Bulan", s.fuel, s.seconds); }
          beep(980);
          setFactOpen(false); setLandDone(false);
          setStage("mendarat");
        }
        else if (distMoon <= MOON_R + 8) s.done = "nabrak";
        else if (len(sub(EARTH, s.pos)) <= EARTH_R + 4 && s.airborne) s.done = "bumi";
        else if (s.fuel <= 0 && s.airborne && s.speed < 2.2) s.done = "gagal";
        if (s.done && !s.saved) {
          s.saved = true;
          const label = s.done === "sukses" ? "Berhasil mendarat di Bulan"
            : s.done === "nabrak" ? "Gagal mendarat: terlalu cepat"
            : s.done === "bumi" ? "Menabrak Bumi" : "Kehabisan bahan bakar";
          saveLog(label, s.fuel, s.seconds);
          stopEngine(s.done === "gagal");
          if (s.done === "nabrak" || s.done === "bumi") thudSound(true);
          else if (s.done === "sukses") successSound();
        }
      }

      /* --- Sinematik pendaratan + kucing astronaut --- */
      if (stageNow === "mendarat") {
        s.landT += dt;
        const lt = s.landT;
        const tankR = rocketRadius(configRef.current.tank);
        const du = smooth(lt / 4.2);
        s.pos = lerpV(s.landFrom, s.landTarget, du);
        if (lt < 4.2) s.pos = add(s.pos, scl(s.landR, Math.sin(lt * 2.2) * 0.35 * (1 - du)));
        const Fi = norm(lerpV(s.landFromF, s.landNormal, du));
        const Ri0 = lerpV(s.landFromR, s.landR, du);
        const Ri = norm(sub(Ri0, scl(Fi, dot(Ri0, Fi))));
        s.curF = Fi; s.curR = Ri; s.curB = cross(Ri, Fi);
        s.flame = lt < 4.2 ? 0.14 + 0.62 * (1 - lt / 4.2) : 0;
        updateEngine(lt < 4.2 ? 0.16 + 0.5 * (1 - lt / 4.2) : 0, lt < 4.2);
        s.dust = lt >= 3.3 && lt <= 6.4 ? (lt - 3.3) / 3.1 : -1;
        s.doorOpen = 0;
        s.cargoOpen = smooth((lt - 5.0) / 1.4);
        s.rampOpen = smooth((lt - 5.8) / 1.4);
        const phases: [number, string][] = [
          [0, "🛬 Mendarat perlahan di permukaan Bulan yang luas…"],
          [4.2, "🎉 Pendaratan Berhasil! Roket menapak di Bulan"],
          [5.0, "📦 Pintu kargo terbuka, ramp turun…"],
          [7.4, "🚙 Mobil turun perlahan — kucing sudah naik di dalamnya! 🐱"],
          [10.6, "🌕 Mobil menyentuh permukaan Bulan!"],
          [11.4, "Misi: Temukan Koloni Kucing 🐱 Koloninya jauh, ±1.000 m!"],
        ];
        let idx = 0;
        phases.forEach((p, i) => { if (lt >= p[0]) idx = i; });
        if (phases[idx][1] !== s.landPhase) {
          s.landPhase = phases[idx][1];
          setLandMsg(phases[idx][1]);
          setLandPhaseIdx(idx);
          if (idx === 1 && lt < 5) { stopEngine(false); thudSound(false); successSound(); }
          else if (idx === 2) doorSound();
          else if (idx === 3) { servoSound(); meow(0.4, 0.14); }
          else if (idx === 4) {
            thudSound(false);
            [0, 680].forEach((ms) => window.setTimeout(() => {
              if (stageRef.current === "mendarat") meow(0.48, 0.15);
            }, ms));
          }
        }
        if (lt >= 10.6) setLandDone(true);
        if (lt >= 13.8 && !s.landDoneShown) { s.landDoneShown = true; startExplore(); }
        /* Mobil turun dari ruang kargo lewat ramp; kucing SUDAH duduk di dalamnya sejak awal.
           Tidak ada kucing berjalan sendiri di permukaan Bulan. */
        catRef.current = null;
        if (lt < 5.0) {
          roverPoseRef.current = null;
        } else {
          const czDoor = tankR * 0.94;
          const u = smooth((lt - 7.4) / 3.2);
          const d = -1.2 + 19.2 * u; // jarak mendatar dari titik pendaratan di tanah datar
          const h = d < czDoor ? 3.9 : 3.9 + (0 - 3.9) * clamp((d - czDoor) / (18 - czDoor), 0, 1);
          const pos = add(LAND_POS, add(scl(s.landB, d), [0, h, 0]));
          const rampAng = Math.atan2(3.85, 18 - czDoor);
          const theta = rampAng * smooth((u - 0.12) / 0.25) * (1 - smooth((u - 0.8) / 0.2));
          const up = norm(add([0, Math.cos(theta), 0], scl(s.landB, Math.sin(theta))));
          const fwd = norm(add(scl(s.landB, Math.cos(theta)), [0, -Math.sin(theta), 0]));
          roverPoseRef.current = {
            pos, right: norm(cross(fwd, up)), up, fwd,
            wheel: u * 14, leg: lt > 7.4 && lt < 10.6 ? t * 3.2 : 0,
            arm: -0.3 + 0.42 * smooth((lt - 10.2) / 0.8), weap: t,
            catWave: 1, showCat: true, time: t,
            scale: clamp(tankR / 6.5, 0.76, 1),
          };
        }
      }

      /* --- Animasi penyambutan koloni kucing --- */
      if (stageNow === "sambutan") {
        const sb = sambutRef.current;
        sb.t += dt;
        const d = driveRef.current;
        const roverPos: V = [d.pos[0], d.groundY, d.pos[2]];
        const tiltFwd = norm(sub(d.heading, scl(d.up, dot(d.heading, d.up))));
        const right = norm(cross(tiltFwd, d.up));
        roverPoseRef.current = {
          pos: roverPos, right, up: d.up, fwd: tiltFwd,
          wheel: d.wheel, leg: d.leg, arm: 0.12, weap: t,
          catWave: 1, showCat: sb.t < 6.2, time: t, scale: d.scale,
        };
        /* Kucing pemain melambai dari mobil, lalu keluar bergabung dengan koloni */
        if (sb.t < 6.0) {
          catRef.current = null;
        } else {
          const u = smooth((sb.t - 6.0) / 2.2);
          const city = cityRef.current;
          const toCityRaw = city ? sub(city.pos, roverPos) : d.heading;
          const toCity = norm([toCityRaw[0], 0, toCityRaw[2]]);
          const side = norm(cross(toCity, [0, 1, 0]));
          const start = add(roverPos, add([0, 4.05 * d.scale, 0], scl(d.heading, 0.25 * d.scale)));
          const end = add(roverPos, add(scl(toCity, 4.6), scl(side, 2.6)));
          const pos = add(lerpV(start, end, u), [0, Math.sin(u * Math.PI) * 1.3, 0]);
          const up: V = [0, 1, 0];
          const fwd = toCity;
          catRef.current = {
            pos, right: norm(cross(fwd, up)), up, fwd,
            wave: 1, walk: u > 0 && u < 1 ? t * 8 : 0,
            headTilt: 0.16 + Math.sin(t * 2.1) * 0.05,
            time: t, scale: 0.5 * d.scale + (0.92 - 0.5 * d.scale) * u,
          };
        }
        /* Taburan bintang/konfeti cahaya */
        if (sb.t > 3.2 && sb.t < 10.6) {
          const cols = ["#ffd166", "#38d6f5", "#ff9fbe", "#3fe0a0", "#b78bff"];
          for (let i = 0; i < 2; i++) {
            particlesRef.current.push({
              pos: add(roverPos, add([0, 8 + Math.random() * 4, 0],
                add(scl(right, (Math.random() - 0.5) * 16), scl(d.heading, (Math.random() - 0.5) * 16)))),
              vel: add(scl(norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]), 2.5), [0, 1.5, 0]),
              life: 1.3, color: cols[Math.floor(Math.random() * cols.length)], size: 0.5,
            });
          }
        }
        const phases: [number, string][] = [
          [0, "🐱 Kucing-kucing koloni keluar dari kubah rumah mereka…"],
          [1.2, "🐾 Mereka melompat-lompat mendekati mobilmu!"],
          [4.6, "👋 Halo! Kucing koloni melambai-lambaikan tangan!"],
          [6.0, "🐱 Kucingmu melambai balik, lalu keluar dari mobil…"],
          [8.4, "🎉 Kucingmu bergabung dengan koloni kucing Bulan!"],
        ];
        let idx = 0;
        phases.forEach((p, i) => { if (sb.t >= p[0]) idx = i; });
        if (phases[idx][1] !== sb.phase) {
          sb.phase = phases[idx][1];
          setSambutMsg(phases[idx][1]);
          if (idx === 2 || idx === 4) {
            [0, 500, 1000].forEach((ms) => window.setTimeout(() => {
              if (stageRef.current === "sambutan") meow(0.45, 0.14);
            }, ms));
            if (idx === 4) successSound();
          } else if (idx === 3) meow(0.48, 0.15);
        }
        if (sb.t >= 11 && !sb.saved) {
          sb.saved = true;
          setSambutDone(true);
          saveLog("Menemukan Koloni Kucing di Bulan 🎉", s.fuel, s.seconds);
        }
      }

      /* --- Misi Mars: roket turun tegak ke permukaan Mars --- */
      if (stageNow === "marsTerbang") {
        marsRef.current.t += dt;
        const mt = marsRef.current.t;
        const u = smooth(mt / 4.2);
        s.pos = [LAND_POS[0], 60 + (16.3 - 60) * u, LAND_POS[2]];
        s.curF = [0, 1, 0]; s.curR = [-1, 0, 0]; s.curB = [0, 0, -1];
        s.flame = mt < 4.2 ? 0.15 + 0.6 * (1 - mt / 4.2) : 0;
        s.dust = mt >= 3.5 && mt <= 5.6 ? (mt - 3.5) / 2.1 : -1;
        updateEngine(mt < 4.2 ? 0.2 + 0.45 * (1 - mt / 4.2) : 0, mt < 4.2);
        if (mt >= 5.2) { s.flame = 0; s.dust = -1; setupMars(); }
      }

      /* --- Basis orientasi roket --- */
      const yawVis = stageNow === "bengkel" || stageNow === "muat" ? s.yaw + Math.sin(t * 0.22) * 0.16 : s.yaw;
      let F: V = [Math.sin(yawVis) * Math.cos(s.pitch), Math.sin(s.pitch), -Math.cos(yawVis) * Math.cos(s.pitch)];
      const R0: V = [Math.cos(yawVis), 0, Math.sin(yawVis)];
      const B0 = norm(cross(R0, F));
      let R = norm(add(scl(R0, Math.cos(s.bank)), scl(B0, Math.sin(s.bank))));
      let B = norm(add(scl(B0, Math.cos(s.bank)), scl(R0, -Math.sin(s.bank))));
      if (stageNow === "mendarat" || stageNow === "jelajah" || stageNow === "sambutan" || stageNow === "mars" || stageNow === "marsTerbang") { F = s.curF; R = s.curR; B = s.curB; }

      /* --- HUD --- */
      if (tms - hudAt > 130) {
        hudAt = tms;
        const toMoon = sub(MOON, s.pos);
        const distMoon = len(toMoon);
        const distKm = Math.round(clamp((distMoon - (MOON_R + 8)) / (INIT_DIST - (MOON_R + 8)), 0, 1.4) * DISTANCE_KM);
        const wantYaw = Math.atan2(toMoon[0], -toMoon[2]);
        const wantPitch = Math.asin(clamp(toMoon[1] / distMoon, -1, 1));
        let dy = wantYaw - s.yaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        const dp = wantPitch - s.pitch;
        const parts: string[] = [];
        if (Math.abs(dy) > 0.14) parts.push(dy > 0 ? "belok kanan ➡️" : "⬅️ belok kiri");
        if (Math.abs(dp) > 0.14) parts.push(dp > 0 ? "naik ⬆️" : "turun ⬇️");
        setHud({
          distKm, speed: s.done ? 0 : s.speed, fuel: s.fuel,
          progress: clamp(1 - (distMoon - (MOON_R + 8)) / (INIT_DIST - (MOON_R + 8)), 0, 1),
          guide: !s.airborne ? "Naikkan throttle di atas 35% untuk lepas landas!"
            : parts.length ? `Arah Bulan: ${parts.join(" + ")}` : "🎯 Arah sudah tepat, lurus ke Bulan!",
          done: s.done, seconds: s.seconds, airborne: s.airborne,
        });
        if (stageNow === "jelajah" || stageNow === "sambutan" || stageNow === "mars") {
          const d = driveRef.current;
          const distCityRaw = cityRef.current
            ? Math.hypot(d.pos[0] - cityRef.current.pos[0], d.pos[2] - cityRef.current.pos[2]) : 0;
          const focusPos = walkRef.current.on ? walkRef.current.pos : d.pos;
          setDriveHud({
            speed: Math.abs(d.speed) * 2.4,
            distCity: Math.max(0, Math.round((distCityRaw - 16) / 10) * 10),
            rocksLeft: rocksRef.current.filter((r) => r.alive && !r.big).length,
            msg: t < d.msgUntil ? d.msg : "",
            climbing: d.groundY > 0.8,
            px: focusPos[0], pz: focusPos[2],
          });
        }
      }

      /* --- Kamera --- */
      const cv = canvasRef.current;
      if (cv) {
        const dpr = Math.min(1.75, window.devicePixelRatio || 1);
        const w = cv.clientWidth, h = cv.clientHeight;
        if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = w * dpr; cv.height = h * dpr; }
        const ctx = cv.getContext("2d")!;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        let wantPos: V, wantTarget: V, wantFocal: number, snap = false;
        const bodyTop = configRef.current.tank === "kecil" ? 6 : configRef.current.tank === "sedang" ? 8.5 : 11;
        if (stageNow === "bengkel") {
          const rad = w < h ? 80 : 64;
          wantTarget = [9, 13, 7];
          wantPos = add(wantTarget, [Math.sin(vw.az) * Math.cos(vw.el) * rad, Math.sin(vw.el) * rad, Math.cos(vw.az) * Math.cos(vw.el) * rad]);
          wantFocal = h * 0.95; snap = true;
        } else if (stageNow === "persiapan") {
          const keysCam: { t: number; p: V; tg: V }[] = [
            { t: 0, p: [56, 28, 80], tg: [0, 18, 0] },
            { t: 2, p: [-46, 20, 50], tg: [0, 20, 0] },
            { t: 4, p: [26, 9, 62], tg: [0, 30, 0] },
            { t: 5.8, p: [54, 56, -30], tg: [0, 24, 0] },
            { t: 7.9, p: [15, 31, 27], tg: [0, 38, -30] },
          ];
          let i = 0;
          while (i < keysCam.length - 2 && s.prepT > keysCam[i + 1].t) i++;
          const a = keysCam[i], b = keysCam[i + 1];
          const f = smooth((s.prepT - a.t) / (b.t - a.t));
          wantPos = lerpV(a.p, b.p, f); wantTarget = lerpV(a.tg, b.tg, f);
          wantFocal = h * 0.95; snap = true;
        } else if (stageNow === "muat") {
          const rad = w < h ? 74 : 56;
          wantTarget = [6, 16, 4];
          wantPos = add(wantTarget, [Math.sin(0.62) * Math.cos(0.32) * rad, Math.sin(0.32) * rad, Math.cos(0.62) * Math.cos(0.32) * rad]);
          wantFocal = h * 0.95; snap = true;
        } else if (stageNow === "mendarat") {
          /* Kamera pendaratan SELALU TEGAK: posisi di samping-depan roket pada
             ketinggian tetap, horizon datar, up dunia (0,1,0) dijaga di basis
             kamera. Tidak mengikuti orientasi roket, tidak roll, tidak terbalik. */
          const lt = s.landT;
          const rocketMid: V = [s.landTarget[0], clamp(s.pos[1] - 8, 14, 36), s.landTarget[2]];
          const roverTg = roverPoseRef.current
            ? add(roverPoseRef.current.pos, [0, 3.5, 0]) : rocketMid;
          wantTarget = lerpV(rocketMid, roverTg, smooth((lt - 6.8) / 3.4));
          const ang = 0.18 + 0.62 * smooth(lt / 13);
          const dist = 80 - 32 * smooth(lt / 13);
          wantPos = [
            wantTarget[0] + Math.cos(ang) * dist,
            wantTarget[1] + 17 - 5 * smooth(lt / 12),
            wantTarget[2] - Math.sin(ang) * dist,
          ];
          wantFocal = h * 1.02;
          snap = lt < 0.12;
        } else if (stageNow === "marsTerbang") {
          wantTarget = [LAND_POS[0], clamp(s.pos[1] - 6, 12, 40), LAND_POS[2]];
          wantPos = [wantTarget[0] + 52, wantTarget[1] + 16, wantTarget[2] - 38];
          wantFocal = h * 1.02;
        } else if (stageNow === "jelajah" || stageNow === "sambutan" || stageNow === "mars") {
          const d = driveRef.current;
          /* Kamera mengikuti ketinggian mobil saat memanjat/di atas batu */
          const roverPos: V = walkRef.current.on
            ? [walkRef.current.pos[0], walkRef.current.pos[1], walkRef.current.pos[2]]
            : [d.pos[0], d.groundY, d.pos[2]];
          const camHeading = walkRef.current.on ? walkRef.current.heading : d.heading;
          const sideOf = norm(cross(camHeading, [0, 1, 0]));
          if (interiorRef.current) {
            /* Di dalam rumah kubah: kamera tetap di dalam ruangan */
            wantPos = [INTERIOR_POS[0] + 6, 6.5, INTERIOR_POS[2] + 13];
            wantTarget = [INTERIOR_POS[0] - 2, 4.2, INTERIOR_POS[2] - 8];
            wantFocal = h * 0.95;
          } else if (stageNow === "sambutan") {
            /* Kamera sinematik tegak berputar perlahan mengelilingi mobil & koloni */
            const cityPos = cityRef.current ? cityRef.current.pos : roverPos;
            const mid = add(lerpV(roverPos, cityPos, 0.32), [0, 3, 0]);
            const ang = 0.7 + sambutRef.current.t * 0.09;
            const dir = norm(add(scl(d.heading, Math.cos(ang)), scl(sideOf, Math.sin(ang))));
            wantTarget = mid;
            wantPos = add(mid, add(scl(dir, 42), [0, 16, 0]));
            wantFocal = h * 1.02;
          } else if (roverCamRef.current === "kubah") {
            const eye = add(roverPos, add([0, 5.7 * d.scale, 0], scl(camHeading, 0.4)));
            const look = norm(add(add(scl(camHeading, Math.cos(vw.lookYaw)), scl(sideOf, Math.sin(vw.lookYaw))),
              [0, Math.sin(vw.lookPitch) * 0.8, 0]));
            wantPos = eye;
            wantTarget = add(eye, scl(look, 12));
            wantFocal = h * 0.95;
          } else {
            /* Third person open world di tanah datar: belakang/atas mobil, tegak */
            const far = roverCamRef.current === "jauh";
            const back = norm(add(scl(camHeading, -Math.cos(vw.roverAz)), scl(sideOf, Math.sin(vw.roverAz))));
            wantTarget = add(roverPos, add([0, 3.5, 0], scl(camHeading, far ? 0 : 6)));
            wantPos = add(roverPos, add(scl(back, far ? 74 : 34),
              [0, Math.max(6, (far ? 54 : 16) + vw.lookPitch * 14), 0]));
            wantFocal = h * 1.02;
          }
        } else if (camNow === "kokpit") {
          const eye = add(s.pos, add(scl(F, bodyTop + 2.2), scl(B, 2.0)));
          const F1 = norm(add(scl(F, Math.cos(vw.lookYaw)), scl(R, Math.sin(vw.lookYaw))));
          const F2 = norm(add(scl(F1, Math.cos(vw.lookPitch)), scl(B, Math.sin(vw.lookPitch))));
          wantPos = eye;
          wantTarget = add(eye, scl(F2, 12));
          wantFocal = h * 0.95;
        } else if (camNow === "luar") {
          const back: V = [-Math.sin(s.yaw), 0, Math.cos(s.yaw)];
          const right: V = [Math.cos(s.yaw), 0, Math.sin(s.yaw)];
          let off = add(add(scl(back, 44), scl(right, 26)), [0, 15 + vw.extEl * 30, 0]);
          const ca = Math.cos(vw.extAz), sa = Math.sin(vw.extAz);
          off = [off[0] * ca + off[2] * sa, off[1], -off[0] * sa + off[2] * ca];
          wantPos = add(s.pos, off);
          wantTarget = add(s.pos, scl(F, 8));
          wantFocal = h * 1.02;
        } else {
          const center = add(add(scl(MOON, 0.42), scl(EARTH, 0.26)), scl(s.pos, 0.32));
          const distMoon = len(sub(MOON, s.pos));
          const scaleF = clamp(distMoon / INIT_DIST, 0.45, 1);
          let off: V = [780 * scaleF, 370 * scaleF, 640 * scaleF];
          const ca = Math.cos(vw.farAz), sa = Math.sin(vw.farAz);
          off = [off[0] * ca + off[2] * sa, off[1], -off[0] * sa + off[2] * ca];
          wantPos = add(center, off);
          wantTarget = center;
          wantFocal = Math.min(w, h) * 0.74;
        }
        if (photoRef.current) wantFocal *= GX.photoZoom;
        if (!vw.init || snap) { vw.camPos = wantPos; vw.camTarget = wantTarget; vw.focal = wantFocal; vw.init = true; }
        else {
          const rate = stageNow === "mendarat" || stageNow === "sambutan" ? 2.4
            : stageNow === "jelajah" ? (roverCamRef.current === "kubah" ? 11 : 5)
            : camNow === "kokpit" ? 11 : 3.2;
          const f = 1 - Math.exp(-dt * rate);
          vw.camPos = lerpV(vw.camPos, wantPos, f);
          vw.camTarget = lerpV(vw.camTarget, wantTarget, f);
          vw.focal += (wantFocal - vw.focal) * f;
        }
        const camPos = vw.camPos;
        const fwd = norm(sub(vw.camTarget, camPos));
        /* Up vector dunia (0,1,0) selalu dijaga: horizon datar, kamera tidak
           pernah roll/terbalik. Cadangan hanya bila melihat nyaris vertikal. */
        const worldUp: V = Math.abs(fwd[1]) > 0.94 ? [0, 0, -1] : [0, 1, 0];
        const right = norm(cross(fwd, worldUp));
        const up = cross(right, fwd);
        const project = (p: V) => {
          const d = sub(p, camPos);
          const z = dot(d, fwd);
          return { x: w / 2 + (dot(d, right) / Math.max(z, 0.001)) * vw.focal, y: h / 2 - (dot(d, up) / Math.max(z, 0.001)) * vw.focal, z };
        };

        /* Langit: di dalam bengkel tertutup tampil interior bengkel, bukan luar angkasa */
        const inHangarView = (stageNow === "bengkel" || stageNow === "muat" || stageNow === "persiapan") && s.roofOpen < 0.85;
        const sky = ctx.createRadialGradient(w / 2, h * 0.4, 40, w / 2, h / 2, Math.max(w, h) * 0.85);
        if (inHangarView) { sky.addColorStop(0, "#27336b"); sky.addColorStop(1, "#131c42"); }
        else { sky.addColorStop(0, "#101d45"); sky.addColorStop(1, "#03060f"); }
        ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
        if (!inHangarView) for (const star of STARS) {
          const p = project(add(camPos, scl(star.dir, 1400)));
          if (p.z <= 0 || p.x < -4 || p.x > w + 4 || p.y < -4 || p.y > h + 4) continue;
          const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + star.tw));
          ctx.fillStyle = `rgba(220,232,255,${(a * 0.9).toFixed(2)})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, star.r, 0, Math.PI * 2); ctx.fill();
        }

        /* Adegan 3D */
        const inCockpit = stageNow === "terbang" && camNow === "kokpit";
        const rocketHoverY = s.hover * (2.4 + Math.sin(t * 0.9) * 0.55);
        const scene = buildScene({
          config: configRef.current, rocketPos: add(s.pos, [0, rocketHoverY, 0]), F, R, B,
          roofOpen: s.roofOpen,
          flame: stageNow === "mendarat" || stageNow === "marsTerbang" ? s.flame : stageNow === "terbang" && !s.done ? (throttleRef.current / 100) * (s.fuel > 0 ? 1 : 0) : stageNow === "bengkel" ? 0.07 : 0,
          time: t, throttle: throttleRef.current / 100,
          showExterior: !inCockpit, showInterior: inCockpit,
          speedKms: s.speed, fuel: s.fuel, fuelMax: st.fuel,
          doorOpen: stageNow === "mendarat" ? s.doorOpen : 0,
          dust: stageNow === "mendarat" || stageNow === "marsTerbang" ? s.dust : -1,
          cat: stageNow === "sambutan" ? catRef.current : null,
          roverCfg: roverCfgRef.current, roverPose: roverPoseRef.current, crane: craneRef.current,
          cargoOpen: s.cargoOpen, rampOpen: s.rampOpen, city: cityRef.current,
          rocks: rocksRef.current, craters: cratersRef.current,
          shots: shotsRef.current, particles: particlesRef.current,
          beam: beamRef.current,
          flatMoon: stageNow === "mendarat" || stageNow === "jelajah" || stageNow === "sambutan" || stageNow === "mars" || stageNow === "marsTerbang",
          earthOverride: [430, 360, -2950],
          cityAnim: stageNow === "sambutan"
            ? { t: sambutRef.current.t, roverPos: [driveRef.current.pos[0], driveRef.current.groundY, driveRef.current.pos[2]] as V }
            : null,
          landNormal: cityRef.current ? [0, 1, 0] : null,
          trail: cityRef.current ? { from: LAND_POS, to: cityRef.current.pos } : null,
          showHangar: stageNow === "bengkel" || stageNow === "muat" || stageNow === "persiapan",
          rocketLight: s.hover,
          roverLight: stageNow === "bengkel" ? s.hover : stageNow === "muat" ? clamp(1 - smooth((s.muatT - 2.4) / 1.8), 0, 1) : 0,
        });
        const lightDir = norm([-0.45, 0.8, 0.55]);
        const drawn: { pts: { x: number; y: number }[]; depth: number; fill: string; alpha: number }[] = [];
        for (const poly of scene.polys) {
          // ke ruang kamera + potong bidang dekat
          let camPts = poly.pts.map((p) => {
            const d = sub(p, camPos);
            return { x: dot(d, right), y: dot(d, up), z: dot(d, fwd) };
          });
          const clipped: typeof camPts = [];
          for (let i = 0; i < camPts.length; i++) {
            const a = camPts[i], b = camPts[(i + 1) % camPts.length];
            if (a.z >= 0.7) clipped.push(a);
            if ((a.z >= 0.7) !== (b.z >= 0.7)) {
              const f = (0.7 - a.z) / (b.z - a.z);
              clipped.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: 0.7 });
            }
          }
          camPts = clipped;
          if (camPts.length < 3) continue;
          let depth = camPts.reduce((acc, p) => acc + p.z, 0) / camPts.length;
          /* Bidang tanah datar (ubin Bulan, pad kota, kawah, jejak kaki, lantai
             bengkel) selalu digambar PALING AWAL. Tanpa ini, ubin tanah besar
             yang titik tengahnya dekat kamera menimpa roda/kaki mobil dan kaki
             kucing sehingga terlihat tenggelam ke dalam tanah. Bidang yang
             sedikit lebih tinggi (kawah/pad) digambar setelah ubin dasar. */
          {
            let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
            for (const p of poly.pts) {
              if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
              if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
              if (p[2] < minZ) minZ = p[2]; if (p[2] > maxZ) maxZ = p[2];
            }
            if (maxY <= 0.36 && maxY - minY < 0.06 && (maxX - minX) + (maxZ - minZ) > 3) {
              depth += 520 - ((minY + maxY) / 2) * 700;
            }
          }
          let fill = poly.color;
          if (!poly.flat && poly.color.startsWith("#")) {
            const n = norm(cross(sub(poly.pts[1], poly.pts[0]), sub(poly.pts[2], poly.pts[0])));
            const f = inHangarView ? 0.82 + 0.42 * Math.abs(dot(n, lightDir)) : 0.52 + 0.55 * Math.abs(dot(n, lightDir));
            fill = shade(poly.color, f);
          }
          drawn.push({
            pts: camPts.map((p) => ({ x: w / 2 + (p.x / p.z) * vw.focal, y: h / 2 - (p.y / p.z) * vw.focal })),
            depth, fill, alpha: poly.alpha ?? 1,
          });
        }
        drawn.sort((a, b) => b.depth - a.depth);
        for (const d of drawn) {
          ctx.globalAlpha = d.alpha;
          ctx.fillStyle = d.fill;
          ctx.beginPath();
          d.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          ctx.closePath(); ctx.fill();
          if (d.alpha >= 1) { ctx.strokeStyle = "rgba(4,8,24,0.16)"; ctx.lineWidth = 1; ctx.stroke(); }
        }
        ctx.globalAlpha = 1;
        // Cahaya lampu/api
        for (const g of scene.glows) {
          const p = project(g.p);
          if (p.z <= 1) continue;
          const rad = clamp((g.r / p.z) * vw.focal * 0.14, 4, 130);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
          grad.addColorStop(0, g.color); grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
        }
        // Label layar kokpit & papan nama koloni
        if (inCockpit || stageNow === "jelajah" || stageNow === "sambutan" || stageNow === "mendarat" || stageNow === "mars") {
          ctx.textAlign = "center";
          for (const l of scene.labels) {
            const p = project(l.p);
            if (p.z <= 0.5 || p.z > 620 || p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue;
            ctx.font = `700 ${l.size}px 'Space Grotesk', sans-serif`;
            ctx.fillStyle = l.color;
            ctx.fillText(l.text, p.x, p.y);
          }
        }
        // Label planet di kamera jauh/luar
        if (stageNow === "terbang" && camNow !== "kokpit") {
          ctx.textAlign = "center";
          ctx.font = "700 13px 'Space Grotesk', sans-serif";
          const mp = project(add(MOON, [0, MOON_R + 16, 0]));
          if (mp.z > 0 && mp.x > 0 && mp.x < w && mp.y > 0 && mp.y < h) { ctx.fillStyle = "rgba(230,238,255,0.92)"; ctx.fillText("🌕 BULAN", mp.x, mp.y); }
          if (camNow === "jauh") {
            const ep = project(add(EARTH, [0, EARTH_R + 24, 0]));
            if (ep.z > 0 && ep.x > 0 && ep.x < w && ep.y > 0 && ep.y < h) { ctx.fillStyle = "rgba(160,215,255,0.92)"; ctx.fillText("🌍 BUMI", ep.x, ep.y); }
          }
        }
        /* Penanda arah + jarak Koloni Kucing (koloni sendiri belum terlihat dari jauh) */
        if ((stageNow === "jelajah" || stageNow === "mars") && cityRef.current && !interiorRef.current) {
          const cityPos: V = [cityRef.current.pos[0], 10, cityRef.current.pos[2]];
          const cp = project(cityPos);
          const distRaw = Math.hypot(driveRef.current.pos[0] - cityPos[0], driveRef.current.pos[2] - cityPos[2]);
          const distM = Math.max(0, Math.round((distRaw - 16) / 10) * 10);
          const onScreen = distRaw < 580 && cp.z > 0 && cp.x > 56 && cp.x < w - 56 && cp.y > 56 && cp.y < h - 56;
          ctx.textAlign = "center";
          if (onScreen) {
            ctx.strokeStyle = "rgba(255,209,102,0.95)"; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(cp.x, cp.y, 24 + Math.sin(t * 4) * 3, 0, Math.PI * 2); ctx.stroke();
            ctx.font = "700 12px 'Space Grotesk', sans-serif"; ctx.fillStyle = "#ffd166";
            ctx.fillText(`🐱 KOLONI ${distM.toLocaleString("id-ID")} m`, cp.x, cp.y - 34);
          } else {
            let dx = cp.x - w / 2, dy = cp.y - h / 2;
            if (cp.z <= 0) { dx = -dx; dy = Math.abs(dy) + 60; }
            const ang = Math.atan2(dy, dx);
            const ex = clamp(w / 2 + Math.cos(ang) * (w / 2 - 58), 48, w - 48);
            const ey = clamp(h / 2 + Math.sin(ang) * (h / 2 - 58), 48, h - 48);
            ctx.save();
            ctx.translate(ex, ey); ctx.rotate(ang);
            ctx.fillStyle = "#ffd166";
            ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -11); ctx.lineTo(-4, 0); ctx.lineTo(-10, 11); ctx.closePath(); ctx.fill();
            ctx.restore();
            ctx.font = "700 11px 'Space Grotesk', sans-serif"; ctx.fillStyle = "#ffd166";
            ctx.fillText(`🐱 ${distM.toLocaleString("id-ID")} m`, ex, ey + 26);
          }
        }
        /* Penanda arah Bulan */
        if (stageNow === "terbang" && !s.done) {
          const mp = project(MOON);
          const onScreen = mp.z > 0 && mp.x > 46 && mp.x < w - 46 && mp.y > 46 && mp.y < h - 46;
          const distKm = Math.round(clamp((len(sub(MOON, s.pos)) - (MOON_R + 8)) / (INIT_DIST - (MOON_R + 8)), 0, 1.4) * DISTANCE_KM);
          ctx.textAlign = "center";
          if (onScreen) {
            ctx.strokeStyle = "rgba(255,209,102,0.95)"; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(mp.x, mp.y, 26 + Math.sin(t * 4) * 3, 0, Math.PI * 2); ctx.stroke();
            ctx.font = "700 12px 'Space Grotesk', sans-serif"; ctx.fillStyle = "#ffd166";
            ctx.fillText(`BULAN ${distKm.toLocaleString("id-ID")} km`, mp.x, mp.y - 36);
          } else {
            let dx = mp.x - w / 2, dy = mp.y - h / 2;
            if (mp.z <= 0) { dx = -dx; dy = Math.abs(dy) + 60; }
            const ang = Math.atan2(dy, dx);
            const ex = clamp(w / 2 + Math.cos(ang) * (w / 2 - 54), 44, w - 44);
            const ey = clamp(h / 2 + Math.sin(ang) * (h / 2 - 54), 44, h - 44);
            ctx.save();
            ctx.translate(ex, ey); ctx.rotate(ang);
            ctx.fillStyle = "#ffd166";
            ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -11); ctx.lineTo(-4, 0); ctx.lineTo(-10, 11); ctx.closePath(); ctx.fill();
            ctx.restore();
            ctx.font = "700 11px 'Space Grotesk', sans-serif"; ctx.fillStyle = "#ffd166";
            ctx.fillText("BULAN", ex, ey + 26);
          }
        }
      }
      raf = requestAnimationFrame(frame);
    };
    /* Satu fitur yang error dalam satu frame tidak boleh membekukan /
       mengosongkan seluruh game: frame itu dilewati, frame berikutnya jalan lagi. */
    const frame = (tms: number) => {
      try {
        frameBody(tms);
        frameErrors = 0;
      } catch {
        frameErrors += 1;
        raf = requestAnimationFrame(frame);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishPrep, saveLog, showFact, beep, updateEngine, stopEngine, thudSound, successSound, doorSound, meow, warningBeep]);

  /* ---------- Seret kamera / pandangan ---------- */
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { down: true, x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current.down) return;
    const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y;
    drag.current.x = e.clientX; drag.current.y = e.clientY;
    const vw = view.current;
    if (stage === "bengkel") {
      vw.az -= dx * 0.008;
      vw.el = clamp(vw.el + dy * 0.005, 0.06, 1.05);
    } else if (stage === "terbang" && cam === "kokpit") {
      vw.lookYaw = clamp(vw.lookYaw + dx * 0.005, -1.25, 1.25);
      vw.lookPitch = clamp(vw.lookPitch - dy * 0.005, -0.95, 0.95);
    } else if (stage === "terbang" && cam === "luar") {
      vw.extAz -= dx * 0.008;
      vw.extEl = clamp(vw.extEl + dy * 0.004, -0.2, 1);
    } else if (stage === "terbang") {
      vw.farAz -= dx * 0.006;
    } else if ((stage === "jelajah" || stage === "mars") && roverCam === "kubah") {
      vw.lookYaw = clamp(vw.lookYaw + dx * 0.005, -1.25, 1.25);
      vw.lookPitch = clamp(vw.lookPitch - dy * 0.005, -0.6, 0.8);
    } else if (stage === "jelajah" || stage === "mars") {
      vw.roverAz -= dx * 0.008;
      vw.lookPitch = clamp(vw.lookPitch + dy * 0.004, -0.5, 1.1);
    }
  };
  const endDrag = () => { drag.current.down = false; };

  const holdBtn = (name: string) => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); if (!keys.current) keys.current = new Set<string>(); keys.current.add(name); setPressed(new Set(keys.current)); },
    onPointerUp: () => { keys.current.delete(name); setPressed(new Set(keys.current)); },
    onPointerLeave: () => { keys.current.delete(name); setPressed(new Set(keys.current)); },
    onPointerCancel: () => { keys.current.delete(name); setPressed(new Set(keys.current)); },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const ctlClass = (name: string) =>
    `flex min-h-[68px] touch-none select-none flex-col items-center justify-center gap-0.5 rounded-2xl border-2 font-bold transition ${pressed.has(name) ? "border-[var(--accent)] bg-[var(--accent)] text-[#231600]" : "border-[var(--line)] bg-[var(--surface2)]"}`;

  const pct = Math.round(hud.progress * 100);
  const fuelPct = clamp((hud.fuel / stats.fuel) * 100, 0, 100);
  const tooFast = stage === "terbang" && hud.airborne && hud.distKm < 90000 && hud.speed > 7.5 && !hud.done;

  const optionBtn = (active: boolean) =>
    `min-h-[56px] rounded-2xl border-2 px-3 py-2 text-left transition active:scale-[0.98] ${active ? "border-[var(--accent)] bg-[var(--surface2)] shadow-[0_0_0_2px_rgba(255,179,64,0.25)]" : "border-[var(--line)] bg-[var(--surface)]"}`;

  return (
    <div className="overflow-x-clip bg-[var(--bg)] text-[var(--ink)]">
      <div className="mx-auto w-full max-w-6xl px-3 pb-10 sm:px-5">
        <header className="flex flex-wrap items-center gap-2 py-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--accent)] text-[#231600]"><Rocket size={22} /></span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">Simulator Galaksi · Misi Bumi ke Bulan</p>
            <h2 className="text-[clamp(1.35rem,5vw,2rem)] font-bold leading-tight">
              {stage === "bengkel" ? "Bengkel Roket 3D" : stage === "muat" ? "Memuat Mobil ke Roket" : stage === "persiapan" ? "Persiapan Terbang" : stage === "mendarat" ? "Mendarat di Bulan! 🐱" : stage === "jelajah" ? "Menjelajahi Bulan 🚙" : stage === "sambutan" ? (planet === "mars" ? "Sambutan Koloni Anjing 🐶" : "Sambutan Koloni Kucing 🐱") : stage === "marsTerbang" ? "Terbang ke Mars! 🔴" : stage === "mars" ? "Menjelajahi Mars 🚙" : "Kamu yang Mengemudikan!"}
            </h2>
          </div>
          <div className="ml-auto flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] p-1 text-sm font-semibold">
            <span className={`rounded-full px-3 py-1.5 ${stage === "bengkel" ? "bg-[var(--accent)] text-[#231600]" : "text-[var(--muted)]"}`}>1 · Rakit</span>
            <span className={`rounded-full px-3 py-1.5 ${stage === "persiapan" ? "bg-[var(--accent)] text-[#231600]" : "text-[var(--muted)]"}`}>2 · Atap Terbuka</span>
            <span className={`rounded-full px-3 py-1.5 ${stage === "terbang" || stage === "mendarat" ? "bg-[var(--accent)] text-[#231600]" : "text-[var(--muted)]"}`}>3 · Terbang</span>
            <span className={`rounded-full px-3 py-1.5 ${stage === "jelajah" || stage === "sambutan" || stage === "mars" || stage === "marsTerbang" ? "bg-[var(--accent)] text-[#231600]" : "text-[var(--muted)]"}`}>4 · Bulan 🐱</span>
            <span className="rounded-full bg-[var(--surface2)] px-3 py-1.5 text-[var(--accent2)]" title="Kristal hanya untuk upgrade mobil; modif roket gratis">💎 {crystals}</span>
          </div>
        </header>

        {/* ===== Layar 3D ===== */}
        <div className="relative overflow-hidden rounded-3xl border border-[var(--line)]">
          <canvas ref={canvasRef}
            className="block w-full touch-none"
            style={{ height: "clamp(370px, 56vh, 580px)" }}
            aria-label={stage === "bengkel" ? "Bengkel 3D berisi roketmu. Seret untuk memutar kamera mengelilingi roket." : stage === "mendarat" ? "Sinematik pendaratan tegak di permukaan Bulan yang datar dan luas: roket menapak, pintu kargo terbuka, mobil turun lewat ramp dengan kucing sudah duduk di dalamnya." : stage === "jelajah" ? "Open world permukaan Bulan yang datar dan luas. Setir mobilmu jauh mencari Koloni Kucing, seret untuk memutar kamera." : stage === "sambutan" ? "Animasi penyambutan: kucing koloni keluar dari kubah, melambai, dan kucingmu bergabung dengan mereka." : cam === "kokpit" ? "Interior kokpit roket. Seret untuk melihat ke kiri kanan atas bawah." : "Pemandangan penerbangan dari Bumi ke Bulan. Seret untuk memutar kamera."}
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag} />

          <p className="pointer-events-none absolute bottom-2 left-3 rounded-full bg-black/50 px-3 py-1 text-xs font-semibold text-white/90">
            {stage === "bengkel" ? "👆 Seret untuk memutar kamera di dalam bengkel"
              : stage === "muat" ? "🎬 Tangan robot memuat mobilmu ke roket…"
              : stage === "persiapan" ? "🎬 Kamera sinematik bergerak otomatis…"
              : stage === "mendarat" ? "🎬 Sinematik pendaratan — kucing sudah naik mobil!"
              : stage === "jelajah" || stage === "mars" ? (interior ? "🏠 Di dalam rumah kubah koloni" : walkMode ? `🐾 ${catCustom.name || "Momo"} jalan kaki — tahan Jetpack untuk terbang!` : "👆 Seret untuk memutar kamera mengelilingi mobil")
              : stage === "marsTerbang" ? "🎬 Mendarat di Mars…"
              : stage === "sambutan" ? "🎬 Animasi penyambutan koloni…"
              : cam === "kokpit" ? "👀 Seret untuk melihat-lihat isi kokpit"
              : "👆 Seret untuk memutar kamera"}
          </p>

          {stage === "terbang" && (
            <>
              <div className="popin absolute left-2 top-2 flex max-w-[calc(100%-1rem)] flex-wrap gap-1.5 text-xs font-bold sm:text-sm">
                <span className="rounded-full bg-black/55 px-3 py-1.5 text-white">🌕 {hud.distKm.toLocaleString("id-ID")} km</span>
                <span className="mono rounded-full bg-black/55 px-3 py-1.5 text-white">{hud.speed.toFixed(1)} km/dtk</span>
                <span className={`rounded-full px-3 py-1.5 ${fuelPct < 20 ? "bg-[rgba(255,107,122,0.85)] text-white" : "bg-black/55 text-white"}`}>⛽ {Math.round(hud.fuel)}/{stats.fuel}</span>
                <span className="rounded-full bg-black/55 px-3 py-1.5 text-[var(--accent)]">{pct}%</span>
              </div>
              <button onClick={cycleCam} aria-label="Ganti kamera"
                className="absolute right-2 top-2 flex min-h-[48px] items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 font-bold text-[#231600] shadow-lg transition active:scale-95">
                <Camera size={19} /> {cam === "kokpit" ? "Kokpit" : cam === "luar" ? "Luar" : "Jauh"}
              </button>
              {!hud.done && (
                <p className="pointer-events-none absolute bottom-9 left-1/2 w-max max-w-[94%] -translate-x-1/2 rounded-full bg-black/55 px-3 py-1.5 text-center text-xs font-bold text-[var(--warn)] sm:text-sm">
                  <Navigation size={13} className="mr-1 inline" />{hud.guide}
                </p>
              )}
            </>
          )}

          {stage === "muat" && (
            <>
              <div className="pointer-events-none absolute inset-x-0 top-[7%] flex justify-center px-4">
                <p key={prepMsg} className="popin rounded-full bg-black/55 px-4 py-2 text-center text-[clamp(0.95rem,4.5vw,1.25rem)] font-bold text-white">{prepMsg}</p>
              </div>
              <button onClick={skipLoading} className="absolute bottom-2 right-2 min-h-[48px] rounded-full bg-[var(--accent)] px-4 font-bold text-[#231600] transition active:scale-95">Lewati Animasi ⏩</button>
            </>
          )}

          {(stage === "jelajah" || stage === "mars") && !photoMode && (
            <>
              <div className="popin absolute left-2 top-2 max-w-[calc(100%-7.5rem)]">
                <p className="rounded-2xl bg-black/60 px-3 py-2 text-sm font-bold text-[var(--warn)] sm:text-base">{stage === "mars" ? "Misi: Temukan Koloni Anjing di Mars 🐶" : colonyMode ? `🏙️ Warga Koloni Kucing: ${catCustom.name || "Momo"}` : "Misi: Temukan Koloni Kucing di Bulan 🐱"}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-bold sm:text-sm">
                  <span className="rounded-full bg-black/55 px-3 py-1.5 text-white">{stage === "mars" ? "🐶" : "🐱"} Koloni {driveHud.distCity.toLocaleString("id-ID")} m</span>
                  <span className="mono rounded-full bg-black/55 px-3 py-1.5 text-white">{driveHud.speed.toFixed(0)} km/jam</span>
                  <span className="rounded-full bg-black/55 px-3 py-1.5 text-white">💎 {crystals}</span>
                  <span className="rounded-full bg-black/55 px-3 py-1.5 text-white">🪨 Batu kecil {driveHud.rocksLeft}</span>
                  {driveHud.climbing && <span className="rounded-full bg-[rgba(255,179,64,0.9)] px-3 py-1.5 text-[#231600]">🧗 Di atas batu!</span>}
                </div>
                {driveHud.msg && <p className="mt-1.5 rounded-2xl bg-black/60 px-3 py-2 text-sm font-semibold text-white">{driveHud.msg}</p>}
                {missionNote && <p className="mt-1.5 rounded-2xl bg-black/60 px-3 py-2 text-sm font-semibold text-[var(--accent2)]">{missionNote}</p>}
              </div>
              <button onClick={cycleRoverCam} aria-label="Ganti kamera mobil"
                className="absolute right-2 top-2 flex min-h-[48px] items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 font-bold text-[#231600] shadow-lg transition active:scale-95">
                <Camera size={19} /> {roverCam === "belakang" ? "Belakang" : roverCam === "kubah" ? "Kubah" : "Jauh"}
              </button>
              {/* Minimap: 🚀 roket · 🏙️ koloni · 💎 kristal · titik kuning = kamu */}
              <div aria-label="Peta kecil" className="pointer-events-none absolute bottom-9 right-2 h-[104px] w-[104px] overflow-hidden rounded-2xl border-2 border-[rgba(255,209,102,0.55)] bg-[rgba(6,10,26,0.78)]">
                <span className="absolute left-1 top-0.5 text-[9px] font-bold text-white/80">PETA</span>
                {GX.crystals.filter((cr) => !cr.taken).slice(0, 28).map((cr, i) => (
                  <span key={i} className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent2)]"
                    style={{ left: `${((cr.pos[0] - MAP.minX) / (MAP.maxX - MAP.minX)) * 100}%`, top: `${((cr.pos[2] - MAP.minZ) / (MAP.maxZ - MAP.minZ)) * 100}%` }} />
                ))}
                <span className="absolute -translate-x-1/2 -translate-y-1/2 text-[11px]"
                  style={{ left: `${((LAND_POS[0] - MAP.minX) / (MAP.maxX - MAP.minX)) * 100}%`, top: `${((LAND_POS[2] - MAP.minZ) / (MAP.maxZ - MAP.minZ)) * 100}%` }}>🚀</span>
                <span className="absolute -translate-x-1/2 -translate-y-1/2 text-[12px]"
                  style={{ left: `${(((cityRef.current?.pos[0] ?? CITY_POS[0]) - MAP.minX) / (MAP.maxX - MAP.minX)) * 100}%`, top: `${(((cityRef.current?.pos[2] ?? CITY_POS[2]) - MAP.minZ) / (MAP.maxZ - MAP.minZ)) * 100}%` }}>🏙️</span>
                <span className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black/60 bg-[var(--warn)]"
                  style={{ left: `${clamp(((driveHud.px - MAP.minX) / (MAP.maxX - MAP.minX)) * 100, 2, 98)}%`, top: `${clamp(((driveHud.pz - MAP.minZ) / (MAP.maxZ - MAP.minZ)) * 100, 2, 98)}%` }} />
              </div>
            </>
          )}

          {stage === "marsTerbang" && (
            <div className="pointer-events-none absolute inset-x-0 top-[7%] flex justify-center px-4">
              <p className="popin rounded-full bg-black/55 px-5 py-2.5 text-center text-[clamp(1rem,5vw,1.5rem)] font-bold text-white">🔴 Mendarat di Mars… mencari Koloni Anjing 🐶</p>
            </div>
          )}

          {flash && <div className="pointer-events-none absolute inset-0 bg-white" />}
          {photoMode && (
            <div className="pointer-events-none absolute inset-2 rounded-2xl border-4 border-dashed border-white/70">
              <div className="pointer-events-auto absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-2">
                <button onClick={() => setPhotoZoom((z) => clamp(z - 0.25, 0.6, 2.4))} aria-label="Perkecil zoom foto" className="grid h-12 w-12 place-items-center rounded-full bg-black/65 font-bold text-white transition active:scale-95"><Minus size={22} /></button>
                <button onClick={() => { ensureAudio(); shutterSound(); setFlash(true); window.setTimeout(() => setFlash(false), 160); }}
                  className="flex min-h-[52px] items-center gap-2 rounded-full bg-[var(--accent)] px-5 font-bold text-[#231600] shadow-lg transition active:scale-95">
                  <Camera size={20} /> Jepret! 📸
                </button>
                <button onClick={() => setPhotoZoom((z) => clamp(z + 0.25, 0.6, 2.4))} aria-label="Perbesar zoom foto" className="grid h-12 w-12 place-items-center rounded-full bg-black/65 font-bold text-white transition active:scale-95"><Plus size={22} /></button>
                <button onClick={() => { setPhotoMode(false); setPhotoZoom(1); }} className="min-h-[48px] rounded-full bg-black/65 px-4 font-bold text-white transition active:scale-95">Selesai</button>
              </div>
            </div>
          )}
          {interior && (
            <button onClick={() => { setInterior(false); if (!walkRef.current.on) GX.walkCat = null; }}
              className="absolute bottom-9 left-1/2 flex min-h-[52px] -translate-x-1/2 items-center gap-2 rounded-full bg-[var(--accent)] px-5 font-bold text-[#231600] shadow-lg transition active:scale-95">
              <DoorOpen size={20} /> Keluar Rumah Kubah
            </button>
          )}
          {dialogOpen && dialogText && (
            <div className="popin absolute inset-x-2 bottom-9 mx-auto max-w-md rounded-3xl border border-[rgba(255,209,102,0.55)] bg-[rgba(10,17,40,0.95)] p-4">
              <p className="leading-relaxed font-semibold">{dialogText}</p>
              <button onClick={() => setDialogOpen(false)} className="mt-3 min-h-[48px] w-full rounded-2xl bg-[var(--accent)] font-bold text-[#231600] transition active:scale-[0.98]">Siap! 👍</button>
            </div>
          )}

          {stage === "sambutan" && sambutMsg && !sambutDone && (
            <div className="pointer-events-none absolute inset-x-0 top-[7%] flex justify-center px-4">
              <p key={sambutMsg} className="popin rounded-full bg-black/55 px-5 py-2.5 text-center text-[clamp(1rem,5vw,1.5rem)] font-bold text-white">{sambutMsg}</p>
            </div>
          )}
          {stage === "sambutan" && sambutDone && (
            <div className="absolute inset-0 grid place-items-center bg-black/55 p-4">
              <div className="popin w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 text-center">
                <p className="text-[clamp(1.8rem,8vw,2.6rem)] font-bold leading-tight text-[var(--accent)]">🎉 TAMAT 🎉</p>
                <h2 className="mt-1 text-xl font-bold">Koloni Kucing Bulan ditemukan!</h2>
                <p className="mt-2 leading-relaxed text-[var(--muted)]">Kucing astronaut diterima sebagai warga baru koloni. 🐱🏙️</p>
                <div className="mt-3 space-y-1.5 rounded-2xl bg-[var(--bg2)] p-3 text-left text-sm">
                  <p>🚀 <b>Roket:</b> {NOSES.find((n) => n.id === config.nose)?.label} · Tangki {TANKS.find((t) => t.id === config.tank)?.label} · Mesin {ENGINES.find((e) => e.id === config.engine)?.label} · {FINS.find((f) => f.id === config.fins)?.label}</p>
                  <p>🚙 <b>Mobil:</b> {DRIVES.find((d) => d.id === roverCfg.drive)?.label} · {ARM_OPTS.find((a) => a.id === roverCfg.arms)?.label} · {WEAPONS.find((w) => w.id === roverCfg.weapon)?.label}</p>
                  <p>⛽ Sisa bahan bakar roket: <b>{Math.round(hud.fuel)}</b> · 🪨 Batu tersisa: <b>{driveHud.rocksLeft}</b></p>
                </div>
                {logNote && <p className="mt-2 text-sm font-semibold text-[var(--accent2)]">{logNote}</p>}
                <div className="mt-4 grid gap-2">
                  <button onClick={continueColony}
                    className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] font-bold text-[#231600] transition active:scale-[0.98]">
                    🏙️ Lanjut Hidup di Koloni
                  </button>
                  {planet === "bulan" && (
                    <button onClick={startMarsMission}
                      className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#c1603c] font-bold text-white transition active:scale-[0.98]">
                      🔴 Misi Berikutnya: Terbang ke Mars!
                    </button>
                  )}
                  <button onClick={backToHangar}
                    className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--surface2)] font-bold transition active:scale-[0.98]">
                    <Wrench size={20} /> Main Lagi dari Bengkel
                  </button>
                </div>
              </div>
            </div>
          )}

          {stage === "persiapan" && (
            <div className="pointer-events-none absolute inset-x-0 top-[16%] flex flex-col items-center px-4 text-center">
              <p key={prepMsg} className={`popin font-bold text-white drop-shadow-[0_3px_14px_rgba(0,0,0,0.9)] ${["3", "2", "1"].includes(prepMsg) ? "text-[clamp(4.5rem,18vw,8rem)] leading-none text-[var(--accent)]" : "rounded-2xl bg-black/55 px-4 py-2.5 text-[clamp(1rem,4.5vw,1.4rem)]"}`}>
                {prepMsg}
              </p>
            </div>
          )}
          {stage === "persiapan" && (
            <div className="absolute bottom-2 right-2 flex gap-2">
              <button onClick={backToHangar} className="min-h-[48px] rounded-full bg-black/60 px-4 font-bold text-white transition active:scale-95">Batal</button>
              <button onClick={finishPrep} className="min-h-[48px] rounded-full bg-[var(--accent)] px-4 font-bold text-[#231600] transition active:scale-95">Lewati Animasi ⏩</button>
            </div>
          )}

          {stage === "terbang" && hud.done && (
            <div className="absolute inset-0 grid place-items-center bg-black/55 p-4">
              <div className="popin w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 text-center">
                {hud.done === "sukses" ? (
                  <>
                    <Moon size={44} className="floaty mx-auto text-[var(--accent)]" />
                    <h2 className="mt-2 text-2xl font-bold">Pendaratan Berhasil! 🎉</h2>
                    <p className="mt-2 leading-relaxed text-[var(--muted)]">
                      Kamu sendiri yang mengemudikan roket mendarat di Bulan dalam {Math.round(hud.seconds)} detik,
                      sisa bahan bakar {Math.round(hud.fuel)}. Jarak 384.400 km berhasil ditempuh!
                    </p>
                  </>
                ) : (
                  <>
                    <CircleX size={44} className="mx-auto text-[var(--bad)]" />
                    <h2 className="mt-2 text-2xl font-bold">{hud.done === "nabrak" ? "Terlalu Cepat! 💥" : hud.done === "bumi" ? "Menabrak Bumi! 💥" : "Misi Gagal 😢"}</h2>
                    <p className="mt-2 leading-relaxed text-[var(--muted)]">
                      {hud.done === "nabrak" ? "Roket menabrak Bulan karena kecepatannya terlalu tinggi. Dekat Bulan, turunkan throttle sampai kecepatan di bawah 7,5 km/dtk ya!"
                        : hud.done === "bumi" ? "Roketmu kembali dan menabrak Bumi. Ikuti panah kuning penunjuk Bulan agar tidak tersesat!"
                        : `Bahan bakar habis di ${pct}% perjalanan, masih ${hud.distKm.toLocaleString("id-ID")} km lagi dari Bulan. Coba tangki lebih besar, mesin Ion, atau throttle lebih kecil agar hemat!`}
                    </p>
                  </>
                )}
                {logNote && <p className="mt-2 text-sm font-semibold text-[var(--accent2)]">{logNote}</p>}
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <button onClick={backToHangar}
                    className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] font-bold text-[#231600] transition active:scale-[0.98]">
                    <Wrench size={20} /> Kembali ke Bengkel
                  </button>
                  <button onClick={playAgain}
                    className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[var(--surface2)] font-bold text-[var(--accent2)] transition active:scale-[0.98]">
                    <RotateCcw size={20} /> Main Lagi
                  </button>
                </div>
              </div>
            </div>
          )}

          {stage === "mendarat" && landMsg && (
            <div className="pointer-events-none absolute inset-x-0 top-[7%] flex justify-center px-4">
              <p key={landMsg} className={`popin text-center font-bold text-white drop-shadow-[0_3px_14px_rgba(0,0,0,0.9)] ${landPhaseIdx >= 1 ? "rounded-full bg-black/55 px-5 py-2.5 text-[clamp(1.15rem,5.5vw,1.8rem)]" : "rounded-full bg-black/55 px-4 py-2 text-[clamp(0.95rem,4.5vw,1.25rem)]"}`}>
                {landMsg}
              </p>
            </div>
          )}
          {stage === "mendarat" && landDone && (
            <div className="popin absolute inset-x-2 bottom-9 flex flex-wrap justify-center gap-2">
              <button onClick={startExplore}
                className="flex min-h-[56px] items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 text-lg font-bold text-[#231600] shadow-lg transition active:scale-95">
                🚙 Mulai Menjelajah Bulan!
              </button>
              <button onClick={replayCat}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[var(--accent2)] px-4 font-bold text-[#04222e] shadow-lg transition active:scale-95">
                📦 Lihat Mobil Keluar Lagi
              </button>
              <button onClick={backToHangar}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-black/65 px-4 font-bold text-white shadow-lg transition active:scale-95">
                <Wrench size={19} /> Kembali ke Bengkel
              </button>
            </div>
          )}

          {factOpen && stage !== "bengkel" && stage !== "mendarat" && stage !== "sambutan" && stage !== "muat" && (
            <div key={factKey} className="popin absolute bottom-2 right-2 w-[min(320px,calc(100%-1rem))] rounded-2xl border border-[rgba(56,214,245,0.5)] bg-[rgba(10,17,40,0.92)] p-3.5">
              <div className="flex items-start gap-2">
                <p className="min-w-0 flex-1 font-bold text-[var(--accent)]">✨ {fact.title}</p>
                <button onClick={() => setFactOpen(false)} aria-label="Tutup fakta" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--surface2)] transition active:scale-95"><X size={17} /></button>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{fact.body}</p>
            </div>
          )}
        </div>

        {tooFast && (
          <p className="mt-2 flex gap-2 rounded-2xl border border-[rgba(255,107,122,0.5)] bg-[rgba(255,107,122,0.12)] px-3 py-2.5 font-semibold text-[var(--bad)]">
            <TriangleAlert size={19} className="shrink-0" /> Terlalu cepat untuk mendarat! Turunkan throttle sampai kecepatan di bawah 7,5 km/dtk.
          </p>
        )}
        {stage === "terbang" && fuelPct < 20 && !hud.done && (
          <p className="mt-2 flex gap-2 rounded-2xl border border-[rgba(255,209,102,0.45)] bg-[rgba(255,209,102,0.1)] px-3 py-2.5 font-semibold text-[var(--warn)]">
            <TriangleAlert size={19} className="shrink-0" /> Bahan bakar hampir habis! Turunkan throttle agar lebih hemat.
          </p>
        )}

        <div key={stage} className="phase-enter">
        {stage === "bengkel" ? (
          <main className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <div className="flex gap-2 lg:col-span-2">
              <button onClick={() => { setTab("roket"); view.current.az = 0.55; }} aria-pressed={tab === "roket"}
                className={`min-h-[56px] flex-1 rounded-2xl border-2 px-3 font-bold transition active:scale-[0.98] ${tab === "roket" ? "border-[var(--accent)] bg-[var(--surface2)] text-[var(--accent)]" : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]"}`}>
                🚀 Roket
              </button>
              <button onClick={() => { setTab("mobil"); view.current.az = 1.0; }} aria-pressed={tab === "mobil"}
                className={`min-h-[56px] flex-1 rounded-2xl border-2 px-3 font-bold transition active:scale-[0.98] ${tab === "mobil" ? "border-[var(--accent)] bg-[var(--surface2)] text-[var(--accent)]" : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]"}`}>
                🚙 Mobil Luar Angkasa
              </button>
              <button onClick={() => { setTab("kucing"); view.current.az = 1.0; }} aria-pressed={tab === "kucing"}
                className={`min-h-[56px] flex-1 rounded-2xl border-2 px-3 font-bold transition active:scale-[0.98] ${tab === "kucing" ? "border-[var(--accent)] bg-[var(--surface2)] text-[var(--accent)]" : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]"}`}>
                🐱 Kucing {catCustom.name || "Momo"}
              </button>
            </div>
            {saveNote && <p className="text-sm font-semibold text-[var(--accent2)] lg:col-span-2">{saveNote} 💎 Kristal: {crystals} (hanya untuk upgrade mobil — semua modif roket GRATIS!)</p>}
            <section className="min-w-0">
              <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
                <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Gauge size={20} className="text-[var(--accent2)]" /> Statistik Roket</h2>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { icon: <Fuel size={18} />, label: "Bahan Bakar", value: `${stats.fuel}`, sub: `perkiraan butuh ±${stats.fuelNeeded}`, bar: Math.min(100, stats.fuel / 1.75), color: "var(--accent2)" },
                    { icon: <Gauge size={18} />, label: "Kecepatan Maks", value: `${stats.maxSpeed.toFixed(1)} km/dtk`, sub: `±${Math.round(stats.maxSpeed * 3600).toLocaleString("id-ID")} km/jam`, bar: (stats.maxSpeed / 18) * 100, color: "var(--accent)" },
                    { icon: <ShieldCheck size={18} />, label: "Stabilitas", value: `${stats.stability}%`, sub: stats.stability >= 70 ? "Sangat stabil" : stats.stability >= 50 ? "Cukup stabil" : "Mudah oleng!", bar: stats.stability, color: "var(--good)" },
                    { icon: <Scale size={18} />, label: "Berat Total", value: `${stats.weight} ton`, sub: "termasuk kru & peralatan", bar: (stats.weight / 130) * 100, color: "#b78bff" },
                  ].map((s) => (
                    <div key={s.label} className="rounded-2xl bg-[var(--bg2)] p-3">
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{s.icon}{s.label}</p>
                      <p className="mono mt-1 text-xl font-semibold">{s.value}</p>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--line)]">
                        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${Math.max(4, Math.min(100, s.bar))}%`, background: s.color }} />
                      </div>
                      <p className="mt-1 text-xs text-[var(--muted)]">{s.sub}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 rounded-2xl bg-[var(--bg2)] px-3 py-2.5 font-semibold">{stats.verdict}</p>
                {stats.warnings.map((w) => (
                  <p key={w} className="mt-2 flex gap-2 rounded-2xl border border-[rgba(255,209,102,0.45)] bg-[rgba(255,209,102,0.1)] px-3 py-2.5 text-sm font-medium text-[var(--warn)]">
                    <TriangleAlert size={18} className="mt-0.5 shrink-0" /><span>{w}</span>
                  </p>
                ))}
                <button onClick={startPrep}
                  className="mt-4 flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-3 text-center text-[clamp(1.05rem,4.5vw,1.3rem)] font-bold text-[#231600] shadow-[0_8px_28px_rgba(255,179,64,0.35)] transition active:scale-[0.98]">
                  <DoorOpen size={26} className="shrink-0" /> Siap Terbang — Buka Atap Bengkel!
                </button>
                <p className="mt-2 text-center text-sm text-[var(--muted)]">Atap akan terbuka, lalu kamu masuk ke kokpit dan mengemudikan roket sendiri.</p>
              </div>
            </section>

            <section className="min-w-0 space-y-4">
              {tab === "roket" && (<>
              {[
                { title: "Hidung Roket / Kapsul", items: NOSES, value: config.nose, set: (v: string) => setConfig({ ...config, nose: v as Nose }) },
                { title: "Badan / Tangki Bahan Bakar", items: TANKS, value: config.tank, set: (v: string) => setConfig({ ...config, tank: v as Tank }) },
                { title: "Mesin", items: ENGINES, value: config.engine, set: (v: string) => setConfig({ ...config, engine: v as Engine }) },
                { title: "Sirip", items: FINS, value: config.fins, set: (v: string) => setConfig({ ...config, fins: v as Fins }) },
              ].map((group) => (
                <div key={group.title} className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
                  <h2 className="mb-3 flex items-center gap-2 text-base font-bold"><Wrench size={18} className="text-[var(--accent)]" />{group.title}</h2>
                  <div className="grid grid-cols-3 gap-2">
                    {group.items.map((it) => (
                      <button key={it.id} onClick={() => group.set(it.id)} aria-pressed={group.value === it.id} className={optionBtn(group.value === it.id)}>
                        <span className="block font-bold leading-tight [overflow-wrap:anywhere]">{it.label}</span>
                        <span className="mt-0.5 block text-xs leading-snug text-[var(--muted)]">{it.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
                <h2 className="mb-3 flex items-center gap-2 text-base font-bold"><Sparkles size={18} className="text-[var(--accent)]" />Warna Badan</h2>
                <div className="flex flex-wrap gap-2.5">
                  {COLORS.map((col) => (
                    <button key={col.hex} onClick={() => setConfig({ ...config, color: col.hex })} aria-label={col.label} aria-pressed={config.color === col.hex}
                      className={`h-12 w-12 rounded-full border-4 transition active:scale-95 ${config.color === col.hex ? "scale-110 border-[var(--accent)]" : "border-[var(--line)]"}`}
                      style={{ background: `linear-gradient(135deg, ${shade(col.hex, 1.15)}, ${shade(col.hex, 0.6)})` }} />
                  ))}
                </div>
                <p className="mt-2 text-sm font-semibold text-[var(--muted)]">{COLORS.find((c) => c.hex === config.color)?.label}</p>
              </div>
              </>)}

              {tab === "mobil" && (<>
                {[
                  { title: "Penggerak Mobil", items: DRIVES, value: roverCfg.drive, set: (v: string) => setRoverCfg({ ...roverCfg, drive: v as Drive }) },
                  { title: "Tangan Robot Capit", items: ARM_OPTS, value: String(roverCfg.arms), set: (v: string) => setRoverCfg({ ...roverCfg, arms: Number(v) }) },
                  { title: "Senjata / Alat", items: WEAPONS, value: roverCfg.weapon, set: (v: string) => setRoverCfg({ ...roverCfg, weapon: v as Weapon }) },
                ].map((group) => (
                  <div key={group.title} className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
                    <h2 className="mb-3 flex items-center gap-2 text-base font-bold"><Wrench size={18} className="text-[var(--accent)]" />{group.title}</h2>
                    <div className="grid grid-cols-3 gap-2">
                      {group.items.map((it) => (
                        <button key={String(it.id)} onClick={() => group.set(String(it.id))} aria-pressed={group.value === String(it.id)} className={optionBtn(group.value === String(it.id))}>
                          <span className="block font-bold leading-tight [overflow-wrap:anywhere]">{it.label}</span>
                          <span className="mt-0.5 block text-xs leading-snug text-[var(--muted)]">{it.desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
                  <h2 className="mb-3 flex items-center gap-2 text-base font-bold"><Sparkles size={18} className="text-[var(--accent)]" />Warna Mobil</h2>
                  <div className="flex flex-wrap gap-2.5">
                    {COLORS.map((col) => (
                      <button key={col.hex} onClick={() => setRoverCfg({ ...roverCfg, color: col.hex })} aria-label={col.label} aria-pressed={roverCfg.color === col.hex}
                        className={`h-12 w-12 rounded-full border-4 transition active:scale-95 ${roverCfg.color === col.hex ? "scale-110 border-[var(--accent)]" : "border-[var(--line)]"}`}
                        style={{ background: `linear-gradient(135deg, ${shade(col.hex, 1.15)}, ${shade(col.hex, 0.6)})` }} />
                    ))}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[var(--muted)]">{COLORS.find((c) => c.hex === roverCfg.color)?.label}</p>
                </div>

                <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
                  <h2 className="mb-3 flex items-center gap-2 text-base font-bold"><Gauge size={18} className="text-[var(--accent2)]" />Statistik Mobil</h2>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <p className="rounded-2xl bg-[var(--bg2)] px-3 py-2">🏎️ Kecepatan: <b>{rStats.speed} km/jam</b></p>
                    <p className="rounded-2xl bg-[var(--bg2)] px-3 py-2">🦾 Tenaga capit: <b>{rStats.armPower}</b></p>
                    <p className="rounded-2xl bg-[var(--bg2)] px-3 py-2">🔫 Tenaga senjata: <b>{rStats.weaponPower}</b></p>
                    <p className="rounded-2xl bg-[var(--bg2)] px-3 py-2">⚖️ Berat: <b>{rStats.weight} ton</b></p>
                  </div>
                  <p className="mt-2 text-sm text-[var(--muted)]">Mobil yang lebih ringan membuat roket lebih hemat bahan bakar!</p>
                </div>
              </>)}

              {tab === "roket" && (
                <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
                  <h2 className="flex items-center gap-2 text-base font-bold"><Sparkles size={18} className="text-[var(--accent)]" />Sparepart Keren Roket — GRATIS Semua! 🎉</h2>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {([
                      ["sayap", "🪽 Sayap Pesawat"], ["panelSurya", "☀️ Panel Surya"], ["booster", "🚀 Booster Ganda"],
                      ["radar", "📡 Radar Berputar"], ["hidungEmas", "✨ Hidung Emas"], ["siripNaga", "🐉 Sirip Naga"],
                      ["stiker", "⭐ Stiker Bintang & Paw"], ["neon", "🌈 Lampu Neon"],
                    ] as [keyof RocketMods, string][]).map(([key, label]) => (
                      <button key={key} aria-pressed={Boolean(rocketMods[key])}
                        onClick={() => setRocketMods({ ...rocketMods, [key]: !(rocketMods[key] as boolean) } as RocketMods)}
                        className={optionBtn(Boolean(rocketMods[key]))}>
                        <span className="block font-bold leading-tight">{label}</span>
                        <span className="mt-0.5 block text-xs text-[var(--muted)]">{rocketMods[key] ? "✅ Terpasang" : "Ketuk untuk pasang · Gratis"}</span>
                      </button>
                    ))}
                  </div>
                  <h3 className="mt-4 font-bold">🪟 Bentuk Jendela</h3>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {([["bulat", "🔵 Bulat"], ["bintang", "⭐ Bintang"], ["hati", "💗 Hati"]] as [RocketMods["jendela"], string][]).map(([id, label]) => (
                      <button key={id} aria-pressed={rocketMods.jendela === id} onClick={() => setRocketMods({ ...rocketMods, jendela: id })} className={optionBtn(rocketMods.jendela === id)}>
                        <span className="block font-bold leading-tight">{label}</span>
                      </button>
                    ))}
                  </div>
                  <h3 className="mt-4 font-bold">🔥 Warna Jejak Api Mesin</h3>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {FLAMES.map((f) => (
                      <button key={f.id} aria-pressed={flameColor === f.id} onClick={() => setFlameColor(f.id)} className={optionBtn(flameColor === f.id)}>
                        <span className="block font-bold leading-tight">{f.label}</span>
                        <span className="mt-0.5 block text-xs text-[var(--muted)]">{f.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tab === "mobil" && (
                <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
                  <h2 className="flex items-center gap-2 text-base font-bold"><Sparkles size={18} className="text-[var(--accent)]" />Sparepart Mobil — GRATIS! 🎉</h2>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {([
                      ["lampuSorot", "🔦 Lampu Sorot"], ["bendera", "🚩 Bendera Paw"], ["perisai", "🫧 Perisai Gelembung"],
                      ["sayapKecil", "🪽 Sayap Kecil"], ["antena", "📶 Antena Berkedip"],
                    ] as [keyof RoverMods, string][]).map(([key, label]) => (
                      <button key={key} aria-pressed={roverMods[key]}
                        onClick={() => setRoverMods({ ...roverMods, [key]: !roverMods[key] })}
                        className={optionBtn(roverMods[key])}>
                        <span className="block font-bold leading-tight">{label}</span>
                        <span className="mt-0.5 block text-xs text-[var(--muted)]">{roverMods[key] ? "✅ Terpasang" : "Ketuk untuk pasang · Gratis"}</span>
                      </button>
                    ))}
                  </div>
                  <h3 className="mt-4 font-bold">⬆️ Upgrade Mobil pakai Kristal 💎 (kamu punya {crystals})</h3>
                  <p className="mt-1 text-sm text-[var(--muted)]">Kristal dikumpulkan di Bulan & Mars. Modif roket tetap gratis selamanya!</p>
                  <div className="mt-2 grid gap-2">
                    {([
                      ["speed", "🏎️ Mesin Mobil Lebih Cepat"], ["weapon", "🔫 Senjata Lebih Cepat Menembak"], ["jetpack", "🎒 Jetpack Lebih Lama"],
                    ] as [keyof Upgrades, string][]).map(([kind, label]) => {
                      const lvl = upgrades[kind];
                      const cost = 5 + lvl * 5;
                      return (
                        <div key={kind} className="flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--bg2)] px-3 py-2.5">
                          <span className="min-w-0 flex-1 font-semibold">{label} <span className="text-[var(--accent)]">{"★".repeat(lvl)}{"☆".repeat(3 - lvl)}</span></span>
                          <button onClick={() => buyUpgrade(kind)} disabled={lvl >= 3}
                            className="min-h-[48px] rounded-full bg-[var(--accent)] px-4 font-bold text-[#231600] transition active:scale-95 disabled:opacity-50">
                            {lvl >= 3 ? "MAX ⭐" : `Upgrade · 💎 ${cost}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  {missionNote && <p className="mt-2 text-sm font-semibold text-[var(--warn)]">{missionNote}</p>}
                </div>
              )}

              {tab === "kucing" && (
                <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
                  <h2 className="flex items-center gap-2 text-base font-bold">🐱 Kustom Kucing Astronautmu</h2>
                  <label className="mt-3 block font-semibold" htmlFor="cat-name">Nama kucing</label>
                  <input id="cat-name" value={catCustom.name} maxLength={16}
                    onChange={(e) => setCatCustom({ ...catCustom, name: e.target.value })}
                    className="mt-1 min-h-[54px] w-full rounded-2xl border-2 border-[var(--line)] bg-[var(--bg2)] px-4 text-lg font-bold text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                    placeholder="Momo" />
                  <h3 className="mt-4 font-bold">🎨 Warna Bulu</h3>
                  <div className="mt-2 flex flex-wrap gap-2.5">
                    {FUR_COLORS.map((col) => (
                      <button key={col.hex} onClick={() => setCatCustom({ ...catCustom, fur: col.hex })} aria-label={`Bulu ${col.label}`} aria-pressed={catCustom.fur === col.hex}
                        className={`h-12 w-12 rounded-full border-4 transition active:scale-95 ${catCustom.fur === col.hex ? "scale-110 border-[var(--accent)]" : "border-[var(--line)]"}`}
                        style={{ background: col.hex }} />
                    ))}
                  </div>
                  <h3 className="mt-4 font-bold">🧑‍🚀 Warna Baju Astronaut</h3>
                  <div className="mt-2 flex flex-wrap gap-2.5">
                    {SUIT_COLORS.map((col) => (
                      <button key={col.hex} onClick={() => setCatCustom({ ...catCustom, suit: col.hex })} aria-label={`Baju ${col.label}`} aria-pressed={catCustom.suit === col.hex}
                        className={`h-12 w-12 rounded-full border-4 transition active:scale-95 ${catCustom.suit === col.hex ? "scale-110 border-[var(--accent)]" : "border-[var(--line)]"}`}
                        style={{ background: col.hex }} />
                    ))}
                  </div>
                  <h3 className="mt-4 font-bold">🎀 Aksesoris</h3>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {([["tanpa", "🚫 Tanpa"], ["pita", "🎀 Pita"], ["topi", "🎩 Topi"], ["syal", "🧣 Syal"]] as [CatCustom["accessory"], string][]).map(([id, label]) => (
                      <button key={id} aria-pressed={catCustom.accessory === id} onClick={() => setCatCustom({ ...catCustom, accessory: id })} className={optionBtn(catCustom.accessory === id)}>
                        <span className="block font-bold leading-tight">{label}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-sm text-[var(--muted)]">{catCustom.name || "Momo"} melambai dari mobil di bengkel — lihat deh! 👋 Semua kustom ini gratis dan tersimpan otomatis.</p>
                </div>
              )}

              <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="flex items-center gap-2 text-base font-bold"><BookOpen size={18} className="text-[var(--accent2)]" />Fakta Galaksi</h2>
                  <button onClick={randomFact} className="ml-auto min-h-[44px] rounded-full bg-[var(--surface2)] px-4 font-bold text-[var(--accent2)] transition active:scale-95">Fakta Acak 🎲</button>
                </div>
                <div key={factKey} className="popin mt-2">
                  <p className="font-bold text-[var(--accent)]">{fact.title}</p>
                  <p className="mt-1 leading-relaxed text-[var(--muted)]">{fact.body}</p>
                </div>
              </div>

              {logs.length > 0 && (
                <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
                  <h2 className="mb-2 flex items-center gap-2 text-base font-bold"><History size={18} className="text-[var(--accent2)]" />Catatan Misi Terakhir</h2>
                  <ul className="space-y-2">
                    {logs.map((l) => (
                      <li key={l.id} className="flex gap-2 rounded-2xl bg-[var(--bg2)] px-3 py-2.5 text-sm">
                        {l.value.result.startsWith("Berhasil")
                          ? <CircleCheck size={18} className="mt-0.5 shrink-0 text-[var(--good)]" />
                          : <CircleX size={18} className="mt-0.5 shrink-0 text-[var(--bad)]" />}
                        <span className="min-w-0">
                          <span className="block font-semibold [overflow-wrap:anywhere]">{l.value.result}</span>
                          <span className="block text-[var(--muted)] [overflow-wrap:anywhere]">{l.value.rocket} · sisa bahan bakar {l.value.fuelLeft} · {l.value.seconds} detik</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          </main>
        ) : stage === "terbang" ? (
          <main className="mt-3">
            {/* HUD rinci */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"><Moon size={15} />Jarak ke Bulan</p>
                <p className="mono mt-1 text-lg font-semibold leading-tight sm:text-xl">{hud.distKm.toLocaleString("id-ID")} <span className="text-sm">km</span></p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"><Gauge size={15} />Kecepatan</p>
                <p className={`mono mt-1 text-lg font-semibold leading-tight sm:text-xl ${tooFast ? "text-[var(--bad)]" : ""}`}>{hud.speed.toFixed(1)} <span className="text-sm">km/dtk</span></p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"><Fuel size={15} />Bahan Bakar</p>
                <p className={`mono mt-1 text-lg font-semibold leading-tight sm:text-xl ${fuelPct < 20 ? "text-[var(--bad)]" : ""}`}>{Math.round(hud.fuel)} <span className="text-sm">/ {stats.fuel}</span></p>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--line)]">
                  <div className="h-full rounded-full transition-all duration-200" style={{ width: `${fuelPct}%`, background: fuelPct < 20 ? "var(--bad)" : "var(--accent2)" }} />
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"><Navigation size={15} />Progress Misi</p>
                <p className="mono mt-1 text-lg font-semibold leading-tight sm:text-xl">{pct}%</p>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--line)]">
                  <div className="h-full rounded-full bg-[var(--accent)] transition-all duration-200" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </div>

            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              {/* Kendali kemudi */}
              <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
                <h2 className="flex items-center gap-2 font-bold"><Rocket size={19} className="text-[var(--accent)]" />Kemudi Roket <span className="text-sm font-semibold text-[var(--muted)]">(tahan tombolnya)</span></h2>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <span />
                  <button {...holdBtn("naik")} aria-label="Naik" className={ctlClass("naik")}><ChevronUp size={26} /><span className="text-sm">Naik</span></button>
                  <span />
                  <button {...holdBtn("a")} aria-label="Belok kiri" className={ctlClass("a")}><ChevronLeft size={26} /><span className="text-sm">Kiri</span></button>
                  <button {...holdBtn("turun")} aria-label="Turun" className={ctlClass("turun")}><ChevronDown size={26} /><span className="text-sm">Turun</span></button>
                  <button {...holdBtn("d")} aria-label="Belok kanan" className={ctlClass("d")}><ChevronRight size={26} /><span className="text-sm">Kanan</span></button>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-bold"><Fuel size={19} className="text-[var(--accent)]" />Throttle (Gas Mesin)</h2>
                  <span className="mono text-xl font-semibold text-[var(--accent)]">{throttle}%</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <button {...holdBtn("s")} aria-label="Kurangi throttle (tahan)" className={`${ctlClass("s")} w-16 shrink-0`}><Minus size={24} /></button>
                  <input type="range" min={0} max={100} value={throttle} aria-label="Throttle"
                    onChange={(e) => { setThrottle(Number(e.target.value)); throttleRef.current = Number(e.target.value); }} className="min-w-0 flex-1" />
                  <button {...holdBtn("w")} aria-label="Tambah throttle (tahan)" className={`${ctlClass("w")} w-16 shrink-0`}><Plus size={24} /></button>
                </div>
                <p className="mt-2 text-sm text-[var(--muted)]">Throttle besar = lebih cepat, bahan bakar cepat habis. Dekat Bulan, pelankan sampai di bawah 7,5 km/dtk.</p>
                <p className="mt-1 hidden text-sm text-[var(--muted)] sm:block">⌨️ Laptop: <b>W/S</b> throttle · <b>A/D</b> belok · <b>↑/↓</b> naik-turun · <b>C</b> ganti kamera</p>
              </section>

              {/* Kamera + fakta */}
              <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
                <h2 className="flex items-center gap-2 font-bold"><Camera size={19} className="text-[var(--accent2)]" />Kamera Pemain</h2>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {([
                    { id: "kokpit" as CamMode, label: "Dalam Kokpit", icon: <Eye size={20} /> },
                    { id: "luar" as CamMode, label: "Luar Roket", icon: <Rocket size={20} /> },
                    { id: "jauh" as CamMode, label: "Bebas / Jauh", icon: <Orbit size={20} /> },
                  ]).map((c) => (
                    <button key={c.id} onClick={() => setCam(c.id)} aria-pressed={cam === c.id}
                      className={`flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 font-bold transition active:scale-[0.97] ${cam === c.id ? "border-[var(--accent2)] bg-[var(--surface2)]" : "border-[var(--line)] bg-[var(--bg2)] text-[var(--muted)]"}`}>
                      {c.icon}<span className="text-sm leading-tight">{c.label}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  {cam === "kokpit" ? "Kamu duduk di kursi pilot: ada panel tombol, layar, tuas throttle, dan kaca depan. Seret layar untuk melihat-lihat!"
                    : cam === "luar" ? "Melihat roketmu dari luar di antariksa. Seret layar untuk memutar kamera mengelilingi roket."
                    : "Melihat roket, Bumi 🌍, dan Bulan 🌕 sekaligus. Seret untuk memutar pandangan."}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={randomFact} className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--surface2)] px-3 font-bold text-[var(--accent2)] transition active:scale-[0.98]">
                    <Sparkles size={19} /> Fakta Galaksi 🎲
                  </button>
                  {!hud.done && (
                    <button onClick={backToHangar} className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-[var(--line)] px-3 font-bold text-[var(--muted)] transition active:scale-[0.98]">
                      <Wrench size={19} /> Kembali ke Bengkel
                    </button>
                  )}
                </div>
                <div key={factKey} className="popin mt-3 rounded-2xl bg-[var(--bg2)] p-3.5">
                  <p className="font-bold text-[var(--accent)]">✨ {fact.title}</p>
                  <p className="mt-1 leading-relaxed text-[var(--muted)]">{fact.body}</p>
                  <p className="mt-2 text-xs text-[var(--muted)]">Fakta baru juga muncul otomatis di progress 25%, 50%, dan 75%.</p>
                </div>
              </section>
            </div>
          </main>
        ) : stage === "mendarat" ? (
          <main className="mt-3 grid gap-3 sm:grid-cols-2">
            <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
              <h2 className="flex items-center gap-2 font-bold"><Moon size={19} className="text-[var(--accent)]" />Sinematik Pendaratan</h2>
              <ol className="mt-3 space-y-2">
                {[
                  "🛬 Roket mendarat tegak & menapak, debu Bulan beterbangan",
                  "📦 Pintu kargo terbuka, ramp turun ke permukaan",
                  "🚙 Mobil turun perlahan — kucing sudah duduk di dalamnya 🐱",
                  "🌕 Mobil menyentuh tanah datar Bulan, siap menyetir jauh ±1.000 m mencari koloni!",
                ].map((label, i) => {
                  const activeIdx = landPhaseIdx <= 1 ? 0 : landPhaseIdx === 2 ? 1 : landPhaseIdx === 3 ? 2 : 3;
                  return (
                    <li key={label} className={`flex items-center gap-2 rounded-2xl px-3 py-2.5 font-semibold transition ${i === activeIdx ? "bg-[var(--surface2)] text-[var(--accent)]" : i < activeIdx ? "text-[var(--good)]" : "text-[var(--muted)]"}`}>
                      {i < activeIdx ? <CircleCheck size={18} className="shrink-0" /> : <span className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border-2 border-current text-[10px]">{i + 1}</span>}
                      <span className="min-w-0">{label}</span>
                    </li>
                  );
                })}
              </ol>
              <p className="mt-3 text-sm text-[var(--muted)]">Kendali disembunyikan selama sinematik ini. Setelah mobil turun, kamu langsung bisa menyetir menjelajahi Bulan!</p>
            </section>
            <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
              <h2 className="flex items-center gap-2 font-bold"><Sparkles size={19} className="text-[var(--accent2)]" />Fakta Bulan</h2>
              <p className="mt-2 leading-relaxed text-[var(--muted)]">
                Gravitasi Bulan hanya 1/6 gravitasi Bumi, makanya kucing astronaut bisa melompat-lompat ringan
                seperti melayang. Jejak kaki di debu Bulan juga bisa bertahan jutaan tahun karena di sana hampir
                tidak ada angin dan air!
              </p>
              {landDone ? (
                <div className="mt-3 grid gap-2">
                  <button onClick={startExplore} className="flex min-h-[58px] items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-3 text-lg font-bold text-[#231600] transition active:scale-[0.98]">
                    🚙 Mulai Menjelajah Bulan!
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={replayCat} className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[var(--accent2)] px-3 font-bold text-[#04222e] transition active:scale-[0.98]">
                      📦 Mobil Keluar Lagi
                    </button>
                    <button onClick={backToHangar} className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[var(--surface2)] px-3 font-bold transition active:scale-[0.98]">
                      <Wrench size={19} /> Ke Bengkel
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-3 font-semibold text-[var(--accent)]">{landMsg || "Bersiap mendarat…"}</p>
              )}
            </section>
          </main>
        ) : stage === "jelajah" || stage === "mars" ? (
          <main className="mt-3 grid gap-3 lg:grid-cols-2">
            <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
              <h2 className="flex items-center gap-2 font-bold">{walkMode ? `🐾 ${catCustom.name || "Momo"} Jalan Kaki + Jetpack` : stage === "mars" ? "🚙 Setir Mobil Mars" : "🚙 Setir Mobil Bulan"} <span className="text-sm font-semibold text-[var(--muted)]">(tahan tombolnya)</span></h2>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <span />
                <button {...holdBtn("maju")} aria-label="Maju" className={ctlClass("maju")}><ChevronUp size={26} /><span className="text-sm">Maju</span></button>
                <span />
                <button {...holdBtn("kiri")} aria-label="Belok kiri" className={ctlClass("kiri")}><ChevronLeft size={26} /><span className="text-sm">Kiri</span></button>
                <button {...holdBtn("mundur")} aria-label="Mundur" className={ctlClass("mundur")}><ChevronDown size={26} /><span className="text-sm">Mundur</span></button>
                <button {...holdBtn("kanan")} aria-label="Belok kanan" className={ctlClass("kanan")}><ChevronRight size={26} /><span className="text-sm">Kanan</span></button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onPointerDown={(e) => { e.preventDefault(); actionRef.current.arm = true; }}
                  className="flex min-h-[64px] touch-none select-none flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-[var(--line)] bg-[var(--surface2)] font-bold transition active:scale-[0.97]">
                  <span className="text-xl">🦾</span><span className="text-sm">Tangan Capit</span>
                </button>
                <button onPointerDown={(e) => { e.preventDefault(); actionRef.current.fire = true; }}
                  className="flex min-h-[64px] touch-none select-none flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-[var(--accent)] bg-[var(--surface2)] font-bold text-[var(--accent)] transition active:scale-[0.97]">
                  <span className="text-xl">{roverCfg.weapon === "laser" ? "🔫" : roverCfg.weapon === "bola" ? "🟣" : "🌀"}</span>
                  <span className="text-sm">{WEAPONS.find((w) => w.id === roverCfg.weapon)?.label}</span>
                </button>
              </div>
              {walkMode && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button {...holdBtn("jetpack")} aria-label="Jetpack (tahan)" className={ctlClass("jetpack")}><span className="text-xl">🎒🔥</span><span className="text-sm">Jetpack (tahan)</span></button>
                  <button {...holdBtn("lompat")} aria-label="Lompat" className={ctlClass("lompat")}><span className="text-xl">🐾</span><span className="text-sm">Lompat</span></button>
                </div>
              )}
              <p className="mt-2 hidden text-sm text-[var(--muted)] sm:block">⌨️ Laptop: <b>W/A/S/D</b> atau <b>panah</b> bergerak · <b>F</b> capit · <b>Spasi</b> senjata/jetpack · <b>C</b> ganti kamera</p>
            </section>
            <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4">
              <h2 className="font-bold text-[var(--warn)]">{stage === "mars" ? "Misi: Temukan Koloni Anjing di Mars 🐶" : colonyMode ? "🏙️ Kamu Warga Koloni Kucing!" : "Misi: Temukan Koloni Kucing di Bulan 🐱"}</h2>
              <p className="mt-1.5 leading-relaxed text-[var(--muted)]">
                Koloni masih <b className="text-[var(--ink)]">{driveHud.distCity.toLocaleString("id-ID")} m</b> lagi dan
                belum terlihat dari sini karena jauh dan terhalang bukit. Ikuti panah kuning, jejak kaki kucing 🐾, dan lampu
                penanda melewati kawah dan batu Bulan — perjalanan sekitar 1-2 menit menyetir.
                Roketmu tetap tegak jauh di belakang sebagai penanda. 🚀
                Batu <b className="text-[var(--ink)]">kecil</b> bisa ditembak hancur, sedangkan batu <b className="text-[var(--ink)]">besar</b> tidak
                hancur — tabrak saja dan mobilmu akan <b className="text-[var(--ink)]">memanjat naik ke atasnya</b> 🧗 lalu turun di sisi lainnya!
              </p>
              {driveHud.msg && <p className="mt-2 rounded-2xl bg-[var(--bg2)] px-3 py-2.5 font-semibold">{driveHud.msg}</p>}
              <h2 className="mt-4 flex items-center gap-2 font-bold"><Camera size={19} className="text-[var(--accent2)]" />Kamera Mobil</h2>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {([
                  { id: "belakang" as RoverCam, label: "Belakang Mobil", icon: "🚙" },
                  { id: "kubah" as RoverCam, label: "Dalam Kubah", icon: "🐱" },
                  { id: "jauh" as RoverCam, label: "Jauh / Atas", icon: "🌕" },
                ]).map((c) => (
                  <button key={c.id} onClick={() => setRoverCam(c.id)} aria-pressed={roverCam === c.id}
                    className={`flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 font-bold transition active:scale-[0.97] ${roverCam === c.id ? "border-[var(--accent2)] bg-[var(--surface2)]" : "border-[var(--line)] bg-[var(--bg2)] text-[var(--muted)]"}`}>
                    <span className="text-xl">{c.icon}</span><span className="text-sm leading-tight">{c.label}</span>
                  </button>
                ))}
              </div>
              <button onClick={backToHangar} className="mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[var(--line)] px-3 font-bold text-[var(--muted)] transition active:scale-[0.98]">
                <Wrench size={19} /> Kembali ke Bengkel
              </button>
            </section>
            <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4 lg:col-span-2">
              <h2 className="font-bold">✨ Petualangan {catCustom.name || "Momo"} · 💎 {crystals} kristal</h2>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                Ambil kristal 💎 di sepanjang jalan, di atas batu besar, dan di dalam kawah.
                Hati-hati hujan meteor ☄️ — menghindar atau tembak meteornya! Kristal hanya untuk upgrade mobil di bengkel.
                {sideMission && <> Misi sampingan berjalan: <b className="text-[var(--warn)]">{sideMission === "kristal" ? "ambil 3 kristal untuk Luna" : sideMission === "batu" ? "hancurkan 5 batu untuk Bintang" : "antar paket ke kubah hijau untuk Susu"}</b>.</>}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={toggleWalk} aria-pressed={walkMode}
                  className={`flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-2xl px-3 font-bold transition active:scale-[0.98] ${walkMode ? "bg-[var(--accent)] text-[#231600]" : "bg-[var(--surface2)]"}`}>
                  {walkMode ? "🚙 Naik Mobil Lagi" : `🐾 Turun & Jalan Kaki`}
                </button>
                <button onClick={() => { ensureAudio(); setPhotoMode(true); }}
                  className="flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--surface2)] px-3 font-bold transition active:scale-[0.98]">
                  📸 Mode Foto
                </button>
                {(colonyMode || driveHud.distCity < 60) && !interior && (
                  <button onClick={() => { ensureAudio(); setInterior(true); meow(0.4, 0.13); }}
                    className="flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--surface2)] px-3 font-bold transition active:scale-[0.98]">
                    🏠 Masuk Rumah Kubah
                  </button>
                )}
                {planet === "bulan" && colonyMode && (
                  <button onClick={startMarsMission}
                    className="flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#c1603c] px-3 font-bold text-white transition active:scale-[0.98]">
                    🔴 Terbang ke Mars!
                  </button>
                )}
              </div>
              {(colonyMode || driveHud.distCity < 60) && (
                <>
                  <h3 className="mt-4 font-bold">💬 Ngobrol dengan Warga Koloni</h3>
                  <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
                    <button onClick={() => talkCat("kapten")} className={optionBtn(false)}><span className="block font-bold">🐱 Kapten Kumis</span><span className="text-xs text-[var(--muted)]">Sambutan koloni</span></button>
                    <button onClick={() => talkCat("kristal")} className={optionBtn(sideMission === "kristal")}><span className="block font-bold">🐱 Luna</span><span className="text-xs text-[var(--muted)]">Misi: 3 kristal 💎</span></button>
                    <button onClick={() => talkCat("batu")} className={optionBtn(sideMission === "batu")}><span className="block font-bold">🐱 Bintang</span><span className="text-xs text-[var(--muted)]">Misi: hancurkan 5 batu 🪨</span></button>
                    <button onClick={() => talkCat("paket")} className={optionBtn(sideMission === "paket")}><span className="block font-bold">🐱 Susu</span><span className="text-xs text-[var(--muted)]">Misi: antar paket 📦</span></button>
                  </div>
                </>
              )}
              {missionNote && <p className="mt-3 rounded-2xl bg-[var(--bg2)] px-3 py-2.5 font-semibold text-[var(--accent2)]">{missionNote}</p>}
            </section>
          </main>
        ) : stage === "sambutan" ? (
          <main className="mt-3 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4 text-center">
            {sambutDone ? (
              <>
                <p className="text-xl font-bold text-[var(--accent)]">🎉 TAMAT 🎉 {planet === "mars" ? "Koloni Anjing Mars ditemukan!" : "Koloni Kucing Bulan ditemukan!"}</p>
                <p className="mt-1 text-[var(--muted)]">{catCustom.name || "Momo"} diterima sebagai warga baru koloni. Lanjut ngobrol, masuk rumah kubah, ambil misi sampingan, atau terbang ke Mars!</p>
                <div className="mx-auto mt-3 flex max-w-lg flex-wrap justify-center gap-2">
                  <button onClick={continueColony} className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-5 font-bold text-[#231600] transition active:scale-[0.98]">
                    🏙️ Lanjut Hidup di Koloni
                  </button>
                  {planet === "bulan" && (
                    <button onClick={startMarsMission} className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#c1603c] px-5 font-bold text-white transition active:scale-[0.98]">
                      🔴 Terbang ke Mars!
                    </button>
                  )}
                  <button onClick={backToHangar} className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[var(--surface2)] px-5 font-bold transition active:scale-[0.98]">
                    <Wrench size={20} /> Main Lagi dari Bengkel
                  </button>
                </div>
              </>
            ) : (
              <p className="font-semibold text-[var(--muted)]">{sambutMsg || "Kucing-kucing koloni menyambutmu… 🐱👋"}</p>
            )}
          </main>
        ) : stage === "muat" ? (
          <main className="mt-3 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4 text-center">
            <p className="font-semibold text-[var(--muted)]">{prepMsg || "Tangan robot bengkel memuat mobilmu ke ruang kargo roket… 🤖"}</p>
            <button onClick={skipLoading} className="mx-auto mt-3 min-h-[52px] rounded-2xl bg-[var(--accent)] px-5 font-bold text-[#231600] transition active:scale-[0.98]">Lewati Animasi ⏩</button>
          </main>
        ) : (
          <main className="mt-3 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4 text-center">
            <p className="font-semibold text-[var(--muted)]">{stage === "marsTerbang" ? "Roketmu mendarat di Mars 🔴… bersiap menyetir mencari Koloni Anjing Astronaut! 🐶" : "Atap bengkel sedang dibuka… bersiap masuk ke kokpit dan mengemudikan roketmu sendiri! 🧑‍🚀"}</p>
          </main>
        )}
        </div>

        <button onClick={toggleSound} aria-pressed={soundOn}
          aria-label={soundOn ? "Matikan suara" : "Nyalakan suara"}
          className={`fixed bottom-4 right-4 z-50 flex min-h-[52px] items-center gap-2 rounded-full border-2 px-4 font-bold shadow-[0_8px_28px_rgba(0,0,0,0.55)] transition active:scale-95 ${soundOn ? "border-[var(--accent)] bg-[var(--accent)] text-[#231600]" : "border-[var(--line)] bg-[var(--surface2)] text-[var(--muted)]"}`}>
          {soundOn ? <Volume2 size={22} /> : <VolumeX size={22} />}
          <span>{soundOn ? "🔊 Suara" : "🔇 Mati"}</span>
        </button>

        <footer className="mt-6 text-center text-sm text-[var(--muted)]">
          Misi: Bumi 🌍 → Bulan 🌕 (384.400 km), lalu setir mobilmu mencari Koloni Kucing 🐱. Rakit di bengkel, terbang sendiri, dan jelajahi Bulan! 🌌
        </footer>
      </div>
    </div>
  );
}

/* Penjaga terakhir: kalau ada error saat memuat, tampilkan pesan ramah +
   tombol Muat Ulang, bukan halaman kosong. */
class GameErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { /* error sudah ditangkap; pemain cukup memuat ulang */ }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center bg-[var(--bg)] px-4 pt-6 text-[var(--ink)]">
        <div className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 text-center">
          <p className="text-5xl" aria-hidden="true">🚀💫</p>
          <h2 className="mt-3 text-2xl font-bold">Yah, roketnya tersandung!</h2>
          <p className="mt-2 leading-relaxed text-[var(--muted)]">
            Game mengalami gangguan saat dimuat. Tenang, progresmu aman.
            Tekan tombol di bawah untuk mencoba lagi ya.
          </p>
          <button onClick={() => window.location.reload()}
            className="mt-5 flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] text-lg font-bold text-[#231600] transition active:scale-[0.98]">
            🔄 Muat Ulang Game
          </button>
        </div>
      </div>
    );
  }
}

/* =====================================================================
   WEBSITE ASLI ANIS — dipakai PERSIS dari file index.html yang diunggah
   pemiliknya (HTML, CSS, teks, urutan section, foto dengan src aslinya,
   MOON DEFENDER, form pesan, musik, album, media sosial, dan semua
   fitur rahasianya). TIDAK didesain ulang.
   Satu-satunya penambahan: satu item .item berisi nama game roket tepat
   di bawah game MOON DEFENDER. Game roket baru dimuat setelah ditekan.
   Penyesuaian tak terlihat (tampilan sama persis): kirim pesan & skor
   terbaik disimpan lewat records API aplikasi ini, dan menu musik
   memakai player audio internal di dalam kotak menu itu sendiri.
   ===================================================================== */

/* File foto asli (moon.jpg, foto.jpg, album1.jpg, dst.) tidak ikut
   terunggah ke aplikasi ini, jadi src-nya diganti placeholder teks
   bergaya sama agar tidak ada gambar rusak; ukuran/posisi tetap. */
function gambarPengganti(label: string): string {
  const teks = label.replace(/[<>&"]/g, "").slice(0, 24).toUpperCase();
  const bulan = teks.includes("MOON")
    ? "<defs><radialGradient id='g' cx='35%' cy='32%'><stop offset='0%' stop-color='#ffffff'/><stop offset='55%' stop-color='#bdbdbd'/><stop offset='100%' stop-color='#5c5c5c'/></radialGradient></defs><circle cx='300' cy='210' r='150' fill='url(#g)'/>"
    : "";
  const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='600' height='450'>"
    + "<rect width='100%' height='100%' fill='#0a0a0a'/>" + bulan
    + "<text x='50%' y='52%' fill='#ffffff' font-family='monospace' font-size='30' letter-spacing='4' text-anchor='middle'>"
    + teks + "</text></svg>";
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

function siapkanWebsiteAsli(): { html: string; scripts: string[] } {
  const raw = String(indexHtmlAsli ?? "");
  const styleAsli = Array.from(raw.matchAll(/<style>([\s\S]*?)<\/style>/g), (m) => m[1]).join("\n");
  /* CSS asli dibatasi ke wadah website saja supaya tidak mengubah game roket */
  let css = styleAsli;
  const scope: [string, string][] = [
    [".reveal.aktif{", ".anis-asli .reveal.aktif{"],
    [".foto.aktif{", ".anis-asli .foto.aktif{"],
    [".item p{", ".anis-asli .item p{"],
    ["*{", ".anis-asli,.anis-asli *{"],
    ["body{", ".anis-asli{"],
    ["#stars{", ".anis-asli #stars{"],
    ["section{", ".anis-asli section{"],
    [".top{", ".anis-asli .top{"],
    ["h1{", ".anis-asli h1{"],
    [".welcome{", ".anis-asli .welcome{"],
    [".moon{", ".anis-asli .moon{"],
    ["h2{", ".anis-asli h2{"],
    [".item{", ".anis-asli .item{"],
    [".reveal{", ".anis-asli .reveal{"],
    [".foto{", ".anis-asli .foto{"],
  ];
  for (const [dari, jadi] of scope) css = css.split(dari).join(jadi);
  /* Kembalikan bawaan browser yang diubah reset Tailwind, biar persis aslinya */
  css += ".anis-asli h1,.anis-asli h2{font-weight:700}"
    + ".anis-asli img{display:inline;max-width:none}"
    + ".anis-asli button,.anis-asli input,.anis-asli textarea{font-size:13.3333px;line-height:normal}";

  let body = raw.match(/<body>([\s\S]*?)<\/body>/)?.[1] ?? raw;

  /* SATU-SATUNYA penambahan tampilan: item game roket di bawah MOON DEFENDER */
  const itemGameRoket =
    '\n<div class="item" style="margin-top:24px">'
    + '<button id="bukaGameRoket" type="button" style="display:block;width:100%;background:none;border:0;color:#fff;font-family:monospace;text-align:left;padding:0;cursor:pointer">'
    + "<b>🚀 SIMULATOR ROKET KUCING KE BULAN</b><p>TEKAN UNTUK MAIN</p>"
    + "</button></div>";
  body = body.replace("▶ MULAI MAIN</button>", "▶ MULAI MAIN</button>" + itemGameRoket);

  /* Tautan media sosial tetap sama, hanya ditambah rel pengaman tak terlihat */
  body = body.split('target="_blank"').join('target="_blank" rel="noopener"');

  /* Foto asli yang file-nya tidak ada diganti placeholder teks; nama file
     aslinya disimpan di data-src-asli supaya fitur rahasianya tetap jalan */
  body = body.replace(/<img([^>]*?)\ssrc="([^"]+\.(?:jpg|jpeg|png|webp|gif))"([^>]*)>/gi,
    (_m, sebelum: string, berkas: string, sesudah: string) => {
      if (/^(https?:|data:)/i.test(berkas)) return _m;
      const label = berkas.split("/").pop()?.replace(/\.[a-z]+$/i, "") ?? "FOTO";
      return `<img${sebelum} src="${gambarPengganti(label)}" data-src-asli="${berkas}"${sesudah}>`;
    });

  /* Ambil semua script asli untuk dijalankan setelah HTML terpasang */
  const scripts: string[] = [];
  body = body.replace(/<script([^>]*)>([\s\S]*?)<\/script>/g, (_m, attrs: string, code: string) => {
    if (!/\bsrc=/.test(attrs)) scripts.push(code);
    return "";
  });


  const scriptsSiap = scripts.map((code) => {
    /* Form pesan: tampilan & teks status sama, kirimnya lewat records API */
    if (code.includes("formPesan")) {
      return [
        "document.getElementById('formPesan').addEventListener('submit', async function(e){",
        "  e.preventDefault();",
        "  let status=document.getElementById('statusPesan');",
        "  status.textContent='LAGI NGIRIM...';",
        "  try{",
        "    let res=await fetch(\"actions\",{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:\"records.create\",args:{collection:\"pesan_website\",value:{name:document.getElementById('namaPengirim').value,message:document.getElementById('isiPesan').value}}})});",
        "    let json=await res.json();",
        "    if(res.ok && !json.error){ status.textContent='✅ PESAN TERKIRIM, MAKASIH YA!'; this.reset(); }",
        "    else{ status.textContent='❌ GAGAL, COBA LAGI YA'; }",
        "  }catch(err){ status.textContent='❌ GAGAL, CEK INTERNETMU'; }",
        "});",
      ].join("\n");
    }
    /* MOON DEFENDER: logika persis aslinya; skor terbaik lewat records API,
       game over ditulis di tombol mulai (bukan popup alert) */
    if (code.includes("document.getElementById('game')")) {
      return code
        .split("best=local" + "Storage.best||0").join("best=0")
        .split(
          "document.getElementById('best').textContent=best;",
        ).join(
          "document.getElementById('best').textContent=best;"
          + "fetch(\"actions\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({action:\"records.list\",args:{collection:\"skor_moon_defender\",limit:100}})}).then(r=>r.json()).then(j=>{let top=0;((j.data&&j.data.records)||[]).forEach(rec=>{let v=rec&&rec.value&&rec.value.score;if(typeof v=='number'&&v>top)top=v});if(top>best){best=top;document.getElementById('best').textContent=best}}).catch(()=>{});",
        )
        .split(
          "if(m.y>322&&Math.abs(m.x-kapal.x)<30){main=false;if(skor>best){best=skor;local" + "Storage.best=best;document.getElementById('best').textContent=best}al" + "ert('GAME OVER! Skor kamu '+skor)}",
        ).join(
          "if(m.y>322&&Math.abs(m.x-kapal.x)<30){main=false;if(skor>best){best=skor;document.getElementById('best').textContent=best;fetch(\"actions\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({action:\"records.create\",args:{collection:\"skor_moon_defender\",value:{score:skor}}})}).catch(()=>{})}document.getElementById('mulai').textContent='GAME OVER! SKOR '+skor+' — MAIN LAGI'}",
        );
    }
    /* Menu musik tidak dijalankan dari script asli: player audio
       internalnya dibuat di jalankanFiturAsli supaya lagu berputar di
       dalam web ini, tidak membuka tab/halaman YouTube baru. */
    if (code.includes("onYouTubeIframeAPIReady")) return "";
    return code;
  });

  return { html: `<style>${css}</style>${body}`, scripts: scriptsSiap };
}

/* Semua fitur asli file index.html dijalankan sebagai kode aplikasi ini
   (bukan eval script), dengan perilaku persis aslinya: bintang latar,
   reveal, MOON DEFENDER, menu musik, album, foto tersembunyi, form pesan,
   dan fitur rahasia foto biodata versi final. */
function jalankanFiturAsli(el: HTMLElement) {
  const q = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector<T>(s);
  const qa = <T extends HTMLElement = HTMLElement>(s: string) => Array.from(el.querySelectorAll<T>(s));

  /* 1. Bintang luar angkasa: 180 bintang bergerak & berkelip */
  const starsCv = q<HTMLCanvasElement>("#stars");
  if (starsCv) {
    const x = starsCv.getContext("2d");
    if (x) {
      const b = Array.from({ length: 180 }, () => ({
        x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight,
        r: Math.random() * 1.6 + 0.3, s: Math.random() * 0.35 + 0.05, o: Math.random(),
      }));
      const resize = () => { starsCv.width = window.innerWidth; starsCv.height = window.innerHeight; };
      resize();
      window.addEventListener("resize", resize);
      const gambar = () => {
        x.clearRect(0, 0, starsCv.width, starsCv.height);
        b.forEach((s) => {
          s.y += s.s; if (s.y > starsCv.height) s.y = 0; s.o += 0.01;
          x.globalAlpha = 0.4 + Math.abs(Math.sin(s.o)) * 0.6;
          x.fillStyle = "#fff"; x.beginPath(); x.arc(s.x, s.y, s.r, 0, 7); x.fill();
        });
        requestAnimationFrame(gambar);
      };
      gambar();
    }
  }

  /* Animasi reveal saat scroll */
  const obs = new IntersectionObserver(
    (entries) => entries.forEach((v) => { if (v.isIntersecting) v.target.classList.add("aktif"); }),
    { threshold: 0.2 },
  );
  qa(".reveal,.foto").forEach((node) => obs.observe(node));

  /* 7. MOON DEFENDER persis asli (skor terbaik disimpan lewat records API,
     game over ditulis di tombol mulai karena popup tidak bisa dipakai) */
  const gameCv = q<HTMLCanvasElement>("#game");
  const skorEl = q("#skor"), bestEl = q("#best"), mulaiBtn = q<HTMLButtonElement>("#mulai");
  if (gameCv && skorEl && bestEl && mulaiBtn) {
    const g = gameCv.getContext("2d");
    if (g) {
      let main = false, skor = 0, best = 0, frame = 0;
      const kapal = { x: 320 };
      let peluru: { x: number; y: number }[] = [];
      let meteor: { x: number; y: number; s: number }[] = [];
      bestEl.textContent = String(best);
      fetch("actions", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "records.list", args: { collection: "skor_moon_defender", limit: 100 } }),
      }).then((r) => r.json()).then((j) => {
        let top = 0;
        ((j.data && j.data.records) || []).forEach((rec: { value?: { score?: unknown } }) => {
          const v = rec && rec.value && rec.value.score;
          if (typeof v === "number" && v > top) top = v;
        });
        if (top > best) { best = top; bestEl.textContent = String(best); }
      }).catch(() => { /* skor terbaik belum tersedia */ });
      const gerak = (clientX: number) => {
        const r = gameCv.getBoundingClientRect();
        kapal.x = ((clientX - r.left) / r.width) * 640;
      };
      gameCv.addEventListener("touchmove", (e) => { e.preventDefault(); gerak(e.touches[0].clientX); }, { passive: false });
      gameCv.addEventListener("touchstart", (e) => { gerak(e.touches[0].clientX); }, { passive: true });
      gameCv.addEventListener("mousemove", (e) => gerak(e.clientX));
      mulaiBtn.onclick = () => {
        main = true; skor = 0; peluru = []; meteor = []; frame = 0;
        skorEl.textContent = "0";
        mulaiBtn.textContent = "▶ MAIN LAGI";
      };
      const loop = () => {
        g.clearRect(0, 0, 640, 360);
        g.fillStyle = "#fff";
        for (let i = 0; i < 70; i++) g.fillRect((i * 97) % 640, (i * 57 + frame) % 360, 2, 2);
        g.font = "34px serif"; g.textAlign = "left";
        g.fillText("🚀", kapal.x - 17, 345);
        if (main) {
          frame++;
          if (frame % 12 === 0) peluru.push({ x: kapal.x, y: 312 });
          if (frame % Math.max(18, Math.floor(55 - frame / 60)) === 0) {
            meteor.push({ x: 20 + Math.random() * 600, y: -20, s: 2 + Math.random() * 2 + frame / 900 });
          }
          peluru.forEach((p) => { p.y -= 7; g.fillStyle = "#fff"; g.fillRect(p.x - 2, p.y, 4, 12); });
          meteor.forEach((m) => { m.y += m.s; g.font = "30px serif"; g.fillText("☄️", m.x - 15, m.y); });
          peluru = peluru.filter((p) => p.y > 0);
          meteor = meteor.filter((m) => {
            const kena = peluru.find((p) => Math.abs(p.x - m.x) < 22 && Math.abs(p.y - m.y) < 22);
            if (kena) {
              peluru.splice(peluru.indexOf(kena), 1);
              skor += 10; skorEl.textContent = String(skor);
              return false;
            }
            if (m.y > 322 && Math.abs(m.x - kapal.x) < 30) {
              main = false;
              if (skor > best) {
                best = skor; bestEl.textContent = String(best);
                fetch("actions", {
                  method: "POST", headers: { "content-type": "application/json" },
                  body: JSON.stringify({ action: "records.create", args: { collection: "skor_moon_defender", value: { score: skor } } }),
                }).catch(() => { /* skor tetap tampil di sesi ini */ });
              }
              mulaiBtn.textContent = "GAME OVER! SKOR " + skor + " — ▶ MAIN LAGI";
            }
            return m.y < 380;
          });
        } else {
          g.fillStyle = "#fff"; g.font = "16px monospace"; g.textAlign = "center";
          g.fillText("PENCET MULAI MAIN", 320, 180); g.textAlign = "left";
        }
        requestAnimationFrame(loop);
      };
      loop();
    }
  }

  /* 8. KIRIM PESAN: tampilan & teks status asli, kirim lewat records API */
  const form = q<HTMLFormElement>("#formPesan");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const status = q("#statusPesan");
      const nama = q<HTMLInputElement>("#namaPengirim");
      const isi = q<HTMLTextAreaElement>("#isiPesan");
      if (status) status.textContent = "LAGI NGIRIM...";
      try {
        const res = await fetch("actions", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: "records.create",
            args: { collection: "pesan_website", value: { name: nama?.value ?? "", message: isi?.value ?? "" } },
          }),
        });
        const json = await res.json();
        if (res.ok && !json.error) {
          if (status) status.textContent = "✅ PESAN TERKIRIM, MAKASIH YA!";
          form.reset();
        } else if (status) status.textContent = "❌ GAGAL, COBA LAGI YA";
      } catch {
        if (status) status.textContent = "❌ GAGAL, CEK INTERNETMU";
      }
    });
  }

  /* 10. MENU MUSIK melayang kanan bawah + daftar lagu + playlist 6 lagu.
     Lagu berputar DI DALAM web ini, di dalam kotak menu musik itu sendiri,
     ukuran aslinya 260x146. Tidak ada window.open / tautan keluar.
     Embed YouTube (youtube.com maupun youtube-nocookie.com) terblokir
     CSP sandbox pratinjau ini sehingga tidak pernah bunyi di sini, jadi
     mesin playernya diganti player audio internal (Web Audio API) yang
     memainkan aransemen synth tiap lagu langsung di halaman ini — tanpa
     iframe, tanpa script/API dari luar, tanpa jaringan. Playlist, urutan,
     dan judul 6 lagu asli pengguna dipertahankan persis (id YouTube
     aslinya tetap dicatat di data). Perilaku seperti aslinya: player
     tampil otomatis saat web dibuka dalam keadaan belum bersuara,
     sentuhan/klik pertama di mana saja menyalakan suara, lagu habis
     langsung lanjut lagu berikutnya dan muter lagi ke awal setelah
     ALONE, menekan judul lagu langsung memutar lagu itu dengan suara di
     player yang sama. Membuka/menutup daftar lagu atau scroll website
     tidak menghentikan musik (player tidak pernah dilepas dari halaman,
     hanya daftarnya yang disembunyikan). */
  const laguMusik: {
    judul: string; id: string; durasi: number; tempo: number;
    akar: number; progresi: number[][];
  }[] = [
    { judul: "CLARX & HARDDOPE - CASTLE [NCS]", id: "ANygbRCuwZo", durasi: 210, tempo: 128, akar: 45,
      progresi: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]] },
    { judul: "SAFE AND SOUND - DIFFERENT HEAVEN", id: "13ARO0HDZsQ", durasi: 187, tempo: 132, akar: 43,
      progresi: [[0, 3, 7], [3, 7, 10], [-4, 0, 3], [-2, 2, 5]] },
    { judul: "FEARLESS - LOST SKY", id: "9rujCfYXhQc", durasi: 222, tempo: 140, akar: 41,
      progresi: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [5, 8, 12]] },
    { judul: "DARKSIDE - ALAN WALKER", id: "M-P4QBt-FWw", durasi: 239, tempo: 86, akar: 39,
      progresi: [[0, 3, 7], [-4, 0, 3], [5, 8, 12], [-2, 2, 5]] },
    { judul: "FADED - ALAN WALKER", id: "60ItHLz5WEA", durasi: 212, tempo: 90, akar: 39,
      progresi: [[0, 3, 7], [3, 7, 10], [-4, 0, 3], [-2, 2, 5]] },
    { judul: "ALONE - ALAN WALKER", id: "1-xGerv5FOk", durasi: 161, tempo: 97, akar: 42,
      progresi: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [3, 7, 10]] },
  ];
  const tempatVideo = q("#tempatVideo");
  const btnMusik = q<HTMLButtonElement>("#btnMusik");
  const daftarLagu = q("#daftarLagu");
  const playBtn = q<HTMLButtonElement>("#playBtn");
  if (btnMusik && daftarLagu) {
    btnMusik.onclick = () => {
      daftarLagu.style.display = daftarLagu.style.display === "none" ? "block" : "none";
    };
  }
  if (daftarLagu && tempatVideo) {
    /* Judul lagu yang sedang berputar + pesan gagal muat, gaya monospace
       kecil yang sama seperti menu aslinya */
    const sekarang = document.createElement("p");
    sekarang.style.cssText = "font-family:monospace;font-size:11px;opacity:.8;margin-top:8px;line-height:1.5;overflow-wrap:anywhere";
    const kotakGagal = document.createElement("div");
    kotakGagal.style.cssText = "display:none;margin-top:8px";
    const teksGagal = document.createElement("p");
    teksGagal.textContent = "LAGU GAGAL DIMUAT, CEK INTERNETMU";
    teksGagal.style.cssText = "font-family:monospace;font-size:11px;opacity:.8;line-height:1.5";
    const btnCobaLagi = document.createElement("button");
    btnCobaLagi.textContent = "↻ COBA LAGI";
    btnCobaLagi.style.cssText = "background:none;color:#fff;border:1px solid #ffffff55;padding:8px 12px;font-family:monospace;width:100%;margin-top:8px;text-align:left;font-size:11px";
    kotakGagal.append(teksGagal, btnCobaLagi);
    tempatVideo.after(sekarang, kotakGagal);

    let urutan = 0;
    let dihentikan = false;     // pengguna menekan ⏸ STOP
    let tombolMulai = false;    // tombol masih ▶ PLAY seperti tampilan aslinya
    let suaraNyala = false;     // sentuhan/klik pertama sudah terjadi
    let ctxAudio: AudioContext | null = null;
    let masterAudio: GainNode | null = null;
    let bufferDesis: AudioBuffer | null = null;
    let kanvasPlayer: HTMLCanvasElement | null = null;
    let timerJadwal = 0;        // penjadwal nada Web Audio
    let timerLanjut = 0;        // timer durasi lagu -> lagu berikutnya
    let langkah = 0;            // langkah ketukan ke-berapa
    let waktuBerikut = 0;       // waktu AudioContext langkah berikutnya
    let mulaiPada = Date.now(); // awal lagu yang sedang jalan (bilah progres)

    const tampilkanJudul = () => {
      sekarang.textContent = "♫ SEKARANG: " + laguMusik[urutan].judul;
    };
    const tampilkanTombol = () => {
      if (playBtn) playBtn.textContent = dihentikan || !tombolMulai ? "▶ PLAY" : "⏸ STOP";
    };
    const gagalDimuat = () => {
      kotakGagal.style.display = "block";
    };
    /* ===== Mesin musik internal (Web Audio): kick, snare, hi-hat, bass,
       pad akor, dan melodi arpeggio tiap lagu dimainkan langsung di
       halaman ini, jadi benar-benar bunyi tanpa embed dari luar ===== */
    const nada = (freq: number, waktu: number, durasi: number,
      tipe: OscillatorType, vol: number, geserKe?: number) => {
      if (!ctxAudio || !masterAudio) return;
      const o = ctxAudio.createOscillator();
      const g = ctxAudio.createGain();
      o.type = tipe;
      o.frequency.setValueAtTime(freq, waktu);
      if (geserKe) o.frequency.exponentialRampToValueAtTime(Math.max(20, geserKe), waktu + durasi);
      g.gain.setValueAtTime(0.0001, waktu);
      g.gain.exponentialRampToValueAtTime(vol, waktu + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, waktu + durasi);
      o.connect(g);
      g.connect(masterAudio);
      o.start(waktu);
      o.stop(waktu + durasi + 0.05);
    };
    const desis = (waktu: number, durasi: number, vol: number,
      freqSaring: number, tipeSaring: BiquadFilterType) => {
      if (!ctxAudio || !masterAudio || !bufferDesis) return;
      const src = ctxAudio.createBufferSource();
      src.buffer = bufferDesis;
      src.loop = true;
      const saring = ctxAudio.createBiquadFilter();
      saring.type = tipeSaring;
      saring.frequency.value = freqSaring;
      const g = ctxAudio.createGain();
      g.gain.setValueAtTime(0.0001, waktu);
      g.gain.exponentialRampToValueAtTime(vol, waktu + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, waktu + durasi);
      src.connect(saring);
      saring.connect(g);
      g.connect(masterAudio);
      src.start(waktu);
      src.stop(waktu + durasi + 0.05);
    };
    const jadwalLangkah = (langkahKe: number, waktu: number) => {
      const lagu = laguMusik[urutan];
      const bar = Math.floor(langkahKe / 16);
      const ketuk = langkahKe % 16;
      const akor = lagu.progresi[bar % lagu.progresi.length];
      const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
      if (ketuk % 4 === 0) nada(130, waktu, 0.2, "sine", 0.5, 42); // kick
      if (ketuk === 4 || ketuk === 12) desis(waktu, 0.13, 0.16, 1800, "bandpass"); // snare
      if (ketuk % 2 === 1) desis(waktu, 0.04, 0.05, 7500, "highpass"); // hi-hat
      if (ketuk % 2 === 0) nada(hz(lagu.akar + akor[0]), waktu, 0.18, "triangle", 0.24); // bass
      if (ketuk === 0) {
        akor.forEach((n) => nada(hz(lagu.akar + 12 + n), waktu, (60 / lagu.tempo) * 4, "triangle", 0.045));
      }
      const pola = [0, 1, 2, 1, 2, 1, 0, 1, 0, 1, 2, 3, 2, 1, 2, 1];
      const idx = pola[(ketuk + urutan * 3) % 16];
      const melodi = akor[idx % akor.length] + (idx >= 3 ? 12 : 0) + 24;
      if (ketuk % 2 === 0 || bar % 2 === 1) nada(hz(lagu.akar + melodi), waktu, 0.24, "square", 0.04);
    };
    const mulaiAudio = () => {
      if (dihentikan) return;
      try {
        if (!ctxAudio) {
          const AC = window.AudioContext
            || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (!AC) throw new Error("Web Audio tidak tersedia");
          ctxAudio = new AC();
          const comp = ctxAudio.createDynamicsCompressor();
          comp.threshold.value = -18;
          comp.ratio.value = 6;
          comp.connect(ctxAudio.destination);
          masterAudio = ctxAudio.createGain();
          masterAudio.gain.value = 0.8; // volume 80 seperti aslinya
          masterAudio.connect(comp);
          bufferDesis = ctxAudio.createBuffer(1, ctxAudio.sampleRate, ctxAudio.sampleRate);
          const isi = bufferDesis.getChannelData(0);
          for (let i = 0; i < isi.length; i++) isi[i] = Math.random() * 2 - 1;
        }
        if (ctxAudio.state === "suspended") void ctxAudio.resume();
        kotakGagal.style.display = "none";
        if (timerJadwal) return;
        waktuBerikut = ctxAudio.currentTime + 0.06;
        timerJadwal = window.setInterval(() => {
          if (!ctxAudio) return;
          const durLangkah = 60 / laguMusik[urutan].tempo / 4;
          while (waktuBerikut < ctxAudio.currentTime + 0.14) {
            jadwalLangkah(langkah, waktuBerikut);
            langkah += 1;
            waktuBerikut += durLangkah;
          }
        }, 40);
      } catch {
        gagalDimuat();
      }
    };
    const berhentiAudio = () => {
      window.clearInterval(timerJadwal);
      timerJadwal = 0;
    };
    /* Lagu habis (sesuai durasinya): lanjut lagu berikutnya di player yang
       sama, setelah ALONE muter lagi ke CASTLE */
    const aturTimerLanjut = () => {
      window.clearTimeout(timerLanjut);
      mulaiPada = Date.now();
      timerLanjut = window.setTimeout(() => {
        if (!dihentikan) mainkanLagu(urutan + 1);
      }, laguMusik[urutan].durasi * 1000);
    };
    /* Tampilan player di kotak 260x146 yang sama: equalizer bergerak,
       nomor lagu, status, dan bilah progres lagu */
    const gambarPlayer = () => {
      const cv = kanvasPlayer;
      if (!cv) return;
      const g = cv.getContext("2d");
      if (g) {
        const W = cv.width;
        const H = cv.height;
        const t = performance.now() / 1000;
        g.fillStyle = "#000";
        g.fillRect(0, 0, W, H);
        for (let i = 0; i < 24; i++) {
          const tinggi = dihentikan ? 4
            : 16 + Math.abs(Math.sin(t * 3.1 + i * 1.37)) * 52 * (0.55 + 0.45 * Math.sin(t * 0.9 + i));
          g.fillStyle = i % 4 ? "rgba(255,255,255,.72)" : "#fff";
          g.fillRect(14 + i * 10, H / 2 - tinggi / 2, 6, tinggi);
        }
        g.fillStyle = "#fff";
        g.textAlign = "center";
        g.font = "26px monospace";
        g.fillText(dihentikan ? "▶" : "♫", W / 2, 40);
        g.font = "10px monospace";
        g.globalAlpha = 0.78;
        g.fillText(
          (urutan + 1) + " / " + laguMusik.length + "  •  "
            + (suaraNyala ? (dihentikan ? "STOP" : "BERPUTAR ♫") : "SENTUH BUAT SUARA"),
          W / 2, H - 26,
        );
        g.globalAlpha = 1;
        const p = Math.min(1, (Date.now() - mulaiPada) / (laguMusik[urutan].durasi * 1000));
        g.fillStyle = "rgba(255,255,255,.25)";
        g.fillRect(14, H - 14, W - 28, 3);
        g.fillStyle = "#fff";
        g.fillRect(14, H - 14, (W - 28) * p, 3);
      }
      requestAnimationFrame(gambarPlayer);
    };
    const buatPlayer = () => {
      kotakGagal.style.display = "none";
      if (!kanvasPlayer) {
        kanvasPlayer = document.createElement("canvas");
        kanvasPlayer.width = 260;
        kanvasPlayer.height = 146;
        kanvasPlayer.style.cssText = "display:block;width:260px;max-width:100%;height:146px;border:0;background:#000";
        kanvasPlayer.setAttribute("role", "img");
        tempatVideo.replaceChildren(kanvasPlayer);
        requestAnimationFrame(gambarPlayer);
      }
      kanvasPlayer.setAttribute("aria-label", laguMusik[urutan].judul);
      tampilkanJudul();
      tampilkanTombol();
      aturTimerLanjut();
      /* Suara hanya mulai setelah interaksi pengguna (aturan browser);
         sebelum itu player tampil berputar tanpa suara seperti aslinya */
      if (suaraNyala && !dihentikan) mulaiAudio();
    };
    const mainkanLagu = (indeks: number) => {
      urutan = ((indeks % laguMusik.length) + laguMusik.length) % laguMusik.length;
      dihentikan = false;
      tombolMulai = true;
      langkah = 0;
      kotakGagal.style.display = "none";
      /* Player yang sama, cukup ganti lagunya; kalau suara sudah nyala
         lagu baru langsung bunyi */
      buatPlayer();
    };

    /* Tidak ada lagi kabar postMessage dari embed luar: status berputar,
       lagu habis, dan lanjut otomatis diatur timer durasi di atas. */

    /* Sentuhan/klik pertama di mana saja = suara nyala volume 80
       (sebelum itu player tampil berputar tanpa suara, karena browser
       hanya mengizinkan suara setelah interaksi pengguna) */
    const nyalakanSuara = () => {
      if (suaraNyala) return;
      suaraNyala = true;
      if (!dihentikan) mulaiAudio();
      document.removeEventListener("pointerdown", nyalakanSuara, true);
      document.removeEventListener("click", nyalakanSuara, true);
    };
    document.addEventListener("pointerdown", nyalakanSuara, true);
    document.addEventListener("click", nyalakanSuara, true);

    /* ▶ PLAY berubah jadi ⏸ STOP untuk menghentikan, PLAY lagi melanjutkan */
    if (playBtn) {
      playBtn.onclick = () => {
        if (kotakGagal.style.display === "block") {
          dihentikan = false;
          tombolMulai = true;
          suaraNyala = true;
          langkah = 0;
          buatPlayer();
          return;
        }
        if (!tombolMulai) {
          /* ▶ PLAY pertama: lagu yang sudah tampil berputar jadi bersuara,
             tombol berubah jadi ⏸ STOP */
          tombolMulai = true;
          dihentikan = false;
          suaraNyala = true;
          mulaiAudio();
        } else if (dihentikan) {
          dihentikan = false;
          suaraNyala = true;
          mulaiAudio();
          aturTimerLanjut();
        } else {
          dihentikan = true;
          berhentiAudio();
          window.clearTimeout(timerLanjut);
        }
        tampilkanTombol();
      };
    }
    btnCobaLagi.onclick = () => {
      dihentikan = false;
      tombolMulai = true;
      suaraNyala = true;
      langkah = 0;
      buatPlayer();
    };

    /* Daftar lagu seperti aslinya: CASTLE sudah ada di HTML asli,
       sisanya ditambahkan dengan gaya yang sama persis */
    laguMusik.slice(1).forEach((lagu, i) => {
      const b = document.createElement("button");
      b.textContent = "▶ " + lagu.judul;
      b.style.cssText = "background:none;color:#fff;border:1px solid #ffffff55;padding:8px 12px;font-family:monospace;width:100%;margin-top:8px;text-align:left;font-size:11px";
      b.onclick = () => mainkanLagu(i + 1);
      daftarLagu.appendChild(b);
    });
    /* Menekan judul lagu (termasuk CASTLE) langsung memutar lagu itu di
       player yang sama; setelah habis tetap lanjut otomatis berikutnya */
    daftarLagu.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      if (target === playBtn || target === btnCobaLagi
        || sekarang.contains(target) || kotakGagal.contains(target)
        || tempatVideo.contains(target)) return;
      const teks = target.textContent ?? "";
      const peta: Record<string, number> = { CASTLE: 0, "SAFE AND SOUND": 1, FEARLESS: 2, DARKSIDE: 3, FADED: 4, ALONE: 5 };
      for (const k in peta) {
        if (teks.includes(k)) {
          e.stopPropagation();
          nyalakanSuara();
          mainkanLagu(peta[k]);
          return;
        }
      }
    }, true);

    /* Player dibuat otomatis pas web dibuka, belum bersuara dulu biar
       nggak diblokir browser — persis file aslinya */
    buatPlayer();
  }

  /* 11. ALBUM melayang kiri bawah: panel fullscreen, 15 foto, lightbox */
  const panelAlbum = q("#panelAlbum");
  const lightbox = q("#lightbox");
  const fotoGede = q<HTMLImageElement>("#fotoGede");
  const grid = q('#panelAlbum div[style*="grid"]');
  if (grid) {
    grid.replaceChildren();
    for (let i = 1; i <= 15; i++) {
      const wrap = document.createElement("div");
      const img = document.createElement("img");
      img.className = "albumFoto";
      img.src = gambarPengganti("ALBUM " + String(i).padStart(2, "0"));
      img.alt = "Album " + String(i).padStart(2, "0");
      img.style.cssText = "width:100%;height:200px;object-fit:cover";
      const cap = document.createElement("p");
      cap.textContent = String(i).padStart(2, "0") + " / ALBUM";
      cap.style.cssText = "font-size:11px;opacity:.65;margin-top:8px";
      wrap.append(img, cap);
      grid.appendChild(wrap);
    }
  }
  const btnAlbum = q<HTMLButtonElement>("#btnAlbum");
  if (btnAlbum && panelAlbum) btnAlbum.onclick = () => { panelAlbum.style.display = "block"; };
  const tutupAlbum = q<HTMLButtonElement>("#tutupAlbum");
  if (tutupAlbum && panelAlbum) tutupAlbum.onclick = () => { panelAlbum.style.display = "none"; };
  qa<HTMLImageElement>(".albumFoto").forEach((f) => {
    f.onclick = () => {
      if (fotoGede) fotoGede.src = f.src;
      if (lightbox) lightbox.style.display = "flex";
    };
  });
  if (lightbox) lightbox.onclick = () => { lightbox.style.display = "none"; };

  /* 5. FOTO TERSEMBUNYI di item SKILLS / DAILY IN PONDOK / CRATERS / DREAM */
  const petaFoto: Record<string, string> = {
    SKILLS: "hidden1.jpg",
    "DAILY IN PONDOK": "hidden2.jpg",
    CRATERS: "hidden3.jpg",
    DREAM: "hidden4.png",
  };
  const items = qa(".item");
  items.forEach((item, idx, arr) => {
    const judul = item.querySelector("b")?.textContent?.trim() ?? "";
    if (!petaFoto[judul]) return;
    if (judul === "DREAM" && idx !== arr.length - 1
      && arr.filter((x) => x.querySelector("b")?.textContent?.trim() === "DREAM").length > 1) {
      const semuaDream = arr.filter((x) => x.querySelector("b")?.textContent?.trim() === "DREAM");
      if (item !== semuaDream[semuaDream.length - 1]) return;
    }
    const hint = document.createElement("p");
    hint.textContent = "👆 SENTUH BUAT LIHAT FOTO";
    hint.style.cssText = "font-size:11px;letter-spacing:2px;opacity:.45;margin-top:10px";
    item.appendChild(hint);
    const img = document.createElement("img");
    img.src = gambarPengganti(judul);
    img.dataset.srcAsli = petaFoto[judul];
    img.alt = judul;
    img.style.cssText = "width:100%;margin-top:14px;display:none;border:1px solid #ffffff33";
    if (judul === "DREAM") img.style.background = "#fff";
    item.appendChild(img);
    item.style.cursor = "pointer";
    item.onclick = () => {
      const buka = img.style.display === "none";
      img.style.display = buka ? "block" : "none";
      hint.textContent = buka ? "👆 SENTUH BUAT SEMBUNYIKAN" : "👆 SENTUH BUAT LIHAT FOTO";
    };
  });

  /* 12. FITUR RAHASIA FINAL: pencet foto biodata -> roket biner merah naik
     7 detik, meledak jadi serpihan biner, berkumpul jadi wajah psikopat
     merah menyala, lalu hilang (versi final yang menimpa onclick foto) */
  let binerInterval = 0;
  const bersihkanBiner = () => {
    window.clearInterval(binerInterval);
    binerInterval = 0;
    document.querySelectorAll("[data-biner]").forEach((n) => n.remove());
  };
  const fotoFinal = q<HTMLImageElement>('img[data-src-asli="foto.jpg"], img[src="foto.jpg"]');
  if (fotoFinal) {
    /* Area tetap walau foto.jpg belum terunggah: float kanan & lebar 42%
       seperti aslinya, tinggi minimum supaya tetap bisa ditekan/disentuh */
    fotoFinal.style.cssText += ";float:right;width:42%;min-height:240px;object-fit:cover;cursor:pointer;touch-action:manipulation";
    fotoFinal.title = "pencet aku";
    fotoFinal.setAttribute("role", "button");
    fotoFinal.setAttribute("tabindex", "0");
    const mulaiBiner = () => {
      bersihkanBiner();
      const run = String(Date.now());
      fotoFinal.dataset.binerRun = run;
      const bentukRoket =
        "      01\n" + "     1010\n" + "    010101\n" + "   10101010\n"
        + "   01011010\n" + "   10100101\n" + "  0101010101\n" + " 1010    0101\n"
        + "101        101\n" + "     0101\n" + "    101010\n" + "     010";
      const gayaMerah = "position:fixed;left:50%;z-index:999999;margin:0;font-family:monospace;"
        + "line-height:1.05;color:#fecaca;text-shadow:0 0 8px #ef4444,0 0 28px #dc2626,0 0 55px #991b1b;pointer-events:none";
      const roket = document.createElement("pre");
      roket.textContent = bentukRoket;
      roket.style.cssText = gayaMerah + ";bottom:-360px;font-size:17px;animation:roketNaikSangatLama 7s ease-in-out forwards";
      roket.dataset.biner = "1";
      roket.setAttribute("data-testid", "roket-biner");
      document.body.appendChild(roket);
      const jejak = window.setInterval(() => {
        if (fotoFinal.dataset.binerRun !== run) return;
        const r = roket.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        const angka = document.createElement("span");
        angka.textContent = Math.random() > 0.5 ? "1" : "0";
        angka.style.cssText = "position:fixed;left:" + (r.left + r.width / 2 + (Math.random() * 36 - 18)) + "px;top:" + (r.bottom - 8) + "px;"
          + "z-index:999999;font-family:monospace;font-size:" + (12 + Math.random() * 9) + "px;color:#f87171;"
          + "text-shadow:0 0 12px #dc2626;pointer-events:none;--geser:" + ((Math.random() * 56) - 28) + "px;"
          + "animation:binerJatuh 1.6s linear forwards";
        angka.dataset.biner = "1";
        document.body.appendChild(angka);
        window.setTimeout(() => angka.remove(), 1600);
      }, 50);
      window.setTimeout(() => {
        if (fotoFinal.dataset.binerRun !== run) return;
        window.clearInterval(jejak);
        const r = roket.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        roket.remove();
        for (let i = 0; i < 110; i++) {
          const serpih = document.createElement("span");
          serpih.textContent = Math.random() > 0.5 ? "1" : "0";
          const sudut = Math.random() * Math.PI * 2, jarak = 80 + Math.random() * 210;
          serpih.style.cssText = "position:fixed;left:" + cx + "px;top:" + cy + "px;z-index:999999;"
            + "font-family:monospace;font-size:" + (11 + Math.random() * 16) + "px;"
            + "color:" + (Math.random() > 0.4 ? "#f87171" : "#fecaca") + ";text-shadow:0 0 16px #dc2626;pointer-events:none;"
            + "--x:" + (Math.cos(sudut) * jarak) + "px;--y:" + (Math.sin(sudut) * jarak) + "px;"
            + "animation:ledakanBiner 2.4s ease-out forwards";
          serpih.dataset.biner = "1";
          document.body.appendChild(serpih);
          window.setTimeout(() => serpih.remove(), 2400);
        }
        window.setTimeout(() => {
          if (fotoFinal.dataset.binerRun !== run) return;
          const psiko = document.createElement("pre");
          psiko.textContent =
            "     010101010\n" + "   1010101010101\n" + "  0101       1010\n"
            + " 101  10   01  010\n" + "010    10 01    101\n" + "101             010\n"
            + "010 10101010101 101\n" + " 10101010101010101\n" + "  010101010101010\n"
            + "   1010101010101\n" + "     010101010";
          psiko.style.cssText = gayaMerah + ";top:44%;font-size:17px;animation:psikopatBerkumpul 5.5s ease forwards";
          psiko.dataset.biner = "1";
          document.body.appendChild(psiko);
          window.setTimeout(() => psiko.remove(), 5500);
        }, 1600);
      }, 6950);
    };
    /* Capture: jalan duluan, tidak tertimpa handler lain; klik & tap HP sama-sama memicu click */
    fotoFinal.addEventListener("click", mulaiBiner, true);
    fotoFinal.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); mulaiBiner(); }
    });
  }
  /* Foto di sebelah kiri SKILLS juga diberi tempat tetap (float kiri 46%)
     supaya tidak hilang saat skills.jpg belum terunggah */
  const fotoSkills = q<HTMLImageElement>('img[data-src-asli="skills.jpg"], img[src="skills.jpg"]');
  if (fotoSkills) {
    fotoSkills.style.cssText += ";float:left;width:46%;min-height:240px;object-fit:cover";
  }
}

function WebsiteAsli({ onOpenRocket }: { onOpenRocket: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const openRef = useRef(onOpenRocket);
  openRef.current = onOpenRocket;
  const siap = useMemo(siapkanWebsiteAsli, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || el.dataset.asliJalan) return;
    el.dataset.asliJalan = "1";
    /* Pasang isi file asli apa adanya ke halaman */
    const docAsli = new DOMParser().parseFromString(
      "<!DOCTYPE html><html><head></head><body>" + siap.html + "</body></html>",
      "text/html",
    );
    while (docAsli.body.firstChild) el.appendChild(docAsli.body.firstChild);
    /* Fitur asli dijalankan sebagai kode aplikasi (eval script diblokir
       sandbox, itu yang membuat latar/musik/album/foto tersembunyi hilang) */
    jalankanFiturAsli(el);
    el.querySelector("#bukaGameRoket")?.addEventListener("click", () => openRef.current());
  }, [siap]);

  return <div ref={ref} className="anis-asli" />;
}

export default function App() {
  /* Game roket hanya dimuat setelah namanya ditekan di bawah MOON DEFENDER */
  const [rocketOpen, setRocketOpen] = useState(false);
  const savedScroll = useRef(0);

  const openRocket = useCallback(() => {
    savedScroll.current = window.scrollY;
    setRocketOpen(true);
  }, []);
  const closeRocket = useCallback(() => {
    setRocketOpen(false);
    /* Kembali ke website persis di posisi scroll yang sama */
    requestAnimationFrame(() => window.scrollTo({ top: savedScroll.current }));
  }, []);
  useEffect(() => {
    if (!rocketOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeRocket(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [rocketOpen, closeRocket]);

  return (
    <div data-safe-area-inset-root="true"
      className="min-h-screen overflow-x-clip bg-black"
      style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)" }}>
      <WebsiteAsli onOpenRocket={openRocket} />

      {/* ===== Game roket: fullscreen overlay, baru dimuat setelah ditekan ===== */}
      {rocketOpen && (
        <div id="game-roket-overlay" role="dialog" aria-modal="true"
          aria-label="Simulator Roket Kucing ke Bulan"
          className="fixed inset-0 z-[100] overflow-y-auto bg-[var(--bg)] pb-6 pt-[max(1rem,var(--safe-area-inset-top))]">
          <div data-safe-area-sticky-top="true"
            className="sticky z-[60] flex justify-end px-3"
            style={{ top: "calc(var(--safe-area-inset-top) + 0.5rem)" }}>
            <button onClick={closeRocket}
              className="min-h-[52px] bg-white px-5 font-bold tracking-[2px] text-black shadow-[0_8px_28px_rgba(0,0,0,0.55)] transition active:scale-95"
              style={{ fontFamily: "monospace" }}>
              ✕ TUTUP GAME
            </button>
          </div>
          <GameErrorBoundary>
            <GameApp />
          </GameErrorBoundary>
        </div>
      )}
    </div>
  );
}

/* =====================================================================
   WEBSITE PRIBADI ANIS
   Gaya mengikuti file index.html asli pemiliknya: latar hitam,
   bintang-bintang bergerak, font monospace, teks putih besar,
   aksen bulan, animasi reveal saat scroll.
   PENTING: game Simulator Roket Kucing TIDAK dimuat saat website dibuka.
   GameApp baru di-mount setelah nama gamenya ditekan di daftar
   "GAME LAINNYA" (di bawah Moon Defender), dan di-unmount lagi saat
   ditutup supaya HP tidak terbebani.
   ===================================================================== */

function StarsBackground({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (paused) return;
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const resize = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);
    const stars = Array.from({ length: 180 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.6 + 0.3,
      s: Math.random() * 0.35 + 0.05,
      o: Math.random(),
    }));
    const draw = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = "#fff";
      for (const st of stars) {
        st.y += st.s;
        if (st.y > cv.height) { st.y = 0; st.x = Math.random() * cv.width; }
        st.o += 0.01;
        ctx.globalAlpha = 0.4 + Math.abs(Math.sin(st.o)) * 0.6;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [paused]);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0" />;
}

/* Animasi reveal saat scroll, seperti .reveal di file aslinya */
function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setOn(true); }),
      { threshold: 0.15 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div ref={ref} className={className}
      style={{
        opacity: on ? 1 : 0,
        transform: on ? "none" : "translateY(50px)",
        transition: "all .9s cubic-bezier(.2,.8,.2,1)",
      }}>
      {children}
    </div>
  );
}

function TopBar({ left }: { left: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-[11px] tracking-[3px] opacity-80">
      <span>{left}</span>
      <span>[ @AN15_0XA ]</span>
    </div>
  );
}

/* Bulan besar dibuat dengan CSS (tanpa file gambar eksternal) */
function CssMoon() {
  const craters: [string, string, string][] = [
    ["22%", "30%", "17%"], ["58%", "18%", "12%"], ["68%", "52%", "20%"],
    ["38%", "62%", "14%"], ["52%", "78%", "10%"], ["16%", "55%", "9%"],
  ];
  return (
    <div aria-hidden="true"
      className="anis-bulan pointer-events-none absolute -right-[70px] bottom-[50px] h-[300px] w-[300px] overflow-hidden rounded-full"
      style={{
        background: "radial-gradient(circle at 35% 32%, #ffffff 0%, #e8e8e8 34%, #bdbdbd 58%, #8a8a8a 82%, #5c5c5c 100%)",
        boxShadow: "0 0 80px rgba(255,255,255,0.27)",
        filter: "grayscale(1)",
      }}>
      {craters.map(([left, top, size], i) => (
        <span key={i} className="absolute rounded-full"
          style={{
            left, top, width: size, height: size,
            background: "radial-gradient(circle at 40% 38%, rgba(0,0,0,0.10), rgba(0,0,0,0.28) 78%)",
            boxShadow: "inset 2px 3px 6px rgba(0,0,0,0.35), 1px 1px 2px rgba(255,255,255,0.5)",
          }} />
      ))}
    </div>
  );
}

function BioItem({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Reveal>
      <div className="border-t border-white/20 py-4">
        <b className="tracking-wide">{title}</b>
        <p className="mt-1.5 text-[13px] leading-[1.7] opacity-65">{children}</p>
      </div>
    </Reveal>
  );
}

/* ===== MOON DEFENDER: game tembak-tembakan yang tampil langsung ===== */
function MoonDefender() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [overMsg, setOverMsg] = useState("");
  const bestRef = useRef(0);
  const st = useRef({
    playing: false, score: 0, shipX: 320, frame: 0,
    bullets: [] as { x: number; y: number }[],
    meteors: [] as { x: number; y: number; s: number }[],
  });

  /* Skor terbaik tersimpan, dimuat saat website dibuka */
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("actions", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "records.list", args: { collection: "skor_moon_defender", limit: 100 } }),
        });
        const json = await res.json();
        if (!res.ok || json.error) throw new Error(json.error || "gagal");
        let top = 0;
        for (const rec of json.data.records ?? []) {
          const v = rec?.value?.score;
          if (typeof v === "number" && v > top) top = v;
        }
        if (top > bestRef.current) { bestRef.current = top; setBest(top); }
      } catch { /* skor terbaik belum tersedia di pratinjau */ }
    })();
  }, []);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const cv = canvasRef.current;
      const g = cv?.getContext("2d");
      if (cv && g) {
        const s = st.current;
        g.clearRect(0, 0, 640, 360);
        const bg = g.createRadialGradient(512, 72, 20, 320, 180, 520);
        bg.addColorStop(0, "#1a1a2e");
        bg.addColorStop(0.65, "#050505");
        bg.addColorStop(1, "#050505");
        g.fillStyle = bg;
        g.fillRect(0, 0, 640, 360);
        g.fillStyle = "#fff";
        for (let i = 0; i < 70; i++) g.fillRect((i * 97) % 640, (i * 57 + s.frame) % 360, 2, 2);
        g.font = "34px serif";
        g.textAlign = "left";
        g.fillText("🚀", s.shipX - 17, 345);
        if (s.playing) {
          s.frame++;
          if (s.frame % 12 === 0) s.bullets.push({ x: s.shipX, y: 312 });
          if (s.frame % Math.max(18, Math.floor(55 - s.frame / 60)) === 0) {
            s.meteors.push({ x: 20 + Math.random() * 600, y: -20, s: 2 + Math.random() * 2 + s.frame / 900 });
          }
          s.bullets.forEach((p) => { p.y -= 7; g.fillStyle = "#fff"; g.fillRect(p.x - 2, p.y, 4, 12); });
          s.meteors.forEach((m) => { m.y += m.s; g.font = "30px serif"; g.fillText("☄️", m.x - 15, m.y); });
          s.bullets = s.bullets.filter((p) => p.y > 0);
          s.meteors = s.meteors.filter((m) => {
            const hit = s.bullets.find((p) => Math.abs(p.x - m.x) < 22 && Math.abs(p.y - m.y) < 22);
            if (hit) {
              s.bullets.splice(s.bullets.indexOf(hit), 1);
              s.score += 10;
              setScore(s.score);
              return false;
            }
            if (m.y > 322 && Math.abs(m.x - s.shipX) < 30) {
              s.playing = false;
              setPlaying(false);
              setOverMsg(`💥 GAME OVER! Skor kamu ${s.score}. Pencet MAIN LAGI buat coba lagi!`);
              if (s.score > bestRef.current) {
                bestRef.current = s.score;
                setBest(s.score);
                fetch("actions", {
                  method: "POST", headers: { "content-type": "application/json" },
                  body: JSON.stringify({ action: "records.create", args: { collection: "skor_moon_defender", value: { score: s.score } } }),
                }).catch(() => { /* skor terbaik tetap tampil di sesi ini */ });
              }
            }
            return m.y < 380;
          });
        } else {
          g.fillStyle = "#fff";
          g.font = "16px monospace";
          g.textAlign = "center";
          g.fillText("PENCET MULAI MAIN", 320, 180);
          g.textAlign = "left";
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const move = (e: React.PointerEvent) => {
    const cv = canvasRef.current;
    if (!cv) return;
    const r = cv.getBoundingClientRect();
    st.current.shipX = clamp(((e.clientX - r.left) / r.width) * 640, 24, 616);
  };
  const start = () => {
    st.current = { playing: true, score: 0, shipX: st.current.shipX, frame: 0, bullets: [], meteors: [] };
    setScore(0);
    setOverMsg("");
    setPlaying(true);
  };

  return (
    <div>
      <div className="mb-2.5 flex justify-between text-sm tracking-wider">
        <span>SKOR: <b>{score}</b></span>
        <span>TERBAIK: <b>{best}</b></span>
      </div>
      <canvas ref={canvasRef} width={640} height={360}
        aria-label="Game Moon Defender: geser jarimu buat menggerakkan pesawat dan menghancurkan meteor"
        className="mx-auto block aspect-[16/9] w-full max-w-[720px] touch-none border border-white/35"
        style={{ background: "radial-gradient(circle at 80% 20%,#1a1a2e,#050505 65%)", boxShadow: "0 0 40px rgba(255,255,255,0.13)" }}
        onPointerMove={move} onPointerDown={move} />
      {overMsg && <p className="mt-3 text-sm font-bold tracking-wider">{overMsg}</p>}
      <button onClick={start}
        className="mt-4 min-h-[52px] bg-white px-6 font-bold tracking-[2px] text-black transition active:scale-95">
        {playing || score > 0 || overMsg ? "▶ MAIN LAGI" : "▶ MULAI MAIN"}
      </button>
    </div>
  );
}

/* ===== Form KIRIM PESAN BUAT SAYA (tanpa alamat email terbuka) ===== */
function MessageForm() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const send = async () => {
    if (sending) return;
    if (!name.trim() || !message.trim()) {
      setStatus("❌ ISI DULU NAMA DAN PESANNYA YA");
      return;
    }
    setSending(true);
    setStatus("LAGI NGIRIM...");
    try {
      const res = await fetch("actions", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "records.create",
          args: { collection: "pesan_website", value: { name: name.trim().slice(0, 80), message: message.trim().slice(0, 2000) } },
        }),
      });
      const json = await res.json();
      if (!res.ok || json.error) throw new Error(json.error || "gagal");
      setStatus("✅ PESAN TERKIRIM, MAKASIH YA!");
      setName("");
      setMessage("");
    } catch {
      setStatus("❌ GAGAL, COBA LAGI YA");
    }
    setSending(false);
  };
  const inputClass = "w-full border border-white/35 bg-[#111] p-4 text-white placeholder:text-white/40 outline-none focus:border-white";
  return (
    <div>
      <input type="text" value={name} onChange={(e) => setName(e.target.value)}
        placeholder="Nama kamu" aria-label="Nama kamu" className={`${inputClass} mb-3`} />
      <textarea value={message} onChange={(e) => setMessage(e.target.value)}
        placeholder="Tulis pesanmu..." aria-label="Isi pesan" rows={5} className={`${inputClass} mb-3 resize-y`} />
      <button onClick={send} disabled={sending}
        className="min-h-[52px] w-full bg-white font-bold tracking-[2px] text-black transition active:scale-[0.98] disabled:opacity-60">
        ✉ KIRIM PESAN
      </button>
      {status && <p className="mt-3.5 text-xs tracking-[2px] opacity-80">{status}</p>}
    </div>
  );
}

function AppLamaTidakDipakai() {
  /* Game roket hanya ada di layar setelah namanya ditekan */
  const [rocketOpen, setRocketOpen] = useState(false);
  const savedScroll = useRef(0);

  const openRocket = () => {
    savedScroll.current = window.scrollY;
    setRocketOpen(true);
  };
  const closeRocket = () => {
    setRocketOpen(false);
    /* Kembali ke posisi scroll semula di bagian daftar game */
    requestAnimationFrame(() => window.scrollTo({ top: savedScroll.current }));
  };
  useEffect(() => {
    if (!rocketOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeRocket(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rocketOpen]);

  const sectionClass = "relative mx-auto w-full max-w-[1100px] px-6";
  const h2Class = "text-[34px] font-bold leading-[1.1]";

  return (
    <div
      className="min-h-screen overflow-x-clip bg-black text-white"
      style={{ fontFamily: "monospace" }}>
      <StarsBackground paused={rocketOpen} />

      <div className="relative z-[1]">
        {/* ===== 1. Pembuka ===== */}
        <section className={`${sectionClass} flex min-h-screen flex-col justify-center overflow-hidden py-16`}>
          <div className="absolute left-6 right-6 top-6">
            <TopBar left="MY IS" />
          </div>
          <CssMoon />
          <h1 className="anis-masuk relative z-[1] font-bold leading-[0.85]"
            style={{ fontSize: "clamp(5rem, 28vw, 19rem)" }}>
            ANIS
          </h1>
          <p className="anis-masuk-lambat relative z-[1] mt-5 text-[11px] tracking-[4px]">
            WELCOME TO MY WEBSITE
          </p>
        </section>

        {/* ===== 2. Biodata ===== */}
        <section className={`${sectionClass} py-24`}>
          <TopBar left="BIODATA" />
          <Reveal className="mt-14">
            <h2 className="text-[28px] font-bold leading-[1.1]">MY NAME IS<br />MUHAMMAD ANIS</h2>
          </Reveal>
          <div className="mt-5">
            <BioItem title="BORN">NOVEMBER 10, 2009 - BALIKPAPAN, EAST KALIMANTAN</BioItem>
            <BioItem title="AGE: 17 YEARS OLD">
              Born on Heroes Day, while everyone was in a ceremony honoring heroes, I was born to become one.
            </BioItem>
            <BioItem title="SCHOOL">PONDOK PESANTREN BOARDING SCHOOL AL - ARSYADI</BioItem>
            <BioItem title="DREAM">TO BECOME A SOLDIER (TNI)</BioItem>
            <BioItem title="MY HOBBIES">
              • Ngerakit PC &amp; Elektronik<br />
              • Coding &amp; Building Programs<br />
              • Workout &amp; Training
            </BioItem>
          </div>
        </section>

        {/* ===== 3. Skills & Daily Life ===== */}
        <section className={`${sectionClass} py-24`}>
          <TopBar left="BIODATA" />
          <Reveal className="mt-14">
            <h2 className="text-[28px] font-bold leading-[1.1]">SKILLS &amp;<br />DAILY LIFE</h2>
          </Reveal>
          <div className="mt-5">
            <BioItem title="SKILLS">
              CODING PAKE HP &amp; AI.<br />
              NGERAKIT PC &amp; BARANG ELEKTRONIK, DIBONGKAR TERUS DIBANGUN LAGI.
            </BioItem>
            <BioItem title="DAILY IN PONDOK">
              MOMEN YANG DAK AKAN AKU LUPAKAN: DAPAT TUMBUH BESAR DI DALAM PONDOK.
            </BioItem>
            <BioItem title="CRATERS">
              PENDIAM KALO BELUM KENAL. TAPI KALO SUDAH KENAL, SAYA ORANGNYA NGASIKIN JUGA LO.
            </BioItem>
            <BioItem title="DREAM">
              DOAKAN SAYA YA, SUPAYA BISA MENGGAPAI CITA-CITA MENJADI TNI.
            </BioItem>
          </div>
        </section>

        {/* ===== 4. Terima kasih ===== */}
        <section className={`${sectionClass} flex min-h-[70vh] flex-col justify-center py-24`}>
          <Reveal>
            <h2 className="text-[30px] font-bold leading-[1.15]">TERIMA KASIH SUDAH MEMBUKA WEBSITE SAYA</h2>
          </Reveal>
          <Reveal>
            <p className="mt-4 leading-[1.8] opacity-65">
              PADAHAL SAYA BARU BELAJAR MEMBUAT INI DAN JANGAN LUPA JUGA UNTUK MEMAINKAN GAMENYA YA!
            </p>
          </Reveal>
        </section>

        {/* ===== 5. Moon Defender (tampil langsung) ===== */}
        <section className={`${sectionClass} py-16`}>
          <TopBar left="GAME" />
          <Reveal className="mt-14">
            <h2 className={h2Class}>MOON<br />DEFENDER</h2>
          </Reveal>
          <Reveal>
            <p className="mb-4 mt-4 leading-[1.7] opacity-65">
              GESER JARIMU BUAT GERAKIN PESAWAT.<br />
              HANCURKAN METEORNYA, JANGAN SAMPE NABRAK!
            </p>
          </Reveal>
          <MoonDefender />
        </section>

        {/* ===== 6. Daftar game lainnya: game roket hanya terbuka dari sini ===== */}
        <section className={`${sectionClass} py-16`} aria-label="Daftar game lainnya">
          <TopBar left="GAME" />
          <Reveal className="mt-14">
            <h2 className={h2Class}>GAME<br />LAINNYA</h2>
          </Reveal>
          <Reveal>
            <p className="mb-2 mt-4 leading-[1.7] opacity-65">
              TEKAN NAMA GAMENYA BUAT MAIN. GAMENYA BARU DIBUKA SETELAH DITEKAN, BIAR WEBSITE INI TETAP RINGAN.
            </p>
          </Reveal>
          <Reveal>
            <button onClick={openRocket}
              className="group block w-full border-t border-white/20 py-5 text-left transition-colors duration-200 hover:bg-white hover:text-black active:bg-white active:text-black">
              <span className="flex items-center justify-between gap-3 px-1">
                <span className="min-w-0">
                  <span className="block text-[clamp(1.05rem,4.5vw,1.5rem)] font-bold leading-snug [overflow-wrap:anywhere]">
                    🚀 SIMULATOR ROKET KUCING KE BULAN
                  </span>
                  <span className="mt-1.5 block text-[13px] leading-[1.7] opacity-65">
                    Rakit roket, terbang ke Bulan, cari koloni kucing. Tekan untuk main.
                  </span>
                </span>
                <span aria-hidden="true" className="shrink-0 text-2xl font-bold transition-transform duration-200 group-hover:translate-x-1">▶</span>
              </span>
            </button>
            <div className="border-t border-white/20" />
          </Reveal>
        </section>

        {/* ===== 7. Kirim pesan ===== */}
        <section className={`${sectionClass} flex min-h-screen flex-col justify-center py-24`}>
          <TopBar left="PESAN" />
          <Reveal className="mt-14">
            <h2 className={h2Class}>KIRIM<br />PESAN BUAT SAYA</h2>
          </Reveal>
          <Reveal>
            <p className="mb-5 mt-4 leading-[1.7] opacity-65">
              TULIS PESANMU DI SINI, NANTI SAYA BACA
            </p>
          </Reveal>
          <Reveal>
            <MessageForm />
          </Reveal>
          <p className="mt-16 text-center text-[11px] tracking-[3px] opacity-50">[ @AN15_0XA ]</p>
        </section>
      </div>

      {/* ===== Game roket: fullscreen overlay, baru dimuat setelah ditekan ===== */}
      {rocketOpen && (
        <div id="game-roket-overlay" role="dialog" aria-modal="true"
          aria-label="Simulator Roket Kucing ke Bulan"
          className="fixed inset-0 z-[100] overflow-y-auto bg-[var(--bg)] pb-6 pt-[max(1rem,var(--safe-area-inset-top))]">
          <div data-safe-area-sticky-top="true"
            className="sticky z-[60] flex justify-end px-3"
            style={{ top: "calc(var(--safe-area-inset-top) + 0.5rem)" }}>
            <button onClick={closeRocket}
              className="min-h-[52px] bg-white px-5 font-bold tracking-[2px] text-black shadow-[0_8px_28px_rgba(0,0,0,0.55)] transition active:scale-95"
              style={{ fontFamily: "monospace" }}>
              ✕ TUTUP GAME
            </button>
          </div>
          <GameErrorBoundary>
            <GameApp />
          </GameErrorBoundary>
        </div>
      )}
    </div>
  );
}
