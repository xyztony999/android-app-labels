#!/usr/bin/env node
// entries/ 目录校验（零依赖）：
//   1) JSON 可解析、顶层字段符合 schema（手工实现必需子集）
//   2) 文件名 = 包名（一包一文件）
//   3) 隐私检查：全文件禁出现序列号 / 账号 / 时间戳类键值（serial|imei|account|token|user_|installedAt|resolvedAt）
// 用法：node tools/validate.js [目录]   （默认 entries/ 与 examples/ 都查）
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const PKG_RE = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/;
const LOCALE_RE = /^und$|^[a-z]{2,3}(-[A-Za-z]{2,4})?(-[A-Za-z0-9]{2,8})?$/;
const FORBIDDEN = /serial|imei|account|token|"user"|installedAt|resolvedAt|lastSeen/i;

const dirs = process.argv.slice(2).length > 0
  ? process.argv.slice(2)
  : [path.join(__dirname, '..', 'entries'), path.join(__dirname, '..', 'examples')];

let files = 0;
let problems = 0;

for (const dir of dirs) {
  if (!fs.existsSync(dir)) continue;
  const list = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
  for (const name of list) {
    files++;
    const file = path.join(dir, name);
    const rel = path.relative(path.join(__dirname, '..'), file);
    const fail = (msg) => {
      problems++;
      console.error(`✗ ${rel}: ${msg}`);
    };

    let raw;
    try {
      raw = fs.readFileSync(file, 'utf8');
    } catch (e) {
      fail(`读取失败 ${e.message}`);
      continue;
    }

    if (FORBIDDEN.test(raw)) {
      fail('疑似隐私字段（serial / imei / account / token / user / 时间戳键）——贡献文件只允许包名、名字、版本码、型号、工具名');
    }

    let entry;
    try {
      entry = JSON.parse(raw);
    } catch (e) {
      fail(`JSON 解析失败 ${e.message}`);
      continue;
    }

    if (typeof entry.package !== 'string' || !PKG_RE.test(entry.package)) {
      fail(`package 字段缺失或不是合法包名: ${JSON.stringify(entry.package)}`);
    } else if (name !== `${entry.package}.json`) {
      fail(`一包一文件：文件名应为 <包名>.json，实际 ${name}（package=${entry.package}）`);
    }

    const names = entry.names;
    if (typeof names !== 'object' || names === null || Array.isArray(names) || Object.keys(names).length === 0) {
      fail('names 缺失或为空');
    } else {
      for (const [locale, label] of Object.entries(names)) {
        if (!LOCALE_RE.test(locale)) fail(`names 的语言标签不合法: "${locale}"`);
        if (typeof label !== 'string' || label.length === 0 || label.length > 120) {
          fail(`names["${locale}"] 应为 1-120 字的字符串`);
        }
      }
    }

    if ('versions' in entry) {
      if (!Array.isArray(entry.versions) || entry.versions.some((v) => !Number.isInteger(v) || v < 1)) {
        fail('versions 应为正整数数组');
      }
    }

    if ('provenance' in entry) {
      if (!Array.isArray(entry.provenance)) {
        fail('provenance 应为数组');
      } else {
        const allowed = new Set(['tool', 'deviceModel', 'locale']);
        entry.provenance.forEach((p, i) => {
          if (typeof p !== 'object' || p === null || typeof p.tool !== 'string' || p.tool.length === 0) {
            fail(`provenance[${i}] 至少要有非空 tool 字符串`);
          } else if (Object.keys(p).some((k) => !allowed.has(k))) {
            fail(`provenance[${i}] 含未允许字段: ${Object.keys(p).filter((k) => !allowed.has(k)).join(', ')}（只允许 tool/deviceModel/locale）`);
          }
        });
      }
    }

    const extra = Object.keys(entry).filter((k) => !['package', 'names', 'versions', 'provenance'].includes(k));
    if (extra.length > 0) {
      fail(`含 schema 外字段: ${extra.join(', ')}`);
    }
  }
}

console.log(`检查 ${files} 个文件：${problems === 0 ? '全部通过 ✓' : `${problems} 个问题 ✗`}`);
process.exit(problems === 0 ? 0 : 1);
