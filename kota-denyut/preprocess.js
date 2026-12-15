#!/usr/bin/env node
/**
 * preprocess.js — Kota Denyut (OPSI B)
 * Mengonversi ekspor DeepSeek (mapping tree) menjadi data.visual.json yang ringkas.
 * Tanpa dependensi eksternal (hanya Node.js built-in: fs, path).
 *
 * Penggunaan:
 *   node preprocess.js [input.json] [output.json]
 * Contoh:
 *   node preprocess.js conversations.json data.visual.json
 */

'use strict';

const fs = require('fs');
const path = require('path');

// --- Konfigurasi default (disinkronkan dengan visual-mapping-spec.json) ---
const DEFAULT_SPEC = {
  aggregation: {
    maxVisualObjects: 750,
    shortSessionThreshold: 4,
    snippetMaxChars: 100,
    maxOutputSizeBytes: 2 * 1024 * 1024, // 2 MB
  },
  visualMapping: {
    x_position: {
      lanes: { pagi: -36, siang: -12, sore: 12, malam: 36 },
      subLaneSpread: 17.0,
    },
    facadeColor: {
      palette: {
        pagi: '#F59E0B',
        siang: '#06B6D4',
        sore: '#F97316',
        malam: '#6366F1',
      },
    },
    crownAndWindowAccent: {
      thresholds: { user: 0.45, assistant: 0.15 },
      palette: {
        user: '#22C55E',
        assistant: '#38BDF8',
        mixed: '#FACC15',
      },
    },
    windowBlinkRate: { minHz: 0.35, maxHz: 3.2 },
  },
};

function loadSpec() {
  const specPath = path.resolve(process.cwd(), 'visual-mapping-spec.json');
  if (fs.existsSync(specPath)) {
    try {
      const loaded = JSON.parse(fs.readFileSync(specPath, 'utf8'));
      return {
        aggregation: { ...DEFAULT_SPEC.aggregation, ...(loaded.aggregation || {}) },
        visualMapping: {
          ...DEFAULT_SPEC.visualMapping,
          ...(loaded.visualMapping || {}),
        },
      };
    } catch (err) {
      console.warn('[WARN] Gagal membaca visual-mapping-spec.json, menggunakan default:', err.message);
    }
  }
  return DEFAULT_SPEC;
}

function resolveInputPath(cliArg) {
  if (cliArg) return path.resolve(process.cwd(), cliArg);
  const candidates = ['conversations.json', 'conversations_2.json'];
  for (const name of candidates) {
    const p = path.resolve(process.cwd(), name);
    if (fs.existsSync(p)) return p;
  }
  return path.resolve(process.cwd(), 'conversations.json');
}

// Ekstrak jam lokal asli langsung dari string ISO (mis. +08:00) agar deterministik lintas OS
function parseIsoLocalParts(isoStr) {
  if (typeof isoStr !== 'string') return { dayKey: '1970-01-01', monthKey: '1970-01', hour: 0, tz: '' };
  const m = isoStr.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):\d{2}:\d{2}(?:\.\d+)?(Z|[+-]\d{2}:\d{2})?/);
  if (!m) {
    const d = new Date(isoStr);
    const h = Number.isNaN(d.getTime()) ? 0 : d.getUTCHours();
    const dayKey = Number.isNaN(d.getTime()) ? '1970-01-01' : d.toISOString().slice(0, 10);
    return { dayKey, monthKey: dayKey.slice(0, 7), hour: h, tz: 'UTC' };
  }
  return {
    dayKey: m[1],
    monthKey: m[1].slice(0, 7),
    hour: parseInt(m[2], 10),
    tz: m[3] || '',
  };
}

function getHourBucket(hour) {
  if (hour >= 5 && hour <= 10) return 'pagi';
  if (hour >= 11 && hour <= 14) return 'siang';
  if (hour >= 15 && hour <= 18) return 'sore';
  return 'malam';
}

function cleanSnippet(text, maxChars) {
  if (typeof text !== 'string') return '';
  const collapsed = text.replace(/\s+/g, ' ').trim();
  if (collapsed.length <= maxChars) return collapsed;
  return collapsed.slice(0, Math.max(0, maxChars - 1)).trimEnd() + '…';
}

function roundNum(n, decimals = 2) {
  const f = Math.pow(10, decimals);
  return Math.round(n * f) / f;
}

function getRoleDominance(userChars, totalChars, thresholds) {
  const ratio = totalChars > 0 ? userChars / totalChars : 0;
  if (ratio >= thresholds.user) return { role: 'user', ratio };
  if (ratio <= thresholds.assistant) return { role: 'assistant', ratio };
  return { role: 'mixed', ratio };
}

function calcBlinkRate(avgIntervalSec, minHz, maxHz) {
  // Percakapan cepat (interval pendek) -> kedipan lebih cepat
  if (!Number.isFinite(avgIntervalSec) || avgIntervalSec <= 0) return roundNum((minHz + maxHz) * 0.5, 2);
  const clamped = Math.max(1, Math.min(3600, avgIntervalSec));
  const norm = 1 - Math.log(clamped) / Math.log(3600); // 1 = cepat, 0 = lambat
  return roundNum(minHz + norm * (maxHz - minHz), 2);
}

// Normalisasi timestamp pohon secara topologis (BFS dari root)
function normalizeMappingTimestamps(mapping, anomalyStats) {
  const tsMap = new Map();
  const nodes = Object.entries(mapping);

  for (const [nid, node] of nodes) {
    if (node && node.message && node.message.inserted_at) {
      const ms = Date.parse(node.message.inserted_at);
      if (!Number.isNaN(ms)) tsMap.set(nid, ms);
    }
  }

  // BFS dari node tanpa parent (root)
  const queue = [];
  const visited = new Set();
  for (const [nid, node] of nodes) {
    if (!node || !node.parent || !mapping[node.parent]) {
      queue.push(nid);
      visited.add(nid);
    }
  }

  while (queue.length > 0) {
    const pid = queue.shift();
    const pNode = mapping[pid];
    if (!pNode || !Array.isArray(pNode.children)) continue;
    const pTs = tsMap.get(pid);

    for (const cid of pNode.children) {
      if (!mapping[cid]) continue;
      const cTs = tsMap.get(cid);
      if (pTs !== undefined && cTs !== undefined && cTs < pTs) {
        tsMap.set(cid, pTs + 1);
        anomalyStats.normalizedInvertedTimestamps += 1;
      }
      if (!visited.has(cid)) {
        visited.add(cid);
        queue.push(cid);
      }
    }
  }

  return tsMap;
}

function processSession(conv, spec, anomalyStats) {
  const mapping = conv && typeof conv.mapping === 'object' && conv.mapping !== null ? conv.mapping : {};
  const tsMap = normalizeMappingTimestamps(mapping, anomalyStats);

  const convStartStr = conv.inserted_at || '';
  const convStartMs = Date.parse(convStartStr);
  const isoParts = parseIsoLocalParts(convStartStr);

  let messageCount = 0;
  let userMsgCount = 0;
  let assistantMsgCount = 0;
  let userChars = 0;
  let assistantChars = 0;
  let thinkChars = 0;
  let filesCount = 0;
  let searchCount = 0;
  let emptyDialogInSession = 0;
  let branchCount = 0;

  let firstRequestSnippet = '';
  let fallbackResponseSnippet = '';
  const modelCounts = {};
  const msgTimestamps = [];

  // Kumpulkan & urutkan seluruh node secara kronologis (semua cabang regenerate disertakan)
  const activeNodes = [];
  for (const [nid, node] of Object.entries(mapping)) {
    if (!node) continue;
    if (Array.isArray(node.children) && node.children.length > 1) {
      branchCount += 1;
      anomalyStats.branchingNodes += 1;
    }
    if (!node.message) {
      anomalyStats.skippedNullNodes += 1;
      continue;
    }
    activeNodes.push({ nid, node, ts: tsMap.get(nid) ?? (Number.isNaN(convStartMs) ? 0 : convStartMs) });
  }

  if (branchCount > 0) anomalyStats.sessionsWithBranches += 1;
  activeNodes.sort((a, b) => a.ts - b.ts);

  const snippetMax = spec.aggregation.snippetMaxChars || 100;

  for (const item of activeNodes) {
    const msg = item.node.message;
    messageCount += 1;
    msgTimestamps.push(item.ts);

    const model = msg.model || 'unknown';
    modelCounts[model] = (modelCounts[model] || 0) + 1;

    const frags = Array.isArray(msg.fragments) ? msg.fragments : [];
    let hasRequest = false;
    let hasResponse = false;
    let hasFile = false;
    let hasAssistantFrag = false;

    for (const fr of frags) {
      if (!fr || typeof fr !== 'object') continue;
      const ftype = fr.type;

      if (ftype === 'REQUEST') {
        hasRequest = true;
        if (typeof fr.content === 'string') {
          userChars += fr.content.length;
          if (!firstRequestSnippet && fr.content.trim().length > 0) {
            firstRequestSnippet = cleanSnippet(fr.content, snippetMax);
          }
        }
      } else if (ftype === 'RESPONSE') {
        hasResponse = true;
        hasAssistantFrag = true;
        if (typeof fr.content === 'string') {
          assistantChars += fr.content.length;
          if (!fallbackResponseSnippet && fr.content.trim().length > 0) {
            fallbackResponseSnippet = cleanSnippet(fr.content, snippetMax);
          }
        }
      } else if (ftype === 'THINK') {
        hasAssistantFrag = true;
        if (typeof fr.content === 'string') {
          thinkChars += fr.content.length;
        }
      } else if (ftype === 'FILE') {
        hasFile = true;
        anomalyStats.nonTextFragments += 1;
        filesCount += Array.isArray(fr.files) ? fr.files.length : 1;
      } else if (ftype === 'TOOL_SEARCH' || ftype === 'SEARCH' || ftype === 'TOOL_OPEN' || ftype === 'TOOL_FIND') {
        hasAssistantFrag = true;
        anomalyStats.nonTextFragments += 1;
        if (ftype === 'TOOL_SEARCH' || ftype === 'SEARCH') searchCount += 1;
      }
    }

    // Penurunan role
    if (hasRequest || (hasFile && !hasAssistantFrag)) {
      userMsgCount += 1;
    } else {
      assistantMsgCount += 1;
    }

    if (!hasRequest && !hasResponse) {
      emptyDialogInSession += 1;
      anomalyStats.emptyDialogMessages += 1;
    }
  }

  if (messageCount === 0) {
    anomalyStats.emptySessionsSkipped += 1;
    return null;
  }

  // Rata-rata interval antar pesan (detik)
  let avgInterMessageSec = 30;
  if (msgTimestamps.length >= 2) {
    let sumDelta = 0;
    for (let i = 1; i < msgTimestamps.length; i++) {
      sumDelta += Math.max(0.001, (msgTimestamps[i] - msgTimestamps[i - 1]) / 1000);
    }
    avgInterMessageSec = sumDelta / (msgTimestamps.length - 1);
  }

  const totalContentChars = userChars + assistantChars;
  const thresholds = spec.visualMapping.crownAndWindowAccent.thresholds;
  const dom = getRoleDominance(userChars, totalContentChars, thresholds);
  const dominantHourBucket = getHourBucket(isoParts.hour);

  // Model dominan
  let primaryModel = 'unknown';
  let maxModelCount = -1;
  for (const [mName, cnt] of Object.entries(modelCounts)) {
    if (cnt > maxModelCount) {
      maxModelCount = cnt;
      primaryModel = mName;
    }
  }

  return {
    sessionId: conv.id || 'unknown',
    sessionTitle: cleanSnippet(conv.title || 'Tanpa Judul', 120),
    timestamp: convStartStr,
    tsMs: Number.isNaN(convStartMs) ? msgTimestamps[0] : convStartMs,
    dayKey: isoParts.dayKey,
    monthKey: isoParts.monthKey,
    hour: isoParts.hour,
    dominantHourBucket,
    role: dom.role,
    userCharRatio: roundNum(dom.ratio, 3),
    snippet_100: firstRequestSnippet || fallbackResponseSnippet || cleanSnippet(conv.title || '(Tanpa teks dialog)', snippetMax),
    contentLength: totalContentChars,
    userChars,
    assistantChars,
    thinkChars,
    messageCount,
    userMsgCount,
    assistantMsgCount,
    avgInterMessageSec: roundNum(avgInterMessageSec, 1),
    primaryModel,
    filesCount,
    searchCount,
    branchCount,
    emptyDialogCount: emptyDialogInSession,
    isCluster: false,
    clusteredSessions: 1,
  };
}

function mergeGroup(items, keyLabel, spec) {
  items.sort((a, b) => a.tsMs - b.tsMs);
  const first = items[0];
  let messageCount = 0;
  let userMsgCount = 0;
  let assistantMsgCount = 0;
  let contentLength = 0;
  let userChars = 0;
  let assistantChars = 0;
  let thinkChars = 0;
  let filesCount = 0;
  let searchCount = 0;
  let branchCount = 0;
  let emptyDialogCount = 0;
  let intervalSum = 0;

  for (const it of items) {
    messageCount += it.messageCount;
    userMsgCount += it.userMsgCount;
    assistantMsgCount += it.assistantMsgCount;
    contentLength += it.contentLength;
    userChars += it.userChars;
    assistantChars += it.assistantChars;
    thinkChars += it.thinkChars;
    filesCount += it.filesCount;
    searchCount += it.searchCount;
    branchCount += it.branchCount;
    emptyDialogCount += it.emptyDialogCount;
    intervalSum += it.avgInterMessageSec;
  }

  const thresholds = spec.visualMapping.crownAndWindowAccent.thresholds;
  const dom = getRoleDominance(userChars, contentLength, thresholds);

  return {
    sessionId: `cluster:${keyLabel}`,
    sessionTitle: `Klaster ${items.length} Sesi (${first.dayKey} · ${first.dominantHourBucket})`,
    timestamp: first.timestamp,
    tsMs: first.tsMs,
    dayKey: first.dayKey,
    monthKey: first.monthKey,
    hour: first.hour,
    dominantHourBucket: first.dominantHourBucket,
    role: dom.role,
    userCharRatio: roundNum(dom.ratio, 3),
    snippet_100: first.snippet_100,
    contentLength,
    userChars,
    assistantChars,
    thinkChars,
    messageCount,
    userMsgCount,
    assistantMsgCount,
    avgInterMessageSec: roundNum(intervalSum / items.length, 1),
    primaryModel: first.primaryModel,
    filesCount,
    searchCount,
    branchCount,
    emptyDialogCount,
    isCluster: true,
    clusteredSessions: items.length,
  };
}

function applyOverflowAggregation(sessions, spec) {
  const maxObj = spec.aggregation.maxVisualObjects || 750;
  if (sessions.length <= maxObj) return { items: sessions, strategyUsed: 'none (1 sesi = 1 gedung)' };

  const threshold = spec.aggregation.shortSessionThreshold || 4;
  const keepLong = [];
  const shortBuckets = new Map();

  // Tahap 1: Gabungkan sesi pendek (<= threshold pesan) per hari + zona waktu
  for (const s of sessions) {
    if (s.messageCount > threshold) {
      keepLong.push(s);
    } else {
      const k = `${s.dayKey}_${s.dominantHourBucket}`;
      if (!shortBuckets.has(k)) shortBuckets.set(k, []);
      shortBuckets.get(k).push(s);
    }
  }

  let merged = [...keepLong];
  for (const [k, group] of shortBuckets.entries()) {
    merged.push(group.length === 1 ? group[0] : mergeGroup(group, k, spec));
  }

  if (merged.length <= maxObj) {
    return { items: merged, strategyUsed: 'merge_short_sessions_by_day_bucket' };
  }

  // Tahap 2 (untuk dataset sangat besar): Gabungkan klaster/sesi pendek per bulan + zona waktu
  const finalLong = [];
  const monthBuckets = new Map();
  for (const s of merged) {
    if (!s.isCluster && s.messageCount > threshold * 2) {
      finalLong.push(s);
    } else {
      const k = `${s.monthKey}_${s.dominantHourBucket}`;
      if (!monthBuckets.has(k)) monthBuckets.set(k, []);
      monthBuckets.get(k).push(s);
    }
  }

  const stage2 = [...finalLong];
  for (const [k, group] of monthBuckets.entries()) {
    stage2.push(group.length === 1 ? group[0] : mergeGroup(group, k, spec));
  }

  // Jaga ketat batas maxVisualObjects
  stage2.sort((a, b) => a.tsMs - b.tsMs);
  return {
    items: stage2.slice(0, maxObj),
    strategyUsed: 'merge_by_month_bucket_fallback',
  };
}

function buildSpatialLayout(items, spec) {
  items.sort((a, b) => a.tsMs - b.tsMs);

  const lanes = spec.visualMapping.x_position.lanes;
  const spread = spec.visualMapping.x_position.subLaneSpread || 17.0;
  const blinkCfg = spec.visualMapping.windowBlinkRate || { minHz: 0.35, maxHz: 3.2 };

  let zCursor = 0;
  let prevTs = null;
  const placed = [];

  for (let idx = 0; idx < items.length; idx++) {
    const it = items[idx];
    const gapSec = prevTs === null ? 0 : Math.max(0, (it.tsMs - prevTs) / 1000);
    prevTs = it.tsMs;

    const height = roundNum(2.0 + Math.log1p(it.messageCount) * 5.5, 2);
    const width = roundNum(1.2 + Math.log1p(it.contentLength) * 0.28, 2);

    if (idx > 0) {
      zCursor += 0.22 + Math.log1p(gapSec) * 0.055;
    }

    // Sebaran deterministik di dalam distrik (rasio emas) agar membentuk blok kota rapi
    const subOffset = (((idx * 1.61803398875) % 1.0) - 0.5) * spread;
    const baseLane = lanes[it.dominantHourBucket] ?? 0;
    const x = roundNum(baseLane + subOffset, 2);

    // Hindari tumpang tindih tapak gedung di 40 gedung terakhir
    const startCheck = Math.max(0, placed.length - 40);
    for (let j = startCheck; j < placed.length; j++) {
      const p = placed[j];
      const minDist = (width + p.w) * 0.56;
      if (Math.abs(x - p.x) < minDist && Math.abs(zCursor - p.z) < minDist) {
        zCursor = Math.max(zCursor, p.z + (width + p.w) * 0.60);
      }
    }

    const z = roundNum(zCursor, 2);
    placed.push({ x, z, w: width });

    it.x = x;
    it.z = z;
    it.h = height;
    it.w = width;
    it.blinkRate = calcBlinkRate(it.avgInterMessageSec, blinkCfg.minHz, blinkCfg.maxHz);
    it.phase = roundNum((idx * 2.39996) % (Math.PI * 2), 2);
  }

  // Pusatkan koordinat Z di sekitar 0
  if (items.length > 0) {
    const zMin = items[0].z;
    const zMax = items[items.length - 1].z;
    const zMid = (zMin + zMax) * 0.5;
    for (const it of items) {
      it.z = roundNum(it.z - zMid, 2);
    }
  }

  return items;
}

function main() {
  const startTime = Date.now();
  const spec = loadSpec();
  const inputPath = resolveInputPath(process.argv[2]);
  const outputPath = path.resolve(process.cwd(), process.argv[3] || 'data.visual.json');

  if (!fs.existsSync(inputPath)) {
    console.error(`[ERROR] File input tidak ditemukan: ${inputPath}`);
    console.error('Gunakan: node preprocess.js <path-ke-conversations.json> [data.visual.json]');
    process.exit(1);
  }

  console.log(`[INFO] Membaca dataset: ${inputPath}`);
  const rawText = fs.readFileSync(inputPath, 'utf8');
  const rawData = JSON.parse(rawText);

  if (!Array.isArray(rawData)) {
    console.error('[ERROR] Format JSON tidak sesuai: root harus berupa Array sesi.');
    process.exit(1);
  }

  const anomalyStats = {
    skippedNullNodes: 0,
    normalizedInvertedTimestamps: 0,
    nonTextFragments: 0,
    emptyDialogMessages: 0,
    branchingNodes: 0,
    sessionsWithBranches: 0,
    emptySessionsSkipped: 0,
  };

  let totalRawMessages = 0;
  const processedSessions = [];

  for (const conv of rawData) {
    const s = processSession(conv, spec, anomalyStats);
    if (s) {
      totalRawMessages += s.messageCount;
      processedSessions.push(s);
    }
  }

  const { items: aggregatedItems, strategyUsed } = applyOverflowAggregation(processedSessions, spec);
  const laidOut = buildSpatialLayout(aggregatedItems, spec);

  // Format ramping untuk visualisasi 3D
  const buildings = laidOut.map((b, i) => ({
    i,
    id: b.sessionId,
    title: b.sessionTitle,
    ts: b.timestamp,
    ms: b.tsMs,
    hb: b.dominantHourBucket,
    role: b.role,
    uRatio: b.userCharRatio,
    snip: b.snippet_100,
    len: b.contentLength,
    think: b.thinkChars,
    msgs: b.messageCount,
    uMsgs: b.userMsgCount,
    aMsgs: b.assistantMsgCount,
    model: b.primaryModel,
    files: b.filesCount,
    search: b.searchCount,
    branch: b.branchCount,
    empty: b.emptyDialogCount,
    cl: b.isCluster ? b.clusteredSessions : 1,
    x: b.x,
    z: b.z,
    h: b.h,
    w: b.w,
    br: b.blinkRate,
    ph: b.phase,
  }));

  const zValues = buildings.map((b) => b.z);
  const payload = {
    meta: {
      concept: 'OPSI_B_KOTA_DENYUT',
      generatedAt: new Date().toISOString(),
      sourceFile: path.basename(inputPath),
      totalRawSessions: rawData.length,
      totalRawMessages,
      visualObjects: buildings.length,
      aggregationStrategy: strategyUsed,
      minTsMs: buildings.length ? buildings[0].ms : 0,
      maxTsMs: buildings.length ? buildings[buildings.length - 1].ms : 0,
      minZ: zValues.length ? Math.min(...zValues) : -100,
      maxZ: zValues.length ? Math.max(...zValues) : 100,
      palette: {
        facade: spec.visualMapping.facadeColor.palette,
        crown: spec.visualMapping.crownAndWindowAccent.palette,
      },
      lanes: spec.visualMapping.x_position.lanes,
      anomalies: anomalyStats,
    },
    buildings,
  };

  let serialized = JSON.stringify(payload);
  const maxBytes = spec.aggregation.maxOutputSizeBytes || 2 * 1024 * 1024;
  if (Buffer.byteLength(serialized, 'utf8') > maxBytes) {
    // Pangkas panjang judul jika dataset sangat besar agar tetap <= 2 MB
    for (const b of payload.buildings) {
      b.title = cleanSnippet(b.title, 60);
      b.snip = cleanSnippet(b.snip, 70);
    }
    serialized = JSON.stringify(payload);
  }

  fs.writeFileSync(outputPath, serialized, 'utf8');
  const outBytes = Buffer.byteLength(serialized, 'utf8');
  const elapsedMs = Date.now() - startTime;

  console.log('\n=== RINGKASAN PREPROCESS KOTA DENYUT ===');
  console.log(`Sesi mentah          : ${rawData.length}`);
  console.log(`Total pesan aktif    : ${totalRawMessages}`);
  console.log(`Objek gedung visual  : ${buildings.length} (strategi: ${strategyUsed})`);
  console.log(`Ukuran output        : ${(outBytes / 1024).toFixed(1)} KB (${(outBytes / (1024 * 1024)).toFixed(2)} MB)`);
  console.log(`Waktu proses         : ${elapsedMs} ms`);
  console.log('--- Audit Anomali ---');
  console.log(`  Node root/null dilewati       : ${anomalyStats.skippedNullNodes}`);
  console.log(`  Timestamp anak dinormalisasi  : ${anomalyStats.normalizedInvertedTimestamps}`);
  console.log(`  Fragment non-teks (FILE/TOOL) : ${anomalyStats.nonTextFragments}`);
  console.log(`  Pesan tanpa dialog (0 teks)   : ${anomalyStats.emptyDialogMessages}`);
  console.log(`  Node bercabang (regenerate)   : ${anomalyStats.branchingNodes} pada ${anomalyStats.sessionsWithBranches} sesi`);
  console.log(`\n[OK] Tersimpan di: ${outputPath}`);
}

main();