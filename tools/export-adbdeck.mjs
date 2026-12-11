#!/usr/bin/env node
// 从 adbdeck（WinUI3 客户端）的显示名缓存导出脱敏贡献文件：
//   node tools/export-adbdeck.mjs --locale zh-CN --device-model "M2102J2SC" [--cache <路径>] [--out <entries目录>]
// 只导出 status=ok 的条目；输出仅含 包名 / 显示名 / 版本码 / 设备型号 / 工具名——
// 序列号、账号、时间戳一概不带（schema 与 validate.js 都会拦截）。
'use strict';

import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const locale = opt('--locale');
if (!locale || !/^und$|^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(locale)) {
  console.error('用法：node tools/export-adbdeck.mjs --locale <BCP-47，如 zh-CN> [--device-model <型号>] [--cache <缓存路径>] [--out <entries 目录>]');
  process.exit(2);
}

const deviceModel = opt('--device-model');
const cachePath = opt('--cache') ?? path.join(process.env.LOCALAPPDATA ?? process.env.APPDATA, 'adbdeck', 'app-labels.json');
const outDir = opt('--out') ?? path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'entries');

if (!fs.existsSync(cachePath)) {
  console.error(`找不到 adbdeck 显示名缓存：${cachePath}（先在客户端打开一次应用页让它拉取）`);
  process.exit(1);
}

const cache = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
const entries = cache.entries ?? {};
const ok = Object.entries(entries).filter(([, e]) => e.status === 'ok');
console.log(`缓存 ${Object.keys(entries).length} 条，其中 ok ${ok.length} 条（unresolvable 不导出）`);

fs.mkdirSync(outDir, { recursive: true });
let written = 0;
for (const [pkg, e] of ok) {
  if (!/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/.test(pkg)) {
    console.error(`跳过（包名不合法）: ${pkg}`);
    continue;
  }

  const file = path.join(outDir, `${pkg}.json`);
  const entry = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  entry.package = pkg;
  entry.names = { ...(entry.names ?? {}), [locale]: e.name };
  entry.versions = [...new Set([...(entry.versions ?? []), ...(e.versionCode ? [e.versionCode] : [])])].sort((a, b) => a - b);
  const provenance = { tool: 'adbdeck' };
  if (deviceModel) provenance.deviceModel = deviceModel;
  provenance.locale = locale;
  entry.provenance = (entry.provenance ?? []).filter(
    (p) => !(p.tool === provenance.tool && p.locale === locale && p.deviceModel === provenance.deviceModel),
  );
  entry.provenance.push(provenance);

  fs.writeFileSync(file, `${JSON.stringify(entry, null, 2)}\n`);
  written++;
}

console.log(`写出 ${written} 个条目 → ${outDir}`);
console.log('提交前请逐个自查文件内容（已安装应用列表属于个人数据）。');
