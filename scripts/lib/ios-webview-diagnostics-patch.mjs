/*
MIT License

Copyright (c) 2017-present Drifty Co.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

// Exact Capacitor iOS 7.6.9 callbacks; policy/plugin dispatch is not a patch target.
const callbacks = [
  ['didStart', `    open func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        // Reset the bridge on each navigation
        bridge?.reset()
    }`],
  ['didFinish', `    open func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if case .initialLoad(let isOpaque) = webViewLoadingState {
            webView.isOpaque = isOpaque
            webViewLoadingState = .subsequentLoad
        }
        CAPLog.print("⚡️  WebView loaded")
    }`],
  ['didFail', `    open func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if case .initialLoad(let isOpaque) = webViewLoadingState {
            webView.isOpaque = isOpaque
            webViewLoadingState = .subsequentLoad
        }

        if let errorURL = bridge?.config.errorPathURL {
            webView.load(URLRequest(url: errorURL))
        }

        CAPLog.print("⚡️  WebView failed to load")
        CAPLog.print("⚡️  Error: " + error.localizedDescription)
    }`],
  ['didFailProvisional', `    open func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if let errorURL = bridge?.config.errorPathURL {
            webView.load(URLRequest(url: errorURL))
        }

        CAPLog.print("⚡️  WebView failed provisional navigation")
        CAPLog.print("⚡️  Error: " + error.localizedDescription)
    }`],
  ['processTerminate', `    open func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        CAPLog.print("⚡️  WebView process terminated")
        bridge?.reset()
        webView.reload()
    }`],
];

const diagnosticHelper = `    #if DEBUG
    private func tuTapWebViewQA(_ phase: String, webView: WKWebView, error: Error? = nil) {
        guard ProcessInfo.processInfo.arguments.contains("-tutam-qa-events"),
              ["didStart", "didCommit", "didFinish", "didFail", "didFailProvisional", "processTerminate"].contains(phase) else { return }
        let url = webView.url
        let schemeClass: String
        if let scheme = url?.scheme {
            schemeClass = ["capacitor", "file", "http", "https"].contains(scheme) ? scheme : "other"
        } else { schemeClass = "none" }
        let pathClass: String
        if let path = url?.path {
            if path.isEmpty || path == "/" { pathClass = "root" }
            else if path == "/tu-tap/chep-kinh" { pathClass = "copy" }
            else { pathClass = "other" }
        } else { pathClass = "none" }
        let domain: String
        let code: Int
        if let nativeError = error as NSError? {
            let allowed = ["WKErrorDomain", "NSURLErrorDomain", "NSCocoaErrorDomain", "NSPOSIXErrorDomain"]
            domain = allowed.contains(nativeError.domain) ? nativeError.domain : "other"
            code = (-999999...999999).contains(nativeError.code) ? nativeError.code : 0
        } else { domain = "none"; code = 0 }
        let process = ProcessInfo.processInfo
        let pid = Int(process.processIdentifier)
        let uptime = process.systemUptime
        guard pid > 0, uptime.isFinite, uptime >= 0 else { return }
        let payload: [String: Any] = [
            "type": "native-navigation", "phase": phase, "pid": pid, "uptime": uptime,
            "schemeClass": schemeClass, "pathClass": pathClass, "domain": domain, "errorCode": code
        ]
        NotificationCenter.default.post(name: Notification.Name("TuTapQANativeDiagnostic"),
            object: nil, userInfo: payload)
    }

    open func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        tuTapWebViewQA("didCommit", webView: webView)
    }
    #endif
`;

const anchor = '    // MARK: - WKNavigationDelegate\n';
const classAnchor = 'open class WebViewDelegationHandler: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, UIScrollViewDelegate {';
const relativeSwift = 'Capacitor/Capacitor/WebViewDelegationHandler.swift';
const occurrences = (source, value) => source.split(value).length - 1;
const patchedCallback = ([phase, source]) => source.replace(' {\n', ' {\n        #if DEBUG\n' +
  `        tuTapWebViewQA("${phase}", webView: webView${phase.startsWith('didFail') ? ', error: error' : ''})\n` +
  '        #endif\n');
const samePath = (left, right) => process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right;
const inside = (root, file) => {
  const relative = path.relative(root, file);
  return relative !== '' && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
};

function ownedPath(nodeModules, file) {
  const resolved = path.resolve(file);
  if (!inside(nodeModules, resolved)) throw new Error('WebView diagnostics target outside repository node_modules');
  let current = nodeModules;
  for (const part of path.relative(nodeModules, resolved).split(path.sep)) {
    current = path.join(current, part);
    if (fs.lstatSync(current).isSymbolicLink()) throw new Error('WebView diagnostics refuses linked target paths');
  }
  const real = fs.realpathSync(resolved);
  if (!inside(nodeModules, real) || !samePath(real, resolved)) throw new Error('WebView diagnostics realpath outside owned scope');
  return real;
}

/** Passive, DEBUG/explicit-QA-only observations; all original WK callback bodies remain ordered. */
export function patchIosWebViewDiagnostics(packageDirectory = path.resolve('node_modules/@capacitor/ios')) {
  const cwd = path.resolve(process.cwd());
  const root = fs.realpathSync(cwd);
  if (!samePath(cwd, root)) throw new Error('WebView diagnostics refuses linked repository paths');
  const nodeModules = path.join(root, 'node_modules');
  if (fs.lstatSync(nodeModules).isSymbolicLink() || !samePath(fs.realpathSync(nodeModules), nodeModules)) {
    throw new Error('WebView diagnostics refuses linked repository node_modules');
  }
  const directory = ownedPath(nodeModules, packageDirectory);
  const packageFile = ownedPath(nodeModules, path.join(directory, 'package.json'));
  const swiftFile = ownedPath(nodeModules, path.join(directory, relativeSwift));
  const metadata = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
  if (metadata.name !== '@capacitor/ios' || metadata.version !== '7.6.9') {
    throw new Error('Unsupported WebView SDK; expected @capacitor/ios 7.6.9');
  }
  const original = fs.readFileSync(swiftFile, 'utf8');
  const crlf = original.includes('\r\n');
  if (crlf && /(?<!\r)\n/u.test(original)) throw new Error('Unsupported mixed WebView source line endings');
  const source = original.replaceAll('\r\n', '\n');
  const complete = occurrences(source, diagnosticHelper) === 1 && callbacks.every((item) => occurrences(source, patchedCallback(item)) === 1);
  let baseline = source;
  if (complete) {
    baseline = baseline.replace(diagnosticHelper, '');
    for (const item of callbacks) baseline = baseline.replace(patchedCallback(item), item[1]);
  }
  if (occurrences(baseline, classAnchor) !== 1 || occurrences(baseline, anchor) !== 1 ||
      callbacks.some(([, value]) => occurrences(baseline, value) !== 1 || occurrences(baseline, value.split('\n')[0]) !== 1) ||
      baseline.includes('tuTapWebViewQA') || baseline.includes('TuTapQANativeDiagnostic') ||
      /didCommit\s+navigation\s*:/u.test(baseline)) {
    throw new Error('Unsupported partial or unexpected WebView diagnostic source');
  }
  if (complete) return false;
  let updated = source.replace(anchor, anchor + diagnosticHelper);
  for (const item of callbacks) updated = updated.replace(item[1], patchedCallback(item));
  if (crlf) updated = updated.replaceAll('\n', '\r\n');
  const temporary = swiftFile + '.tutam-webview-qa.tmp';
  if (fs.existsSync(temporary)) throw new Error('WebView diagnostics temporary source already exists');
  let created = false;
  try {
    fs.writeFileSync(temporary, updated, { flag: 'wx', mode: fs.statSync(swiftFile).mode & 0o777 });
    created = true;
    fs.renameSync(temporary, swiftFile);
    created = false;
  } finally {
    if (created) fs.unlinkSync(temporary);
  }
  return true;
}

// Chẩn đoán bootstrap chỉ được CI gọi riêng sau patch mặc định; không chạy từ postinstall.
const bootstrapPromptHelper = String.raw`    #if DEBUG
    private func tuTapBootstrapPromptQA(_ phase: String, kind: String, webView: WKWebView) {
        guard ProcessInfo.processInfo.arguments.contains("-tutam-qa-events"),
              ((["cookiesEnabled", "httpEnabled"].contains(kind) && ["entry", "completionReturned"].contains(phase))
               || (kind == "other" && ["fallback", "noPresenter"].contains(phase))) else { return }
        let process = ProcessInfo.processInfo
        let payload: [String: Any] = [
            "type": "native-bootstrap-prompt", "phase": phase, "kind": kind,
            "pid": Int(process.processIdentifier), "uptime": process.systemUptime,
            "mainThread": Thread.isMainThread, "bridgePresent": bridge != nil,
            "presenterPresent": bridge?.viewController != nil, "bridgeOwnsWebView": bridge?.webView === webView,
            "domain": "none", "errorCode": 0
        ]
        NotificationCenter.default.post(name: Notification.Name("TuTapQANativeDiagnostic"), object: nil, userInfo: payload)
    }
    #endif
`;

const bootstrapAssetHelper = String.raw`    #if DEBUG
    private func tuTapBootstrapAssetQA(_ phase: String, task: WKURLSchemeTask, bytes: Int = -1,
                                      mimeType: String? = nil, error: Error? = nil) {
        guard ProcessInfo.processInfo.arguments.contains("-tutam-qa-events"),
              ["entry", "readReturned", "responseReturned", "dataReturned", "finishReturned", "failureReturned", "stopped"].contains(phase),
              let url = task.request.url, url.scheme == "capacitor", url.host == "localhost",
              ["", "/", "/index.html"].contains(url.path), (-1...67_108_864).contains(bytes) else { return }
        let failure = error as NSError?
        let domain = failure.map { ["NSCocoaErrorDomain", "NSPOSIXErrorDomain", "NSURLErrorDomain", "WKErrorDomain"].contains($0.domain) ? $0.domain : "other" } ?? "none"
        let code = failure?.code ?? 0
        guard (-999999...999999).contains(code) else { return }
        let process = ProcessInfo.processInfo
        let payload: [String: Any] = [
            "type": "native-bootstrap-asset", "phase": phase,
            "resource": url.path == "/index.html" ? "index" : "root",
            "pid": Int(process.processIdentifier), "uptime": process.systemUptime, "mainThread": Thread.isMainThread,
            "bytes": bytes, "mimeClass": mimeType.map { $0 == "text/html" ? "html" : "other" } ?? "unknown",
            "domain": domain, "errorCode": code
        ]
        NotificationCenter.default.post(name: Notification.Name("TuTapQANativeDiagnostic"), object: nil, userInfo: payload)
    }
    #endif
`;

const debugBootstrapCall = (indent, call) => `${indent}#if DEBUG\n${indent}${call}\n${indent}#endif\n`;
const promptStart = '    open func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt';
const assetStart = '    open func webView(_ webView: WKWebView, start urlSchemeTask';
const assetStop = '    open func webView(_ webView: WKWebView, stop urlSchemeTask';
const bootstrapPromptInsertions = ['CapacitorCookies', 'CapacitorHttp'].flatMap((plugin) => {
  const kind = plugin === 'CapacitorCookies' ? 'cookiesEnabled' : 'httpEnabled';
  const type = plugin === 'CapacitorCookies' ? 'CapacitorCookies.isEnabled' : plugin;
  return [
    [`                    } else if type == "${type}" {\n`, debugBootstrapCall('                        ', `tuTapBootstrapPromptQA("entry", kind: "${kind}", webView: webView)`) ],
    [`                        let pluginConfig = bridge!.config.getPluginConfig("${plugin}")\n` +
     '                        completionHandler(String(pluginConfig.getBoolean("enabled", false)))\n',
     debugBootstrapCall('                        ', `tuTapBootstrapPromptQA("completionReturned", kind: "${kind}", webView: webView)`) ],
  ];
});
bootstrapPromptInsertions.push(
  ['        } catch {\n            // Continue with regular prompt\n        }\n',
   debugBootstrapCall('        ', 'tuTapBootstrapPromptQA("fallback", kind: "other", webView: webView)')],
  ['        guard let viewController = bridge?.viewController else {\n',
   debugBootstrapCall('            ', 'tuTapBootstrapPromptQA("noPresenter", kind: "other", webView: webView)')],
);
const assetCall = (phase, suffix = '') => `tuTapBootstrapAssetQA("${phase}", task: urlSchemeTask${suffix})`;
const bootstrapAssetInsertions = [
  ['    open func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {\n', debugBootstrapCall('        ', assetCall('entry'))],
  ...['                data = fileHandle.readData(ofLength: rangeLength)\n',
      '                        data = try Data(contentsOf: fileUrl, options: Data.ReadingOptions.mappedIfSafe)\n',
      '                        data = try Data(contentsOf: fileUrl)\n'].map((anchor) => [anchor,
    debugBootstrapCall(anchor.match(/^ */u)[0], assetCall('readReturned', ', bytes: data.count, mimeType: mimeType'))]),
  ...['                urlSchemeTask.didReceive(response!)\n', '                    urlSchemeTask.didReceive(urlResponse)\n',
      '                    urlSchemeTask.didReceive(httpResponse!)\n'].map((anchor) => [anchor,
    debugBootstrapCall(anchor.match(/^ */u)[0], assetCall('responseReturned', ', bytes: data.count, mimeType: mimeType'))]),
  ['            urlSchemeTask.didReceive(data)\n', debugBootstrapCall('            ', assetCall('dataReturned', ', bytes: data.count, mimeType: mimeType'))],
  ['            urlSchemeTask.didFailWithError(error)\n', debugBootstrapCall('            ', assetCall('failureReturned', ', error: error'))],
  ['        urlSchemeTask.didFinish()\n', debugBootstrapCall('        ', assetCall('finishReturned'))],
];
const bootstrapStopInsertions = [
  ['    open func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {\n', debugBootstrapCall('        ', assetCall('stopped'))],
];
const bootstrapTargets = [
  { relative: relativeSwift, classAnchor, helper: bootstrapPromptHelper, blocks: [
    { start: promptStart, end: '    open func webView(_ webView: WKWebView, createWebViewWith',
      sha: '15cc99e8686c4bcd6e16457dbe5e22bbbb86fae0f471eadd9889a22fdea46ce6', insertions: bootstrapPromptInsertions },
  ] },
  { relative: 'Capacitor/Capacitor/WebViewAssetHandler.swift',
    classAnchor: 'open class WebViewAssetHandler: NSObject, WKURLSchemeHandler {', helper: bootstrapAssetHelper, blocks: [
    { start: assetStart, end: assetStop, sha: '7f71bc1a6f9266a7b3148dc94de83811bf7f08e87d6b6f8055cfd46a336e274e', insertions: bootstrapAssetInsertions },
    { start: assetStop, end: '    open func mimeTypeForExtension', sha: '176e13f6296560e5be3da86e73ea16e46ab5f927e7bcb1fe0b34e256341d4647', insertions: bootstrapStopInsertions },
  ] },
];

function bootstrapCandidate(original, target) {
  const crlf = original.includes('\r\n');
  if (crlf && /(?<!\r)\n/u.test(original)) throw new Error('Unsupported mixed bootstrap source line endings');
  const source = original.replaceAll('\r\n', '\n');
  const parts = [target.helper, ...target.blocks.flatMap((block) => block.insertions.map(([, code]) => code))];
  const counts = new Map();
  for (const code of parts) counts.set(code, (counts.get(code) ?? 0) + 1);
  const complete = source.includes('tuTapBootstrap');
  let baseline = source;
  if (complete) {
    for (const [code, count] of counts) {
      if (occurrences(baseline, code) !== count) throw new Error('Partial or unexpected bootstrap diagnostics');
      baseline = baseline.split(code).join('');
    }
  }
  if (baseline.includes('tuTapBootstrap') || baseline.includes('native-bootstrap-')) throw new Error('Unexpected bootstrap source marker');
  if (occurrences(baseline, target.classAnchor) !== 1) throw new Error('Unsupported bootstrap SDK class');
  let candidate = baseline;
  for (const [index, block] of target.blocks.entries()) {
    if (occurrences(baseline, block.start) !== 1 || occurrences(baseline, block.end) !== 1) throw new Error('Unsupported bootstrap callback boundaries');
    const start = baseline.indexOf(block.start), end = baseline.indexOf(block.end, start);
    if (end <= start) throw new Error('Unsupported bootstrap callback order');
    const before = baseline.slice(start, end);
    if (createHash('sha256').update(before).digest('hex') !== block.sha) throw new Error('Unsupported Capacitor 7.6.9 bootstrap callback');
    let after = before;
    for (const [anchor, code] of block.insertions) {
      if (occurrences(after, anchor) !== 1) throw new Error('Unsupported bootstrap insertion anchor');
      after = after.replace(anchor, anchor + code);
    }
    candidate = candidate.replace(before, (index === 0 ? target.helper : '') + after);
  }
  if (complete && candidate !== source) throw new Error('Unexpected placement of bootstrap diagnostics');
  return { complete, updated: crlf ? candidate.replaceAll('\n', '\r\n') : candidate };
}

function bootstrapTemporaryAbsent(file) {
  try { fs.lstatSync(file); } catch (error) { if (error.code === 'ENOENT') return; throw error; }
  throw new Error('Bootstrap diagnostics temporary source already exists');
}

/** CI-only opt-in. Prepare both owned sources before replacing either; default patch remains unchanged. */
export function patchIosBootstrapDiagnostics(packageDirectory = path.resolve('node_modules/@capacitor/ios')) {
  const cwd = path.resolve(process.cwd()), root = fs.realpathSync(cwd);
  if (!samePath(cwd, root)) throw new Error('Bootstrap diagnostics refuses linked repository paths');
  const nodeModules = path.join(root, 'node_modules');
  if (fs.lstatSync(nodeModules).isSymbolicLink() || !samePath(fs.realpathSync(nodeModules), nodeModules)) throw new Error('Bootstrap diagnostics refuses linked node_modules');
  const directory = ownedPath(nodeModules, packageDirectory);
  const metadata = JSON.parse(fs.readFileSync(ownedPath(nodeModules, path.join(directory, 'package.json')), 'utf8'));
  if (metadata.name !== '@capacitor/ios' || metadata.version !== '7.6.9') throw new Error('Unsupported bootstrap SDK; expected @capacitor/ios 7.6.9');
  const plans = bootstrapTargets.map((target) => {
    const file = ownedPath(nodeModules, path.join(directory, target.relative));
    const original = fs.readFileSync(file), candidate = bootstrapCandidate(original.toString('utf8'), target);
    const temporary = file + '.tutam-bootstrap-qa.tmp', rollback = file + '.tutam-bootstrap-qa.rollback';
    bootstrapTemporaryAbsent(temporary);
    bootstrapTemporaryAbsent(rollback);
    return { file, original, ...candidate, temporary, rollback, mode: fs.statSync(file).mode & 0o777 };
  });
  if (plans.every((plan) => plan.complete)) return false;
  if (plans.some((plan) => plan.complete)) throw new Error('Partial bootstrap SDK diagnostics');
  const created = [], replaced = [], retain = new Set();
  const stage = (file, data, mode) => {
    const descriptor = fs.openSync(file, 'wx', mode);
    created.push(file);
    try { fs.writeFileSync(descriptor, data); } finally { fs.closeSync(descriptor); }
  };
  try {
    for (const plan of plans) {
      stage(plan.rollback, plan.original, plan.mode);
      stage(plan.temporary, plan.updated, plan.mode);
    }
    for (const plan of plans) {
      ownedPath(nodeModules, plan.file);
      if (!fs.readFileSync(plan.file).equals(plan.original)) throw new Error('Bootstrap source changed during preparation');
      fs.renameSync(plan.temporary, plan.file);
      created.splice(created.indexOf(plan.temporary), 1);
      replaced.push(plan);
    }
  } catch (error) {
    const failures = [error];
    for (const plan of replaced.reverse()) {
      try {
        ownedPath(nodeModules, plan.file);
        ownedPath(nodeModules, plan.rollback);
        fs.copyFileSync(plan.rollback, plan.file);
        if (!fs.readFileSync(plan.file).equals(plan.original)) throw new Error('Bootstrap rollback byte verification failed');
      } catch (rollbackError) { retain.add(plan.rollback); failures.push(rollbackError); }
    }
    if (failures.length > 1) throw new AggregateError(failures, 'Bootstrap rollback incomplete; original owned backups retained');
    throw error;
  } finally {
    for (const file of created) if (!retain.has(file)) fs.unlinkSync(file);
  }
  return true;
}
