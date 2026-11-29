// Real Capacitor 7.6.9 bridge execution; upstream fix: ionic-team/capacitor#8688 (MIT).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { File } from 'node:buffer';
import { afterEach, expect, it, vi } from 'vitest';
import { patchIosNativeConfig } from '../../scripts/lib/ios-native-config-patch.mjs';
import { patchNativeHttp } from '../../scripts/lib/native-http-patch.mjs';
import { patchIosWebViewDiagnostics, patchIosBootstrapDiagnostics } from '../../scripts/lib/ios-webview-diagnostics-patch.mjs';

const sdk = path.resolve('node_modules/@capacitor/ios');
const bridgePath = 'Capacitor/Capacitor/CapacitorBridge.swift';
const exportPath = 'Capacitor/Capacitor/JSExport.swift';
const javascriptPath = 'Capacitor/Capacitor/assets/native-bridge.js';
type Flags = { cookiesEnabled?: unknown; httpEnabled?: unknown };
type Prompt = { type: string; action?: string; domain?: string };

function executeBridge(javascript: string, options: { flags?: Flags; globalScript?: string; platform?: 'ios' | 'android' | 'web' } = {}) {
  const prompts: Prompt[] = [], posts: Record<string, unknown>[] = [], androidCookieWrites: string[] = [], webRequests: string[] = [];
  const platform = options.platform ?? 'ios';
  class TestDocument {
    cookieValue = 'browser-cookie=present';
    get cookie() { return this.cookieValue; }
    set cookie(value: string) { this.cookieValue = value; }
    addEventListener() {}
    removeEventListener() {}
    dispatchEvent() { return true; }
  }
  class TestXHR {
    abort() {}
    getAllResponseHeaders() { return ''; }
    getResponseHeader() { return null; }
    open() {}
    send() {}
    setRequestHeader() {}
  }
  const document = new TestDocument();
  const originalFetch = async (resource: string | URL | Request) => {
    webRequests.push(typeof resource === 'string' ? resource : resource instanceof Request ? resource.url : resource.toString());
    return new Response('owned web response', { status: 200 });
  };
  const quiet = () => {};
  let context: vm.Context;
  const postMessage = (value: Record<string, unknown>) => {
    posts.push(value);
    if (value.pluginId === 'CapacitorHttp' && value.methodName === 'request') {
      vm.runInContext(`Capacitor.fromNative(${JSON.stringify({ callbackId: value.callbackId, success: true,
        data: { status: 200, headers: { 'Content-Type': 'text/plain' }, data: 'owned native response', url: 'https://example.invalid/owned' } })})`, context);
    }
  };
  const seed: Record<string, unknown> = {
    Document: TestDocument, HTMLDocument: TestDocument, document, navigator: {},
    Capacitor: { DEBUG: false, isLoggingEnabled: false, Plugins: {} }, WEBVIEW_SERVER_URL: 'capacitor://localhost',
    XMLHttpRequest: TestXHR, fetch: originalFetch, Headers, Request, Response, URL, URLSearchParams, ReadableStream, FormData, File,
    console: Object.fromEntries(['debug', 'error', 'info', 'log', 'trace', 'warn', 'groupCollapsed', 'groupEnd', 'dir', 'time', 'timeEnd'].map((name) => [name, quiet])),
    prompt: (raw: string) => {
      const value: Prompt = JSON.parse(raw); prompts.push(value);
      if (value.type === 'CapacitorCookies.isEnabled') return String(options.flags?.cookiesEnabled === true);
      if (value.type === 'CapacitorHttp') return String(options.flags?.httpEnabled === true);
      if (value.type === 'CapacitorCookies.get') return 'owned-native-cookie=value';
      if (value.type === 'CapacitorCookies.set') return '';
      throw new Error('Unexpected test prompt type');
    },
  };
  if (platform === 'ios') seed.webkit = { messageHandlers: { bridge: { postMessage } } };
  if (platform === 'android') {
    seed.androidBridge = { postMessage: (raw: string) => postMessage(JSON.parse(raw)) };
    seed.CapacitorCookiesAndroidInterface = { isEnabled: () => options.flags?.cookiesEnabled === true,
      setCookie: (_domain: string, action: string) => androidCookieWrites.push(action) };
    seed.CapacitorHttpAndroidInterface = { isEnabled: () => options.flags?.httpEnabled === true };
  }
  seed.window = seed;
  context = vm.createContext(seed);
  if (options.globalScript) vm.runInContext(options.globalScript, context, { timeout: 1000 });
  else if (options.flags) seed.CapacitorNativeConfig = options.flags;
  vm.runInContext(javascript, context, { timeout: 1000 });
  return { context, document, prompts, posts, androidCookieWrites, webRequests,
    cookiesPatched: Object.hasOwn(document, 'cookie'), httpPatched: context.fetch !== originalFetch,
    xhrPatched: context.XMLHttpRequest !== TestXHR };
}

const roots: string[] = [], links: string[] = [];
const files = [bridgePath, exportPath, javascriptPath];
const baselineHashes = [
  '89b49495f21eab485d73294eb69b5eb156ae53b79c2cf79d454f0220fa889e72',
  'bd382c705fcd1a883de398568682c9c787aacb17ec8bd998c3e3a11150aae35e',
  '48b589d954751db7ebad3f5ef6983b523f96bab4c2db0b0f85b8a311b0123a5e',
];
function originalSdkSource(relative: string, directory = sdk) {
  const source = fs.readFileSync(path.join(directory, relative), 'utf8').replaceAll('\r\n', '\n');
  const index = files.indexOf(relative);
  if (index < 0) return source;
  const hash = (value: string) => createHash('sha256').update(value).digest('hex');
  if (hash(source) === baselineHashes[index]) return source;
  // npm ci đã chạy postinstall: khôi phục fixture trong RAM theo diff upstream, không ghi SDK đang cài.
  let original = source;
  if (relative === bridgePath) original = source
    .replace('            let cookiesEnabled = config.getPluginConfig("CapacitorCookies").getBoolean("enabled", false)\n', '')
    .replace('            let httpEnabled = config.getPluginConfig("CapacitorHttp").getBoolean("enabled", false)\n', '')
    .replace('                                                 localUrl: localUrl,\n                                                 cookiesEnabled: cookiesEnabled,\n                                                 httpEnabled: httpEnabled)\n', '                                                 localUrl: localUrl)\n');
  if (relative === exportPath) original = source
    .replace('localUrl: String, cookiesEnabled: Bool, httpEnabled: Bool) throws {', 'localUrl: String) throws {')
    .replace(String.raw` window.CapacitorNativeConfig = { cookiesEnabled: \(cookiesEnabled), httpEnabled: \(httpEnabled) };`, '');
  if (relative === javascriptPath) {
    original = source.replace('        const initLogger = (win, cap) => {\n            var _a, _b;\n', '        const initLogger = (win, cap) => {\n');
    for (const [variable, property, name, type] of [['_a', 'cookiesEnabled', 'cookies', 'CapacitorCookies.isEnabled'], ['_b', 'httpEnabled', 'http', 'CapacitorHttp']]) {
      const title = name === 'cookies' ? 'Cookies' : 'Http';
      original = original.replace(`                    if (((${variable} = win.CapacitorNativeConfig) === null || ${variable} === void 0 ? void 0 : ${variable}.${property}) === true) {\n`,
        `                    // Use prompt to synchronously get capacitor ${name} config.\n` +
        '                    // https://stackoverflow.com/questions/29249132/wkwebview-complex-communication-between-javascript-native-code/49474323#49474323\n' +
        `                    const payload = {\n                        type: '${type}',\n                    };\n` +
        `                    const is${title}Enabled = prompt(JSON.stringify(payload));\n                    if (is${title}Enabled === 'true') {\n`);
    }
  }
  if (hash(original) !== baselineHashes[index]) throw new Error('Installed SDK does not match reviewed original or backport');
  return original;
}
function fixture(options: { outside?: boolean; crlf?: boolean } = {}) {
  const root = fs.mkdtempSync(options.outside ? path.join(os.tmpdir(), 'tutam-native-config-outside-') : path.resolve('node_modules/.tutam-native-config-test-'));
  roots.push(root);
  const directory = path.join(root, 'node_modules/@capacitor/ios');
  fs.mkdirSync(directory, { recursive: true });
  fs.copyFileSync(path.join(sdk, 'package.json'), path.join(directory, 'package.json'));
  for (const relative of [...files, 'Capacitor/Capacitor/Plugins/HttpRequestHandler.swift', 'Capacitor/Capacitor/WebViewDelegationHandler.swift']) {
    const file = path.join(directory, relative); fs.mkdirSync(path.dirname(file), { recursive: true });
    const source = originalSdkSource(relative);
    fs.writeFileSync(file, options.crlf ? source.replaceAll('\n', '\r\n') : source);
  }
  return { root, directory, paths: files.map((file) => path.join(directory, file)) };
}
function patchedFixture() { const value = fixture(); patchIosNativeConfig(value.directory); return value; }
function globalScript(directory: string, flags: Flags) {
  const line = fs.readFileSync(path.join(directory, exportPath), 'utf8').match(/        let data = "(.*)"/u)?.[1];
  if (!line) throw new Error('Missing SDK global script');
  return line.replaceAll('\\(isDebug)', 'false').replaceAll('\\(loggingEnabled)', 'false')
    .replaceAll('\\(localUrl)', 'capacitor://localhost').replaceAll('\\(cookiesEnabled)', String(flags.cookiesEnabled))
    .replaceAll('\\(httpEnabled)', String(flags.httpEnabled));
}
function expectNoTemporaries(paths: string[]) {
  for (const file of paths) for (const suffix of ['.tmp', '.rollback']) expect(fs.existsSync(file + '.tutam-native-config' + suffix)).toBe(false);
}
afterEach(() => {
  vi.restoreAllMocks();
  for (const link of links.splice(0)) {
    if (!roots.some((root) => path.resolve(link).startsWith(path.resolve(root) + path.sep)) || !fs.lstatSync(link).isSymbolicLink()) throw new Error('Unsafe fixture link cleanup');
    fs.unlinkSync(link);
  }
  for (const root of roots.splice(0)) {
    const absolute = path.resolve(root), parent = path.dirname(absolute);
    if ((parent !== path.resolve('node_modules') || !path.basename(root).startsWith('.tutam-native-config-test-')) &&
        (parent !== path.resolve(os.tmpdir()) || !path.basename(root).startsWith('tutam-native-config-outside-'))) throw new Error('Unsafe native config fixture cleanup');
    fs.rmSync(absolute, { recursive: true, force: true });
  }
});

it('uses native static flags without synchronous config prompts while executing the entire iOS SDK bridge', () => {
  const value = patchedFixture(), flags = { cookiesEnabled: true, httpEnabled: true };
  const source = fs.readFileSync(path.join(value.directory, javascriptPath), 'utf8');
  const result = executeBridge(source, { flags, globalScript: globalScript(value.directory, flags) });
  expect(result.cookiesPatched).toBe(true);
  expect(result.httpPatched).toBe(true);
  expect(result.prompts.filter((value) => ['CapacitorCookies.isEnabled', 'CapacitorHttp'].includes(value.type))).toEqual([]);
});

it.each([[false, false], [false, true], [true, false], [true, true]])('executes actual injected flags cookies=%s/http=%s without config prompts and preserves cookie/HTTP routing', async (cookiesEnabled, httpEnabled) => {
  const value = patchedFixture(), flags = { cookiesEnabled, httpEnabled };
  const source = fs.readFileSync(path.join(value.directory, javascriptPath), 'utf8');
  const result = executeBridge(source, { flags, globalScript: globalScript(value.directory, flags) });
  expect(result.cookiesPatched).toBe(cookiesEnabled);
  expect(result.httpPatched).toBe(httpEnabled);
  expect(result.xhrPatched).toBe(httpEnabled);
  expect(result.prompts).toEqual([]);
  expect(result.document.cookie).toBe(cookiesEnabled ? 'owned-native-cookie=value' : 'browser-cookie=present');
  result.document.cookie = 'owned-cookie=value; path=/';
  expect(result.prompts.map((entry) => entry.type)).toEqual(cookiesEnabled ? ['CapacitorCookies.get', 'CapacitorCookies.set'] : []);
  if (cookiesEnabled) expect(result.prompts[1].action).toBe('owned-cookie=value; path=/');
  const getResponse: Response = await vm.runInContext('fetch("https://example.invalid/owned")', result.context);
  expect(await getResponse.text()).toBe('owned web response');
  expect(new URL(result.webRequests[0]).pathname).toBe(httpEnabled ? '/_capacitor_http_interceptor_' : '/owned');
  expect(result.posts.some((entry) => entry.pluginId === 'CapacitorHttp')).toBe(false);
  const response: Response = await vm.runInContext('fetch("https://example.invalid/owned", { method: "POST" })', result.context);
  expect(await response.text()).toBe(httpEnabled ? 'owned native response' : 'owned web response');
  expect(result.posts.some((entry) => entry.pluginId === 'CapacitorHttp')).toBe(httpEnabled);
});

it.each([undefined, {}, { cookiesEnabled: 'true', httpEnabled: 'true' }, { cookiesEnabled: 1, httpEnabled: 1 }, { cookiesEnabled: null, httpEnabled: null }])('fails closed for missing/non-boolean injected config %j without restoring the blocking prompt', (flags) => {
  const value = patchedFixture();
  const result = executeBridge(fs.readFileSync(path.join(value.directory, javascriptPath), 'utf8'), { flags });
  expect(result.cookiesPatched).toBe(false);
  expect(result.httpPatched).toBe(false);
  expect(result.prompts).toEqual([]);
});

it.each(['android', 'web'] as const)('keeps the entire real SDK %s behavior unchanged for both native interface flags', async (platform) => {
  const value = patchedFixture();
  for (const enabled of [false, true]) {
    const options = { flags: { cookiesEnabled: enabled, httpEnabled: enabled }, platform };
    const before = executeBridge(originalSdkSource(javascriptPath), options);
    const after = executeBridge(fs.readFileSync(path.join(value.directory, javascriptPath), 'utf8'), options);
    for (const result of [before, after]) {
      expect(result.document.cookie).toBe('browser-cookie=present');
      result.document.cookie = 'owned-cookie=android';
    }
    expect([after.cookiesPatched, after.httpPatched, after.xhrPatched]).toEqual([before.cookiesPatched, before.httpPatched, before.xhrPatched]);
    expect(after.prompts).toEqual(before.prompts);
    expect(after.prompts).toEqual([]);
    expect(after.androidCookieWrites).toEqual(before.androidCookieWrites);
    for (const method of ['GET', 'POST']) {
      const request = `fetch("https://example.invalid/owned", { method: "${method}" })`;
      const beforeResponse: Response = await vm.runInContext(request, before.context);
      const afterResponse: Response = await vm.runInContext(request, after.context);
      expect(await afterResponse.text()).toBe(await beforeResponse.text());
      expect(afterResponse.status).toBe(beforeResponse.status);
    }
  }
});

it.each([false, true])('preserves line endings, composes with the HTTP patch and is byte-idempotent (CRLF=%s)', (crlf) => {
  const first = fixture({ crlf }), second = fixture({ crlf });
  patchNativeHttp(first.root); patchIosNativeConfig(first.directory);
  patchIosNativeConfig(second.directory); patchNativeHttp(second.root);
  first.paths.forEach((file, index) => {
    const once = fs.readFileSync(file);
    expect(once).toEqual(fs.readFileSync(second.paths[index]));
    if (crlf) expect(once.toString()).not.toMatch(/(?<!\r)\n/u);
  });
  const before = first.paths.map((file) => fs.readFileSync(file));
  expect(patchIosNativeConfig(first.directory)).toBe(false);
  first.paths.forEach((file, index) => expect(fs.readFileSync(file)).toEqual(before[index]));
  const relative = 'Capacitor/Capacitor/Plugins/HttpRequestHandler.swift';
  expect(fs.readFileSync(path.join(first.directory, relative))).toEqual(fs.readFileSync(path.join(second.directory, relative)));
  const delegate = 'Capacitor/Capacitor/WebViewDelegationHandler.swift';
  expect(fs.readFileSync(path.join(first.directory, delegate), 'utf8').replaceAll('\r\n', '\n')).toBe(fs.readFileSync(path.join(sdk, delegate), 'utf8').replaceAll('\r\n', '\n'));
  expectNoTemporaries(first.paths); expectNoTemporaries(second.paths);
});

it('preserves SDK code outside the upstream substitutions and injects config before exporting bridge code', () => {
  const value = patchedFixture();
  const bridge = fs.readFileSync(path.join(value.directory, bridgePath), 'utf8');
  expect(bridge.indexOf('let cookiesEnabled = config.getPluginConfig("CapacitorCookies").getBoolean("enabled", false)')).toBeLessThan(bridge.indexOf('try JSExport.exportCapacitorGlobalJS'));
  expect(bridge.indexOf('try JSExport.exportCapacitorGlobalJS')).toBeLessThan(bridge.indexOf('try JSExport.exportBridgeJS'));
  const exported = fs.readFileSync(path.join(value.directory, exportPath), 'utf8');
  expect(exported).toContain('cookiesEnabled: Bool, httpEnabled: Bool');
  expect(exported).toContain('injectionTime: .atDocumentStart, forMainFrameOnly: true');
  const original = originalSdkSource(javascriptPath);
  const patched = fs.readFileSync(path.join(value.directory, javascriptPath), 'utf8');
  const start = '                if (doPatchCookies) {';
  const end = '                // patch fetch / XHR on Android/iOS';
  expect(patched.slice(patched.indexOf(start), patched.indexOf(end))).toBe(original.slice(original.indexOf(start), original.indexOf(end)));
  const httpStart = '                if (doPatchHttp) {';
  expect(patched.slice(patched.indexOf(httpStart))).toBe(original.slice(original.indexOf(httpStart)));
  expect(fs.readFileSync('scripts/patch-google-auth.mjs', 'utf8')).toContain('patchIosNativeConfig();');
});

it('composes with default and explicitly enabled bootstrap diagnostics without removing legacy prompt handlers', () => {
  const value = fixture(), asset = 'Capacitor/Capacitor/WebViewAssetHandler.swift';
  fs.copyFileSync(path.join(sdk, asset), path.join(value.directory, asset));
  patchIosWebViewDiagnostics(value.directory); patchNativeHttp(value.root); patchIosNativeConfig(value.directory);
  const before = value.paths.map((file) => fs.readFileSync(file));
  expect(patchIosBootstrapDiagnostics(value.directory)).toBe(true);
  value.paths.forEach((file, index) => expect(fs.readFileSync(file)).toEqual(before[index]));
  expect(patchIosNativeConfig(value.directory)).toBe(false);
  const delegate = fs.readFileSync(path.join(value.directory, 'Capacitor/Capacitor/WebViewDelegationHandler.swift'), 'utf8');
  for (const type of ['CapacitorCookies.get', 'CapacitorCookies.set', 'CapacitorCookies.isEnabled', 'CapacitorHttp']) expect(delegate).toContain(`type == "${type}"`);
});

it.each(['version', 'name', 'first', 'last', 'duplicate', 'mixed', 'partial'])('rejects %s before modifying any of the three sources', (kind) => {
  const value = fixture();
  if (kind === 'version' || kind === 'name') fs.writeFileSync(path.join(value.directory, 'package.json'), JSON.stringify({ name: kind === 'name' ? '@other/ios' : '@capacitor/ios', version: kind === 'version' ? '8.0.0' : '7.6.9' }));
  const file = kind === 'first' ? value.paths[0] : value.paths[2];
  const source = fs.readFileSync(file, 'utf8');
  if (['first', 'last'].includes(kind)) fs.writeFileSync(file, source + '\n// unexpected source\n');
  if (kind === 'duplicate') fs.writeFileSync(file, source + '\n        const initLogger = (win, cap) => {\n');
  if (kind === 'mixed') fs.writeFileSync(file, source.replace('\n', '\r\n'));
  if (kind === 'partial') { patchIosNativeConfig(value.directory); fs.writeFileSync(file, source); }
  const before = value.paths.map((name) => fs.readFileSync(name));
  expect(() => patchIosNativeConfig(value.directory)).toThrow();
  value.paths.forEach((name, index) => expect(fs.readFileSync(name)).toEqual(before[index]));
  expectNoTemporaries(value.paths);
});

it('rejects outside or linked SDKs and preexisting staging/rollback entries before writes', () => {
  const outside = fixture({ outside: true }), value = fixture();
  expect(() => patchIosNativeConfig(outside.directory)).toThrow(/outside repository/u);
  for (const file of value.paths) for (const suffix of ['.tmp', '.rollback']) {
    const temporary = file + '.tutam-native-config' + suffix, before = value.paths.map((name) => fs.readFileSync(name));
    fs.writeFileSync(temporary, 'owned sentinel');
    expect(() => patchIosNativeConfig(value.directory)).toThrow(/temporary source already exists/u);
    value.paths.forEach((name, index) => expect(fs.readFileSync(name)).toEqual(before[index]));
    expect(fs.readFileSync(temporary, 'utf8')).toBe('owned sentinel'); fs.unlinkSync(temporary);
  }
  const parent = path.dirname(value.paths[2]), target = path.dirname(outside.paths[2]);
  const destination = parent + '-original';
  if (![parent, destination].every((file) => path.resolve(file).startsWith(path.resolve(value.root) + path.sep))) throw new Error('Unsafe fixture move');
  fs.renameSync(parent, destination); fs.symlinkSync(target, parent, process.platform === 'win32' ? 'junction' : 'dir'); links.push(parent);
  const before = value.paths.slice(0, 2).map((file) => fs.readFileSync(file));
  expect(() => patchIosNativeConfig(value.directory)).toThrow(/linked target/u);
  value.paths.slice(0, 2).forEach((file, index) => expect(fs.readFileSync(file)).toEqual(before[index]));
});

it('cleans partial stage writes and restores earlier SDK files if the final replacement fails', () => {
  const value = fixture(), before = value.paths.map((file) => fs.readFileSync(file));
  const write = fs.writeFileSync; let writes = 0;
  vi.spyOn(fs, 'writeFileSync').mockImplementation((...args) => { write(...args); if (++writes === 6) throw new Error('partial staged write'); });
  expect(() => patchIosNativeConfig(value.directory)).toThrow('partial staged write');
  value.paths.forEach((file, index) => expect(fs.readFileSync(file)).toEqual(before[index])); expectNoTemporaries(value.paths);
  vi.restoreAllMocks();
  const rename = fs.renameSync; let renames = 0;
  vi.spyOn(fs, 'renameSync').mockImplementation((...args) => { if (++renames === 3) throw new Error('third replacement failed'); rename(...args); });
  expect(() => patchIosNativeConfig(value.directory)).toThrow('third replacement failed');
  expect(renames).toBe(3);
  value.paths.forEach((file, index) => expect(fs.readFileSync(file)).toEqual(before[index])); expectNoTemporaries(value.paths);
});

it('retains exact recovery backups and reports a failed rollback rather than claiming unchanged sources', () => {
  const value = fixture(), before = value.paths.map((file) => fs.readFileSync(file));
  const rename = fs.renameSync; let renames = 0;
  vi.spyOn(fs, 'renameSync').mockImplementation((...args) => { if (++renames === 3) throw new Error('third replacement failed'); rename(...args); });
  vi.spyOn(fs, 'copyFileSync').mockImplementation(() => { throw new Error('recovery filesystem refused'); });
  expect(() => patchIosNativeConfig(value.directory)).toThrow(/rollback incomplete/u);
  for (const index of [0, 1]) expect(fs.readFileSync(value.paths[index] + '.tutam-native-config.rollback')).toEqual(before[index]);
  expect(fs.readFileSync(value.paths[2])).toEqual(before[2]);
});

it('records exact normalized SDK identities for the reviewed original and backport', () => {
  const value = patchedFixture();
  const hash = (file: string) => createHash('sha256').update(fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n')).digest('hex');
  expect(files.map((file) => createHash('sha256').update(originalSdkSource(file)).digest('hex'))).toEqual(baselineHashes);
  expect(files.map((file) => createHash('sha256').update(originalSdkSource(file, value.directory)).digest('hex'))).toEqual(baselineHashes);
  expect(value.paths.map(hash)).toEqual([
    'db3fe160fcc7b3339229cdd770a663b82b5192154a32e62b7dfda375d562d0c0',
    'ed51bb361ee7164a44384147bee5e50f772a6f71222b3da763b76f37e5c1c414',
    'eb681d6f5a1891fc0d4be88940b9cf2d46876470c7b26eefcb4e1bc1236f9179',
  ]);
});
