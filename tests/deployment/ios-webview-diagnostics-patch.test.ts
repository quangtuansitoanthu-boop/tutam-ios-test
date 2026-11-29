/* Callback excerpts: Capacitor iOS 7.6.9, Drifty Co., MIT.
 * Full upstream MIT notice is retained in scripts/lib/ios-webview-diagnostics-patch.mjs. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, expect, it, vi } from 'vitest';

const legacySource = String.raw`import Foundation
import WebKit

open class WebViewDelegationHandler: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, UIScrollViewDelegate {
    // MARK: - WKNavigationDelegate
    open func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        // Reset the bridge on each navigation
        bridge?.reset()
    }

    open func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if case .initialLoad(let isOpaque) = webViewLoadingState {
            webView.isOpaque = isOpaque
            webViewLoadingState = .subsequentLoad
        }
        CAPLog.print("⚡️  WebView loaded")
    }

    open func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if case .initialLoad(let isOpaque) = webViewLoadingState {
            webView.isOpaque = isOpaque
            webViewLoadingState = .subsequentLoad
        }

        if let errorURL = bridge?.config.errorPathURL {
            webView.load(URLRequest(url: errorURL))
        }

        CAPLog.print("⚡️  WebView failed to load")
        CAPLog.print("⚡️  Error: " + error.localizedDescription)
    }

    open func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if let errorURL = bridge?.config.errorPathURL {
            webView.load(URLRequest(url: errorURL))
        }

        CAPLog.print("⚡️  WebView failed provisional navigation")
        CAPLog.print("⚡️  Error: " + error.localizedDescription)
    }

    open func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        CAPLog.print("⚡️  WebView process terminated")
        bridge?.reset()
        webView.reload()
    }

    func untouchedPolicy() { decisionHandler(.allow) }
}
`;

const relativeSwift = 'Capacitor/Capacitor/WebViewDelegationHandler.swift';
const roots: string[] = [];
const fixtureLinks: string[] = [];
function fixture(options: { outside?: boolean; crlf?: boolean; source?: string } = {}) {
  const root = fs.mkdtempSync(options.outside ? path.join(os.tmpdir(), 'tutam-wk-outside-') : path.resolve('node_modules/.tutam-wk-patch-test-'));
  roots.push(root);
  const directory = path.join(root, 'node_modules/@capacitor/ios');
  const swift = path.join(directory, relativeSwift);
  fs.mkdirSync(path.dirname(swift), { recursive: true });
  fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({ name: '@capacitor/ios', version: '7.6.9' }));
  const source = options.source ?? legacySource;
  fs.writeFileSync(swift, options.crlf ? source.replaceAll('\n', '\r\n') : source);
  return { root, directory, swift };
}
async function patch() {
  return (await import(pathToFileURL(path.resolve('scripts/lib/ios-webview-diagnostics-patch.mjs')).href))
    .patchIosWebViewDiagnostics as (directory?: string) => boolean;
}
function release(source: string) {
  return source.replace(/^[ \t]*#if DEBUG\n[\s\S]*?^[ \t]*#endif\n/gmu, '');
}
afterEach(() => {
  vi.restoreAllMocks();
  // Remove only the link entry before recursive fixture cleanup; never traverse its target.
  for (const link of fixtureLinks.splice(0)) {
    const absolute = path.resolve(link);
    if (!roots.some((root) => absolute.startsWith(path.resolve(root) + path.sep)) ||
        !fs.lstatSync(absolute).isSymbolicLink()) throw new Error('Unsafe fixture link cleanup');
    fs.unlinkSync(absolute);
  }
  for (const root of roots.splice(0)) {
    const absolute = path.resolve(root);
    const owned = path.resolve('node_modules');
    const temporary = path.resolve(os.tmpdir());
    const parent = path.dirname(absolute);
    if ((parent !== owned || !path.basename(absolute).startsWith('.tutam-wk-patch-test-')) &&
        (parent !== temporary || !path.basename(absolute).startsWith('tutam-wk-outside-'))) throw new Error('Unsafe fixture cleanup');
    fs.rmSync(absolute, { recursive: true, force: true });
  }
});

it('preserves every release byte and existing callback actions while observing six fixed phases', async () => {
  const value = fixture();
  expect((await patch())(value.directory)).toBe(true);
  const source = fs.readFileSync(value.swift, 'utf8');
  expect(release(source)).toBe(legacySource);
  expect(source).toContain('func untouchedPolicy() { decisionHandler(.allow) }');
  for (const phase of ['didStart', 'didCommit', 'didFinish', 'didFail', 'didFailProvisional', 'processTerminate']) {
    expect(source.match(new RegExp(`tuTapWebViewQA\\("${phase}"`, 'gu'))).toHaveLength(1);
  }
  for (const action of ['bridge?.reset()', 'webView.reload()', 'webView.load(URLRequest(url: errorURL))']) {
    expect(source.split(action).length).toBe(legacySource.split(action).length);
  }
  const helper = source.slice(source.indexOf('    #if DEBUG'), source.indexOf('    #endif'));
  expect(helper).toContain('arguments.contains("-tutam-qa-events")');
  expect(helper).toContain('Notification.Name("TuTapQANativeDiagnostic")');
  expect(helper).not.toMatch(/absoluteString|localizedDescription|userInfo\[|\.reload\(|\.load\(|Timer|DispatchQueue|navigationDelegate\s*=/u);
  const payload = helper.split('let payload: [String: Any] = [')[1].split('\n        ]')[0];
  expect([...payload.matchAll(/"(\w+)":/gu)].map((match) => match[1]).sort()).toEqual(
    ['type', 'phase', 'pid', 'uptime', 'schemeClass', 'pathClass', 'domain', 'errorCode'].sort());
});

it('patches the installed locked SDK on an owned copy without changing its existing policy', async () => {
  const original = fs.readFileSync(path.resolve('node_modules/@capacitor/ios', relativeSwift), 'utf8').replaceAll('\r\n', '\n');
  const value = fixture({ source: original });
  (await patch())(value.directory);
  expect(release(fs.readFileSync(value.swift, 'utf8'))).toBe(release(original));
});

it.each([false, true])('is byte-idempotent and retains line endings (CRLF=%s)', async (crlf) => {
  const value = fixture({ crlf });
  const apply = await patch();
  expect(apply(value.directory)).toBe(true);
  const once = fs.readFileSync(value.swift);
  expect(apply(value.directory)).toBe(false);
  expect(fs.readFileSync(value.swift)).toEqual(once);
  if (crlf) expect(once.toString()).not.toMatch(/(?<!\r)\n/u);
});

it.each(['version', 'callback', 'partial', 'duplicate', 'commit', 'mixed'])('fails closed without changing unexpected %s source', async (kind) => {
  const value = fixture();
  if (kind === 'version') fs.writeFileSync(path.join(value.directory, 'package.json'), JSON.stringify({ name: '@capacitor/ios', version: '8.0.0' }));
  const text = kind === 'callback' ? legacySource.replace('        bridge?.reset()', '        bridge?.reset(); unexpected()')
    : kind === 'partial' ? legacySource + '\n// tuTapWebViewQA\n'
    : kind === 'duplicate' ? legacySource + '\n    // MARK: - WKNavigationDelegate\n'
    : kind === 'commit' ? legacySource + '\n    open func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {}\n'
    : kind === 'mixed' ? legacySource.replace('import Foundation\n', 'import Foundation\r\n') : legacySource;
  fs.writeFileSync(value.swift, text);
  const before = fs.readFileSync(value.swift);
  const apply = await patch();
  expect(() => apply(value.directory)).toThrow();
  expect(fs.readFileSync(value.swift)).toEqual(before);
});

it('refuses outside-repository SDKs and linked source targets without modifying either', async () => {
  const outside = fixture({ outside: true });
  const owned = fixture();
  const baseline = fs.readFileSync(outside.swift);
  const apply = await patch();
  expect(() => apply(outside.directory)).toThrow(/outside repository/u);
  const ownedParent = path.dirname(owned.swift);
  const outsideParent = path.dirname(outside.swift);
  if (!path.resolve(ownedParent).startsWith(path.resolve(owned.root) + path.sep) ||
      !path.resolve(outsideParent).startsWith(path.resolve(outside.root) + path.sep)) throw new Error('Unsafe fixture link setup');
  fs.unlinkSync(owned.swift);
  if (process.platform === 'win32') {
    // Directory junctions exercise the same linked-component guard without symlink privileges.
    fs.rmdirSync(ownedParent);
    fs.symlinkSync(outsideParent, ownedParent, 'junction');
    fixtureLinks.push(ownedParent);
    expect(fs.realpathSync(ownedParent)).toBe(fs.realpathSync(outsideParent));
  } else {
    fs.symlinkSync(outside.swift, owned.swift, 'file');
    fixtureLinks.push(owned.swift);
    expect(fs.realpathSync(owned.swift)).toBe(fs.realpathSync(outside.swift));
  }
  expect(() => apply(owned.directory)).toThrow(/linked target/u);
  expect(fs.readFileSync(outside.swift)).toEqual(baseline);
});

it('preserves the original source if atomic replacement fails and never overwrites a preexisting temporary', async () => {
  const value = fixture();
  const apply = await patch();
  const before = fs.readFileSync(value.swift);
  const temporary = value.swift + '.tutam-webview-qa.tmp';
  fs.writeFileSync(temporary, 'owned sentinel');
  expect(() => apply(value.directory)).toThrow(/temporary source already exists/u);
  expect(fs.readFileSync(temporary, 'utf8')).toBe('owned sentinel');
  expect(fs.readFileSync(value.swift)).toEqual(before);
  fs.unlinkSync(temporary);
  vi.spyOn(fs, 'renameSync').mockImplementation(() => { throw new Error('simulated atomic rename failure'); });
  expect(() => apply(value.directory)).toThrow('simulated atomic rename failure');
  expect(fs.readFileSync(value.swift)).toEqual(before);
  expect(fs.existsSync(temporary)).toBe(false);
});

it('keeps the App receiver gated, exact-schema, finite/ranged and on the existing capped writer', () => {
  const bridge = fs.readFileSync('ios/App/App/TuTapBridgeViewController.swift', 'utf8');
  const receiver = bridge.slice(bridge.indexOf('    private func diagnosticInteger('), bridge.indexOf('    func recordNativeStartup('));
  expect(receiver).toContain('arguments.contains("-tutam-qa-events")');
  expect(receiver).toContain('keys.count == payload.count');
  expect(receiver.match(/CFGetTypeID\(number\) != CFBooleanGetTypeID\(\)/gu)).toHaveLength(2);
  expect(receiver).toContain('["c", "s", "i", "l", "q", "C", "S", "I", "L", "Q"].contains(String(cString: number.objCType))');
  expect(receiver).toContain('return Int(number.stringValue)');
  expect(receiver).toContain('["f", "d"].contains(String(cString: number.objCType))');
  expect(receiver).toContain('number.doubleValue.isFinite, number.doubleValue >= 0');
  for (const field of ['pid', 'status', 'errorCode']) expect(receiver).toContain(`diagnosticInteger(payload["${field}"])`);
  expect(receiver).toContain('diagnosticUptime(payload["uptime"])');
  expect(receiver).toContain('(-999999...999999).contains(code)');
  expect(receiver).toContain('(-1...4).contains(status)');
  expect(receiver).not.toMatch(/localizedDescription|absoluteString|NSLog|URLSession|Timer/u);
  expect(receiver).toContain('self.appendEvent(serialized)');
  expect(bridge).toContain('let limit: UInt64 = 256 * 1024');
  expect(bridge).toContain(') { [weak self] notification in');
  expect(bridge).toContain('NotificationCenter.default.removeObserver(observer)');
  expect(bridge.match(/addObserver\(/gu)).toHaveLength(3);
  expect(bridge).toContain('forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main');
  expect(bridge).toContain('forName: UIApplication.willResignActiveNotification, object: nil, queue: .main');
  expect(bridge).toContain('private var qaLifecycleObservers: [NSObjectProtocol] = []');
  expect(bridge).toContain('for observer in qaLifecycleObservers { NotificationCenter.default.removeObserver(observer) }');
});

const assetSwift = 'Capacitor/Capacitor/WebViewAssetHandler.swift';
function bootstrapFixture(options: { crlf?: boolean; outside?: boolean } = {}) {
  const sdk = path.resolve('node_modules/@capacitor/ios');
  const delegate = fs.readFileSync(path.join(sdk, relativeSwift), 'utf8').replaceAll('\r\n', '\n');
  const asset = fs.readFileSync(path.join(sdk, assetSwift), 'utf8').replaceAll('\r\n', '\n');
  const value = fixture({ ...options, source: delegate });
  const assetFile = path.join(value.directory, assetSwift);
  fs.writeFileSync(assetFile, options.crlf ? asset.replaceAll('\n', '\r\n') : asset);
  return { ...value, assetFile, files: [value.swift, assetFile] };
}
async function bootstrapPatch() {
  return (await import(pathToFileURL(path.resolve('scripts/lib/ios-webview-diagnostics-patch.mjs')).href))
    .patchIosBootstrapDiagnostics as (directory?: string) => boolean;
}
function assertNoBootstrapTemporaries(files: string[]) {
  for (const file of files) for (const suffix of ['.tmp', '.rollback']) {
    expect(fs.existsSync(file + '.tutam-bootstrap-qa' + suffix)).toBe(false);
  }
}

it.each([false, true])('explicit bootstrap patch preserves Release bytes and byte-idempotence for both SDK files (CRLF=%s)', async (crlf) => {
  const value = bootstrapFixture({ crlf });
  const before = value.files.map((file) => fs.readFileSync(file, 'utf8'));
  // Postinstall stays independent; it does not silently enable bootstrap observations.
  (await patch())(value.directory);
  for (const file of value.files) expect(fs.readFileSync(file, 'utf8')).not.toContain('tuTapBootstrap');
  const apply = await bootstrapPatch();
  expect(apply(value.directory)).toBe(true);
  const once = value.files.map((file) => fs.readFileSync(file));
  once.forEach((bytes, index) => {
    const source = bytes.toString('utf8');
    expect(release(source.replaceAll('\r\n', '\n'))).toBe(release(before[index].replaceAll('\r\n', '\n')));
    if (crlf) expect(source).not.toMatch(/(?<!\r)\n/u);
  });
  const delegate = once[0].toString().replaceAll('\r\n', '\n');
  for (const plugin of ['CapacitorCookies', 'CapacitorHttp']) {
    const kind = plugin === 'CapacitorCookies' ? 'cookiesEnabled' : 'httpEnabled';
    const entry = delegate.indexOf(`tuTapBootstrapPromptQA("entry", kind: "${kind}"`);
    const config = delegate.indexOf(`let pluginConfig = bridge!.config.getPluginConfig("${plugin}")`, entry);
    const complete = delegate.indexOf('completionHandler(String(pluginConfig.getBoolean("enabled", false)))', config);
    const returned = delegate.indexOf(`tuTapBootstrapPromptQA("completionReturned", kind: "${kind}"`, complete);
    expect(entry).toBeGreaterThan(0);
    expect(config).toBeGreaterThan(entry);
    expect(complete).toBeGreaterThan(config);
    expect(returned).toBeGreaterThan(complete);
  }
  expect(apply(value.directory)).toBe(false);
  value.files.forEach((file, index) => expect(fs.readFileSync(file)).toEqual(once[index]));
  assertNoBootstrapTemporaries(value.files);
});

it.each(['version', 'class', 'prompt', 'asset', 'stop', 'mixed', 'partial', 'duplicate'])('validates both bootstrap targets before writing unexpected %s source', async (kind) => {
  const value = bootstrapFixture();
  if (kind === 'version') fs.writeFileSync(path.join(value.directory, 'package.json'), JSON.stringify({ name: '@capacitor/ios', version: '8.0.0' }));
  const file = kind === 'prompt' || kind === 'partial' ? value.swift : value.assetFile;
  const source = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, kind === 'class' ? source.replace('open class WebViewAssetHandler: NSObject, WKURLSchemeHandler {', 'open class UnexpectedAssetHandler: NSObject, WKURLSchemeHandler {')
    : kind === 'prompt' ? source.replace('completionHandler(String(pluginConfig.getBoolean("enabled", false)))', 'completionHandler("unexpected")')
    : kind === 'asset' ? source.replace('            urlSchemeTask.didReceive(data)', '            unexpected(data)')
    : kind === 'stop' ? source.replace('        urlSchemeTask.stopped = true', '        urlSchemeTask.stopped = false')
    : kind === 'mixed' ? source.replace('import Foundation\n', 'import Foundation\r\n')
    : kind === 'partial' ? source + '\n// tuTapBootstrapAssetQA\n'
    : kind === 'duplicate' ? source + '\n    open func mimeTypeForExtension\n' : source);
  const before = value.files.map((name) => fs.readFileSync(name));
  const bootstrapApply = await bootstrapPatch();
  expect(() => bootstrapApply(value.directory)).toThrow();
  value.files.forEach((name, index) => expect(fs.readFileSync(name)).toEqual(before[index]));
  assertNoBootstrapTemporaries(value.files);
});

it('rejects an incomplete two-file bootstrap installation and preexisting temporaries in either target', async () => {
  const value = bootstrapFixture(), apply = await bootstrapPatch();
  for (const file of value.files) for (const suffix of ['.tmp', '.rollback']) {
    const temporary = file + '.tutam-bootstrap-qa' + suffix;
    const before = value.files.map((name) => fs.readFileSync(name));
    fs.writeFileSync(temporary, 'owned sentinel');
    expect(() => apply(value.directory)).toThrow(/temporary source already exists/u);
    value.files.forEach((name, index) => expect(fs.readFileSync(name)).toEqual(before[index]));
    expect(fs.readFileSync(temporary, 'utf8')).toBe('owned sentinel');
    fs.unlinkSync(temporary);
  }
  const asset = fs.readFileSync(value.assetFile);
  apply(value.directory);
  fs.writeFileSync(value.assetFile, asset);
  const before = value.files.map((file) => fs.readFileSync(file));
  expect(() => apply(value.directory)).toThrow(/Partial bootstrap SDK/u);
  value.files.forEach((file, index) => expect(fs.readFileSync(file)).toEqual(before[index]));
});

it('removes partial staging writes before any originals change and rolls back the first replacement if the second fails', async () => {
  const value = bootstrapFixture(), apply = await bootstrapPatch();
  const before = value.files.map((file) => fs.readFileSync(file));
  const write = fs.writeFileSync;
  let writes = 0;
  vi.spyOn(fs, 'writeFileSync').mockImplementation((...args) => {
    writes++;
    write(...args);
    if (writes === 4) throw new Error('simulated partial staging write failure');
  });
  expect(() => apply(value.directory)).toThrow('simulated partial staging write failure');
  value.files.forEach((file, index) => expect(fs.readFileSync(file)).toEqual(before[index]));
  assertNoBootstrapTemporaries(value.files);
  vi.restoreAllMocks();
  const rename = fs.renameSync;
  let renames = 0;
  vi.spyOn(fs, 'renameSync').mockImplementation((...args) => {
    if (++renames === 2) throw new Error('simulated second replacement failure');
    rename(...args);
  });
  expect(() => apply(value.directory)).toThrow('simulated second replacement failure');
  expect(renames).toBe(2);
  value.files.forEach((file, index) => expect(fs.readFileSync(file)).toEqual(before[index]));
  assertNoBootstrapTemporaries(value.files);
});

it('refuses an outside bootstrap package and a linked second SDK source before changing the first', async () => {
  const value = bootstrapFixture(), outside = bootstrapFixture({ outside: true }), apply = await bootstrapPatch();
  const before = value.files.map((file) => fs.readFileSync(file));
  expect(() => apply(outside.directory)).toThrow(/outside repository/u);
  const link = path.join(value.directory, 'Capacitor');
  if (!path.resolve(link).startsWith(path.resolve(value.root) + path.sep)) throw new Error('Unsafe owned link setup');
  // Both SDK sources share a directory; a junction exercises every parent component on Windows.
  if (!path.resolve(link + '-original').startsWith(path.resolve(value.root) + path.sep)) throw new Error('Unsafe owned link destination');
  fs.renameSync(link, link + '-original');
  fs.symlinkSync(path.join(outside.directory, 'Capacitor'), link, process.platform === 'win32' ? 'junction' : 'dir');
  fixtureLinks.push(link);
  expect(() => apply(value.directory)).toThrow(/linked target/u);
  value.files.forEach((file, index) => expect(fs.readFileSync(file.replace(link, link + '-original'))).toEqual(before[index]));
});

it('retains the exact original backup and reports incomplete rollback if the filesystem refuses recovery', async () => {
  const value = bootstrapFixture(), apply = await bootstrapPatch();
  const before = value.files.map((file) => fs.readFileSync(file));
  const rename = fs.renameSync;
  let renames = 0;
  vi.spyOn(fs, 'renameSync').mockImplementation((...args) => {
    if (++renames === 2) throw new Error('second replacement failed');
    rename(...args);
  });
  vi.spyOn(fs, 'copyFileSync').mockImplementation(() => { throw new Error('recovery write refused'); });
  expect(() => apply(value.directory)).toThrow(/rollback incomplete/u);
  expect(fs.readFileSync(value.swift + '.tutam-bootstrap-qa.rollback')).toEqual(before[0]);
  expect(fs.readFileSync(value.assetFile)).toEqual(before[1]);
  for (const file of value.files) expect(fs.existsSync(file + '.tutam-bootstrap-qa.tmp')).toBe(false);
});

it('limits bootstrap payloads to typed metadata, gates both senders and receiver, and leaves asset content private', async () => {
  const value = bootstrapFixture();
  (await bootstrapPatch())(value.directory);
  const delegate = fs.readFileSync(value.swift, 'utf8'), asset = fs.readFileSync(value.assetFile, 'utf8');
  const helpers = [delegate, asset].map((source) => source.slice(source.indexOf('    #if DEBUG\n    private func tuTapBootstrap'), source.indexOf('    #endif', source.indexOf('    #if DEBUG\n    private func tuTapBootstrap'))));
  const fields = [
    ['type', 'phase', 'kind', 'pid', 'uptime', 'mainThread', 'bridgePresent', 'presenterPresent', 'bridgeOwnsWebView', 'domain', 'errorCode'],
    ['type', 'phase', 'resource', 'pid', 'uptime', 'mainThread', 'bytes', 'mimeClass', 'domain', 'errorCode'],
  ];
  const bridge = fs.readFileSync('ios/App/App/TuTapBridgeViewController.swift', 'utf8');
  helpers.forEach((helper, index) => {
    expect(helper).toContain('arguments.contains("-tutam-qa-events")');
    expect(helper).not.toMatch(/NSLog|localizedDescription|absoluteString|\.headers|\.httpBody|defaultText|JSONSerialization|\.reload\(|\.load\(|DispatchQueue|Timer/u);
    const payload = helper.split('let payload: [String: Any] = [')[1].split('\n        ]')[0];
    expect([...payload.matchAll(/"(\w+)":/gu)].map((match) => match[1]).sort()).toEqual(fields[index].sort());
    const type = index === 0 ? 'native-bootstrap-prompt' : 'native-bootstrap-asset';
    const receiver = bridge.slice(bridge.indexOf(`} else if type == "${type}"`)).split('queueNativeDiagnostic(')[0];
    const receiverKeys = receiver.split('keys == Set([')[1].split('])')[0];
    expect([...receiverKeys.matchAll(/"(\w+)"/gu)].map((match) => match[1]).sort()).toEqual(fields[index].sort());
  });
  expect(helpers[1]).toContain('url.scheme == "capacitor", url.host == "localhost"');
  expect(helpers[1]).toContain('["", "/", "/index.html"].contains(url.path)');
  expect(helpers[1]).toContain('(-1...67_108_864).contains(bytes)');
  expect(bridge).toContain('CFGetTypeID(number) == CFBooleanGetTypeID()');
  expect(bridge).toContain('let mainThread = diagnosticBoolean(payload["mainThread"])');
  expect(bridge).toContain('phase == "failureReturned" || (domain == "none" && code == 0)');
  const debugEnd = bridge.indexOf('\n#endif');
  expect(bridge.indexOf('private struct TuTapQABootstrapPromptEvent')).toBeLessThan(debugEnd);
  expect(bridge.indexOf('private struct TuTapQABootstrapAssetEvent')).toBeLessThan(debugEnd);
  expect(bridge.indexOf('queueNativeDiagnostic(TuTapQABootstrapAssetEvent')).toBeLessThan(debugEnd);
});
