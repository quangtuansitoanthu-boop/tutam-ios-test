/*
Backport of https://github.com/ionic-team/capacitor/pull/8688
Upstream merge: 8b89254e21d7af2f22067c61efa9612456a9479d. Capacitor 7.6.9 only.

MIT License
Copyright (c) 2017-present Drifty Co.
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const changes = [
  {
    file: 'Capacitor/Capacitor/CapacitorBridge.swift',
    sha256: '89b49495f21eab485d73294eb69b5eb156ae53b79c2cf79d454f0220fa889e72',
    replacements: [
      ['        do {\n            try JSExport.exportCapacitorGlobalJS(',
       '        do {\n            let cookiesEnabled = config.getPluginConfig("CapacitorCookies").getBoolean("enabled", false)\n' +
       '            let httpEnabled = config.getPluginConfig("CapacitorHttp").getBoolean("enabled", false)\n' +
       '            try JSExport.exportCapacitorGlobalJS('],
      ['                                                 localUrl: localUrl)\n',
       '                                                 localUrl: localUrl,\n' +
       '                                                 cookiesEnabled: cookiesEnabled,\n' +
       '                                                 httpEnabled: httpEnabled)\n'],
    ],
  },
  {
    file: 'Capacitor/Capacitor/JSExport.swift',
    sha256: 'bd382c705fcd1a883de398568682c9c787aacb17ec8bd998c3e3a11150aae35e',
    replacements: [
      ['localUrl: String) throws {', 'localUrl: String, cookiesEnabled: Bool, httpEnabled: Bool) throws {'],
      [String.raw`window.WEBVIEW_SERVER_URL = '\(localUrl)';"`,
       String.raw`window.WEBVIEW_SERVER_URL = '\(localUrl)'; window.CapacitorNativeConfig = { cookiesEnabled: \(cookiesEnabled), httpEnabled: \(httpEnabled) };"`],
    ],
  },
  {
    file: 'Capacitor/Capacitor/assets/native-bridge.js',
    sha256: '48b589d954751db7ebad3f5ef6983b523f96bab4c2db0b0f85b8a311b0123a5e',
    replacements: [
      ['        const initLogger = (win, cap) => {\n', '        const initLogger = (win, cap) => {\n            var _a, _b;\n'],
      ['                    // Use prompt to synchronously get capacitor cookies config.\n' +
       '                    // https://stackoverflow.com/questions/29249132/wkwebview-complex-communication-between-javascript-native-code/49474323#49474323\n' +
       '                    const payload = {\n' +
       "                        type: 'CapacitorCookies.isEnabled',\n" +
       '                    };\n' +
       '                    const isCookiesEnabled = prompt(JSON.stringify(payload));\n' +
       "                    if (isCookiesEnabled === 'true') {\n",
       '                    if (((_a = win.CapacitorNativeConfig) === null || _a === void 0 ? void 0 : _a.cookiesEnabled) === true) {\n'],
      ['                    // Use prompt to synchronously get capacitor http config.\n' +
       '                    // https://stackoverflow.com/questions/29249132/wkwebview-complex-communication-between-javascript-native-code/49474323#49474323\n' +
       '                    const payload = {\n' +
       "                        type: 'CapacitorHttp',\n" +
       '                    };\n' +
       '                    const isHttpEnabled = prompt(JSON.stringify(payload));\n' +
       "                    if (isHttpEnabled === 'true') {\n",
       '                    if (((_b = win.CapacitorNativeConfig) === null || _b === void 0 ? void 0 : _b.httpEnabled) === true) {\n'],
    ],
  },
];

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const count = (source, text) => source.split(text).length - 1;
const samePath = (a, b) => process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b;
const inside = (root, file) => {
  const relative = path.relative(root, file);
  return relative !== '' && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
};

function ownedPath(root, file) {
  const absolute = path.resolve(file);
  if (!inside(root, absolute)) throw new Error('Native config target outside repository node_modules');
  let current = root;
  for (const part of path.relative(root, absolute).split(path.sep)) {
    current = path.join(current, part);
    if (fs.lstatSync(current).isSymbolicLink()) throw new Error('Native config refuses linked target paths');
  }
  if (!samePath(fs.realpathSync(absolute), absolute)) throw new Error('Native config realpath mismatch');
  return absolute;
}

function requireAbsent(file) {
  try { fs.lstatSync(file); } catch (error) { if (error.code === 'ENOENT') return; throw error; }
  throw new Error('Native config temporary source already exists');
}

function candidate(original, spec) {
  const crlf = original.includes('\r\n');
  if (crlf && /(?<!\r)\n/u.test(original)) throw new Error('Unsupported mixed native config source line endings');
  const source = original.replaceAll('\r\n', '\n');
  const complete = sha256(source) !== spec.sha256;
  let baseline = source;
  if (complete) {
    for (const [before, after] of [...spec.replacements].reverse()) {
      if (count(baseline, after) !== 1) throw new Error('Unsupported or partial native config source');
      baseline = baseline.replace(after, before);
    }
    if (sha256(baseline) !== spec.sha256) throw new Error('Unsupported native config source hash');
  }
  let updated = baseline;
  for (const [before, after] of spec.replacements) {
    if (count(updated, before) !== 1) throw new Error('Unsupported native config insertion anchor');
    updated = updated.replace(before, after);
  }
  if (complete && updated !== source) throw new Error('Unexpected native config patch placement');
  return { complete, updated: crlf ? updated.replaceAll('\n', '\r\n') : updated };
}

/** Không đổi settings hay cookie get/set; chỉ bỏ hai IPC cấu hình đồng bộ trước khi trang được phân tích. */
export function patchIosNativeConfig(packageDirectory = path.resolve('node_modules/@capacitor/ios')) {
  const cwd = path.resolve(process.cwd()), root = fs.realpathSync(cwd);
  if (!samePath(cwd, root)) throw new Error('Native config refuses linked repository paths');
  const nodeModules = path.join(root, 'node_modules');
  if (fs.lstatSync(nodeModules).isSymbolicLink() || !samePath(fs.realpathSync(nodeModules), nodeModules)) throw new Error('Native config refuses linked node_modules');
  const directory = ownedPath(nodeModules, packageDirectory);
  const metadata = JSON.parse(fs.readFileSync(ownedPath(nodeModules, path.join(directory, 'package.json')), 'utf8'));
  if (metadata.name !== '@capacitor/ios' || metadata.version !== '7.6.9') throw new Error('Unsupported native config SDK; expected @capacitor/ios 7.6.9');
  const plans = changes.map((spec) => {
    const file = ownedPath(nodeModules, path.join(directory, spec.file)), original = fs.readFileSync(file);
    const result = candidate(original.toString('utf8'), spec);
    const temporary = file + '.tutam-native-config.tmp', rollback = file + '.tutam-native-config.rollback';
    requireAbsent(temporary); requireAbsent(rollback);
    return { file, original, ...result, temporary, rollback, mode: fs.statSync(file).mode & 0o777 };
  });
  if (plans.every((plan) => plan.complete)) return false;
  if (plans.some((plan) => plan.complete)) throw new Error('Partial three-file native config patch');
  const created = [], replaced = [], retain = new Set();
  const stage = (file, bytes, mode) => {
    const descriptor = fs.openSync(file, 'wx', mode); created.push(file);
    try { fs.writeFileSync(descriptor, bytes); } finally { fs.closeSync(descriptor); }
  };
  try {
    for (const plan of plans) { stage(plan.rollback, plan.original, plan.mode); stage(plan.temporary, plan.updated, plan.mode); }
    for (const plan of plans) {
      ownedPath(nodeModules, plan.file);
      if (!fs.readFileSync(plan.file).equals(plan.original)) throw new Error('Native config source changed during preparation');
      fs.renameSync(plan.temporary, plan.file); created.splice(created.indexOf(plan.temporary), 1); replaced.push(plan);
    }
  } catch (error) {
    const failures = [error];
    for (const plan of replaced.reverse()) {
      try {
        ownedPath(nodeModules, plan.file); ownedPath(nodeModules, plan.rollback);
        fs.copyFileSync(plan.rollback, plan.file);
        if (!fs.readFileSync(plan.file).equals(plan.original)) throw new Error('Native config rollback byte verification failed');
      } catch (rollbackError) { retain.add(plan.rollback); failures.push(rollbackError); }
    }
    if (failures.length > 1) throw new AggregateError(failures, 'Native config rollback incomplete; original owned backups retained');
    throw error;
  } finally {
    for (const file of created) if (!retain.has(file)) fs.unlinkSync(file);
  }
  return true;
}
