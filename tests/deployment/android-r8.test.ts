import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('optimizes release code and resources by default while allowing explicit QA opt-out', () => {
  const gradle = readFileSync('android/app/build.gradle', 'utf8');
  expect(gradle).toContain("findProperty('enableReleaseR8')");
  expect(gradle).toContain('minifyEnabled releaseR8Enabled');
  expect(gradle).toContain("findProperty('enableReleaseR8') ?: 'true'");
  expect(gradle).toContain('shrinkResources releaseR8Enabled');
  expect(gradle).toContain("proguard-android-optimize.txt");
});

it('preserves runtime bridge annotations and stack trace locations without keeping the entire app', () => {
  const rules = readFileSync('android/app/proguard-rules.pro', 'utf8');
  expect(rules).toContain('-keepattributes RuntimeVisibleAnnotations,AnnotationDefault');
  expect(rules).toContain('-keepattributes SourceFile,LineNumberTable');
  expect(rules).toContain('-keep @interface com.getcapacitor.annotation.**');
  expect(rules).not.toMatch(/-keep\s+class\s+vn\.quangtu\.tutam\.\*\*/u);
});

it('enables R8 optimized resource shrinking and protects dynamically resolved Capacitor resources', () => {
  const props = readFileSync('android/gradle.properties', 'utf8');
  expect(props).toMatch(/^android\.r8\.optimizedResourceShrinking=true$/m);
  const keepXml = readFileSync('android/app/src/main/res/raw/keep.xml', 'utf8');
  expect(keepXml).toContain('xmlns:tools="http://schemas.android.com/tools"');
  expect(keepXml).toContain('@drawable/ic_notification_small');
  expect(keepXml).toContain('@drawable/ic_notification');
  expect(keepXml).toContain('@drawable/splash');
});
