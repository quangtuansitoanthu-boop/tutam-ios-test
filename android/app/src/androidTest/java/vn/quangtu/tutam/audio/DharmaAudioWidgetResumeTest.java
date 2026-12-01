package vn.quangtu.tutam.audio;

import static org.junit.Assert.*;
import android.content.Context;
import android.content.ContextWrapper;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.exoplayer.upstream.DefaultLoadErrorHandlingPolicy;
import androidx.media3.session.MediaController;
import androidx.media3.session.MediaSession;
import com.google.common.util.concurrent.ListenableFuture;
import com.google.common.util.concurrent.SettableFuture;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class DharmaAudioWidgetResumeTest {
    private static final class CacheChunkCall extends PluginCall {
        final CountDownLatch finished = new CountDownLatch(1);
        final AtomicInteger resolved = new AtomicInteger();
        final AtomicInteger rejected = new AtomicInteger();
        Exception failure;
        CacheChunkCall(JSObject options) { super(null, "DharmaAudio", "cache-rename-audit", "cacheChunk", options); }
        @Override public void resolve() { resolved.incrementAndGet(); finished.countDown(); }
        @Override public void resolve(JSObject result) { resolved.incrementAndGet(); finished.countDown(); }
        @Override public void reject(String message, String code, Exception error, JSObject data) {
            failure = error; rejected.incrementAndGet(); finished.countDown();
        }
    }

    @Test public void cacheRenamePermissionFailurePreservesCompletedBytesAndRetriesPartial() throws Exception {
        Context target = InstrumentationRegistry.getInstrumentation().getTargetContext();
        assertTrue("Only the isolated QA package may exercise a filesystem fault", target.getPackageName().endsWith(".securityqa"));
        assertEquals(android.content.pm.PackageManager.PERMISSION_DENIED,
            target.checkSelfPermission(android.Manifest.permission.INTERNET));
        assertEquals("Filesystem permissions must be tested under the real QA app UID",
            target.getApplicationInfo().uid, android.os.Process.myUid());
        android.appwidget.AppWidgetManager widgets = android.appwidget.AppWidgetManager.getInstance(target);
        assertNotNull(widgets);
        for (Class<?> owner : new Class<?>[]{DharmaAudioWidgetProvider.Small.class,
                DharmaAudioWidgetProvider.Medium.class, DharmaAudioWidgetProvider.Large.class}) {
            assertEquals("No QA launcher instance may share this fault test", 0,
                widgets.getAppWidgetIds(new android.content.ComponentName(target, owner)).length);
        }
        File cache = target.getCacheDir().getCanonicalFile();
        File directory = new File(cache, "cache-rename-fault-" + java.util.UUID.randomUUID()).getCanonicalFile();
        assertEquals(cache, directory.getParentFile());
        assertTrue(directory.mkdir());
        File mediaDirectory = new File(directory, "dharmatalks").getCanonicalFile();
        assertEquals(directory, mediaDirectory.getParentFile());
        Context isolated = new ContextWrapper(target) {
            @Override public Context getApplicationContext() { return this; }
            @Override public File getCacheDir() { return directory; }
        };
        DharmaAudioPlugin plugin = new DharmaAudioPlugin() {
            @Override public Context getContext() { return isolated; }
        };
        String key = "qa-cache-rename-" + java.util.UUID.randomUUID();
        StringBuilder digest = new StringBuilder();
        for (byte value : java.security.MessageDigest.getInstance("SHA-256").digest(key.getBytes(StandardCharsets.UTF_8))) {
            digest.append(String.format(java.util.Locale.ROOT, "%02x", value));
        }
        File completed = new File(mediaDirectory, digest + ".audio");
        File partial = new File(mediaDirectory, digest + ".partial");
        File unrelated = new File(mediaDirectory, "unrelated.audio");
        byte[] oldBytes = "previous completed audio fixture".getBytes(StandardCharsets.UTF_8);
        byte[] newBytes = "replacement audio fixture awaiting atomic commit".getBytes(StandardCharsets.UTF_8);
        byte[] unrelatedBytes = "unrelated cache fixture".getBytes(StandardCharsets.UTF_8);
        try {
            assertTrue(mediaDirectory.mkdir());
            java.nio.file.Files.write(completed.toPath(), oldBytes);
            java.nio.file.Files.write(partial.toPath(), new byte[0]);
            java.nio.file.Files.write(unrelated.toPath(), unrelatedBytes);
            assertTrue("The existing partial must remain writable after the directory becomes read-only", partial.canWrite());
            assertEquals(directory, mediaDirectory.getCanonicalFile().getParentFile());
            // Only this verified UUID fixture directory loses write permission. Opening an existing
            // writable partial still works; replacing its directory entry must fail in the real OS.
            android.system.Os.chmod(mediaDirectory.getAbsolutePath(), 0500);
            CacheChunkCall blocked = new CacheChunkCall(new JSObject().put("key", key).put("offset", 0)
                .put("data", android.util.Base64.encodeToString(newBytes, android.util.Base64.NO_WRAP)).put("last", true));
            plugin.cacheChunk(blocked);
            assertTrue("cacheChunk must settle its failed commit", blocked.finished.await(2, TimeUnit.SECONDS));
            assertEquals(0, blocked.resolved.get());
            assertEquals(1, blocked.rejected.get());
            assertTrue("The failure must be the real native rename, not an earlier file-write failure", blocked.failure instanceof android.system.ErrnoException);
            assertEquals(android.system.OsConstants.EACCES, ((android.system.ErrnoException) blocked.failure).errno);
            assertArrayEquals("Failed replacement must retain the previous completed bytes", oldBytes, java.nio.file.Files.readAllBytes(completed.toPath()));
            assertArrayEquals("The finished partial must remain retryable", newBytes, java.nio.file.Files.readAllBytes(partial.toPath()));
            assertArrayEquals(unrelatedBytes, java.nio.file.Files.readAllBytes(unrelated.toPath()));

            android.system.Os.chmod(mediaDirectory.getAbsolutePath(), 0700);
            CacheChunkCall retry = new CacheChunkCall(new JSObject().put("key", key).put("offset", newBytes.length)
                .put("data", "").put("last", true));
            plugin.cacheChunk(retry);
            assertTrue("Retrying the same finished partial must settle", retry.finished.await(2, TimeUnit.SECONDS));
            assertEquals(1, retry.resolved.get());
            assertEquals(0, retry.rejected.get());
            assertNull(retry.failure);
            assertArrayEquals("Restored directory access must atomically commit the new bytes", newBytes, java.nio.file.Files.readAllBytes(completed.toPath()));
            assertFalse(partial.exists());
            assertArrayEquals(unrelatedBytes, java.nio.file.Files.readAllBytes(unrelated.toPath()));
        } finally {
            assertEquals(cache, directory.getCanonicalFile().getParentFile());
            assertEquals(directory, mediaDirectory.getCanonicalFile().getParentFile());
            if (mediaDirectory.isDirectory()) {
                android.system.Os.chmod(mediaDirectory.getAbsolutePath(), 0700);
                File[] files = mediaDirectory.listFiles();
                assertNotNull(files);
                for (File file : files) {
                    assertEquals(mediaDirectory, file.getCanonicalFile().getParentFile());
                    assertTrue(file.delete());
                }
                assertTrue(mediaDirectory.delete());
            }
            assertTrue(directory.delete());
        }
    }

    private static final class ConnectionCall extends PluginCall {
        final CountDownLatch finished = new CountDownLatch(1);
        JSObject result;
        String error;
        ConnectionCall() { super(null, "DharmaAudio", "audit", "getState", new JSObject()); }
        @Override public void resolve(JSObject result) { this.result = result; finished.countDown(); }
        @Override public void reject(String message, String code, Exception error, JSObject data) {
            this.error = message; finished.countDown();
        }
    }

    @Test public void failedFutureIsRetiredAndTheNextInjectedLocalSessionConnectionCanExecute() throws Exception {
        Context target = InstrumentationRegistry.getInstrumentation().getTargetContext();
        File directory = new File(target.getCacheDir(), "controller-retry-audit-" + java.util.UUID.randomUUID());
        assertTrue(directory.mkdir());
        java.util.Set<String> preferences = java.util.Collections.synchronizedSet(new java.util.HashSet<>());
        Context isolated = new ContextWrapper(target) {
            @Override public Context getApplicationContext() { return this; }
            @Override public File getNoBackupFilesDir() { return directory; }
            @Override public File getFilesDir() { return directory; }
            @Override public File getCacheDir() { return directory; }
            @Override public android.content.SharedPreferences getSharedPreferences(String name, int mode) {
                String key = directory.getName() + "-" + name;
                preferences.add(key);
                return target.getSharedPreferences(key, mode);
            }
        };
        AtomicReference<ExoPlayer> playerRef = new AtomicReference<>();
        AtomicReference<MediaSession> sessionRef = new AtomicReference<>();
        AtomicReference<ListenableFuture<MediaController>> futureRef = new AtomicReference<>();
        AtomicReference<DharmaAudioPlugin> pluginRef = new AtomicReference<>();
        java.util.concurrent.atomic.AtomicBoolean adopted = new java.util.concurrent.atomic.AtomicBoolean();
        java.lang.reflect.Field connecting = DharmaAudioPlugin.class.getDeclaredField("connecting"); connecting.setAccessible(true);
        java.lang.reflect.Field controllerField = DharmaAudioPlugin.class.getDeclaredField("controller"); controllerField.setAccessible(true);
        SettableFuture<MediaController> failed = SettableFuture.create();
        failed.setException(new java.io.IOException("Controlled connection failure"));
        try {
            InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
                ExoPlayer player = new ExoPlayer.Builder(isolated).build(); player.setVolume(0);
                playerRef.set(player);
                MediaSession session = new MediaSession.Builder(isolated, player).setId(directory.getName()).build();
                sessionRef.set(session);
                futureRef.set(new MediaController.Builder(isolated, session.getToken()).buildAsync());
                pluginRef.set(new DharmaAudioPlugin() { @Override public Context getContext() { return isolated; } });
                try { connecting.set(pluginRef.get(), failed); }
                catch (IllegalAccessException error) { throw new AssertionError(error); }
            });
            ConnectionCall first = new ConnectionCall();
            pluginRef.get().getState(first);
            assertTrue(first.finished.await(5, TimeUnit.SECONDS));
            assertEquals("Cannot connect native audio", first.error);
            assertNull(connecting.get(pluginRef.get()));
            assertNull(controllerField.get(pluginRef.get()));
            MediaController controller = futureRef.get().get(5, TimeUnit.SECONDS);
            InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
                try {
                    // Inject only the connection boundary; use a real local Media3 session and controller.
                    // The production SessionToken/service builder reconnect is deliberately not simulated.
                    connecting.set(pluginRef.get(), futureRef.get()); controllerField.set(pluginRef.get(), controller);
                    adopted.set(true);
                    java.lang.reflect.Method reset = DharmaAudioPlugin.class.getDeclaredMethod("resetConnection", ListenableFuture.class);
                    reset.setAccessible(true); reset.invoke(pluginRef.get(), failed);
                } catch (ReflectiveOperationException error) { throw new AssertionError(error); }
            });
            assertSame("An old failure must not invalidate the replacement", futureRef.get(), connecting.get(pluginRef.get()));
            ConnectionCall second = new ConnectionCall();
            pluginRef.get().getState(second);
            assertTrue(second.finished.await(5, TimeUnit.SECONDS));
            assertNull(second.error);
            assertNotNull(second.result);
            assertTrue(second.result.has("trackIndex"));
            assertSame(controller, controllerField.get(pluginRef.get()));
        } finally {
            InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
                if (pluginRef.get() != null) pluginRef.get().handleOnDestroy();
                if (!adopted.get() && futureRef.get() != null) MediaController.releaseFuture(futureRef.get());
                if (sessionRef.get() != null) sessionRef.get().release();
                if (playerRef.get() != null) playerRef.get().release();
            });
            for (String name : preferences) assertTrue(target.deleteSharedPreferences(name));
            File[] files = directory.listFiles();
            if (files != null) for (File file : files) assertTrue(file.delete());
            assertTrue(directory.delete());
        }
    }

    @Test public void absentBackgroundServicesResolveSafeDefaults() {
        Context target = InstrumentationRegistry.getInstrumentation().getTargetContext();
        Context isolated = new ContextWrapper(target) {
            @Override public Object getSystemService(String name) {
                if (Context.ACTIVITY_SERVICE.equals(name) || Context.POWER_SERVICE.equals(name)) return null;
                throw new AssertionError("Unexpected service " + name);
            }
        };
        DharmaAudioPlugin plugin = new DharmaAudioPlugin() { @Override public Context getContext() { return isolated; } };
        ConnectionCall call = new ConnectionCall();
        plugin.backgroundStatus(call);
        assertNotNull(call.result);
        assertFalse(call.result.optBoolean("restricted", true));
        assertFalse(call.result.optBoolean("batteryOptimized", true));
    }

    @Test public void widgetQueueAcceptsCanonicalPrivatePathsAndRejectsSymlinkEscapes() throws Exception {
        Context target = InstrumentationRegistry.getInstrumentation().getTargetContext();
        File directory = new File(target.getCacheDir(), "canonical-widget-audit-" + java.util.UUID.randomUUID());
        assertTrue(directory.mkdir());
        File real = new File(directory, "private");
        File alias = new File(directory, "alias");
        File media = new File(real, "local.mp3");
        File outside = new File(directory, "outside.mp3");
        File escape = new File(real, "escape.mp3");
        Context isolated = new ContextWrapper(target) {
            @Override public Context getApplicationContext() { return this; }
            @Override public File getNoBackupFilesDir() { return directory; }
            @Override public android.content.pm.ApplicationInfo getApplicationInfo() {
                android.content.pm.ApplicationInfo info = new android.content.pm.ApplicationInfo(target.getApplicationInfo());
                info.dataDir = alias.getAbsolutePath(); return info;
            }
        };
        java.lang.reflect.Field[] fields = new java.lang.reflect.Field[3];
        Object[] previous = new Object[3];
        String[] names = { "savedTracks", "savedFingerprint", "queueDirty" };
        for (int i = 0; i < names.length; i++) {
            fields[i] = DharmaAudioWidgetStore.class.getDeclaredField(names[i]); fields[i].setAccessible(true); previous[i] = fields[i].get(null);
        }
        AtomicReference<ExoPlayer> playerRef = new AtomicReference<>();
        try {
            assertTrue(real.mkdir());
            android.system.Os.symlink(real.getAbsolutePath(), alias.getAbsolutePath());
            assertTrue(media.createNewFile()); assertTrue(outside.createNewFile());
            android.system.Os.symlink(outside.getAbsolutePath(), escape.getAbsolutePath());
            InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
                ExoPlayer player = new ExoPlayer.Builder(isolated).build(); player.setVolume(0); playerRef.set(player);
                for (File candidate : new File[]{media, new File(alias, "local.mp3"), escape}) {
                    player.setMediaItem(new MediaItem.Builder().setMediaId(Uri.fromFile(candidate).toString()).setUri(Uri.fromFile(candidate)).build());
                    DharmaAudioWidgetStore.invalidateQueue();
                    DharmaAudioWidgetStore.save(isolated, player, new org.json.JSONObject());
                    try {
                        org.json.JSONObject envelope = new org.json.JSONObject(new String(new android.util.AtomicFile(
                            new File(directory, "dharma-audio-widget-queue-v1.json")).readFully(), StandardCharsets.UTF_8));
                        org.json.JSONArray rows = new org.json.JSONArray(envelope.getString("payload"));
                        assertEquals(candidate.equals(escape) ? 0 : 1, rows.length());
                        if (rows.length() == 1) assertEquals(Uri.fromFile(candidate).toString(), rows.getJSONObject(0).getString("uri"));
                    } catch (Exception error) { throw new AssertionError(error); }
                }
            });
        } finally {
            InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> { if (playerRef.get() != null) playerRef.get().release(); });
            for (int i = 0; i < fields.length; i++) fields[i].set(null, previous[i]);
            if (escape.exists()) assertTrue(escape.delete());
            if (media.exists()) assertTrue(media.delete());
            if (alias.exists()) assertTrue(alias.delete());
            if (real.exists()) assertTrue(real.delete());
            File[] files = directory.listFiles();
            if (files != null) for (File file : files) assertTrue(file.delete());
            assertTrue(directory.delete());
        }
    }
    @Test public void widgetPlayRetriesIdleSourceErrorWithoutDiscardingQueueOrPosition() throws Exception {
        Context target = InstrumentationRegistry.getInstrumentation().getTargetContext();
        File directory = new File(target.getCacheDir(), "widget-retry-test-" + System.nanoTime());
        assertTrue(directory.mkdir());
        Context isolated = new ContextWrapper(target) {
            @Override public File getNoBackupFilesDir() { return directory; }
            @Override public File getCacheDir() { return directory; }
        };
        File source = new File(directory, "retry-source.m4a");
        AtomicReference<ExoPlayer> playerRef = new AtomicReference<>();
        AtomicReference<DharmaPlaybackService> serviceRef = new AtomicReference<>();
        CountDownLatch failed = new CountDownLatch(1), ready = new CountDownLatch(1);
        String queueId = "widget-retry-local-only";
        try {
            InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
                ExoPlayer player = new ExoPlayer.Builder(isolated)
                    .setMediaSourceFactory(new DefaultMediaSourceFactory(isolated)
                        .setLoadErrorHandlingPolicy(new DefaultLoadErrorHandlingPolicy(0)))
                    .setAudioAttributes(new AudioAttributes.Builder().setUsage(C.USAGE_MEDIA)
                        .setContentType(C.AUDIO_CONTENT_TYPE_SPEECH).build(), false)
                    .build();
                playerRef.set(player);
                player.setVolume(0);
                player.addListener(new Player.Listener() {
                    @Override public void onPlayerError(PlaybackException error) { failed.countDown(); }
                    @Override public void onPlaybackStateChanged(int state) {
                        if (state == Player.STATE_READY) ready.countDown();
                    }
                });
                // Không khởi động Service thật hoặc ghi snapshot vào owner đang chạy.
                DharmaPlaybackService service = new DharmaPlaybackService() {{ attachBaseContext(isolated); }};
                try {
                    java.lang.reflect.Field field = DharmaPlaybackService.class.getDeclaredField("player");
                    field.setAccessible(true); field.set(service, player);
                } catch (ReflectiveOperationException error) { throw new AssertionError(error); }
                serviceRef.set(service);
                Bundle extras = new Bundle(); extras.putString("queueId", queueId); extras.putString("albumId", "widget-retry-local-album");
                MediaItem item = new MediaItem.Builder().setMediaId(Uri.fromFile(source).toString())
                    .setUri(Uri.fromFile(source)).setMediaMetadata(new MediaMetadata.Builder()
                        .setTitle("Local widget retry fixture").setExtras(extras).build()).build();
                player.setMediaItem(item, 35000);
                player.prepare(); player.play();
                DharmaAudioWidgetStore.invalidateQueue();
                Intent toggle = new Intent(DharmaAudioWidgetProvider.ACTION).putExtra("command", "toggle").putExtra("queueId", queueId);
                assertEquals(Player.STATE_BUFFERING, player.getPlaybackState());
                service.handleWidgetCommand(toggle);
                assertFalse("A repeated tap while buffering must still cancel playback", player.getPlayWhenReady());
                service.handleWidgetCommand(toggle);
                assertTrue(player.getPlayWhenReady());
            });
            assertTrue("The absent local source must produce an actual playback error", failed.await(10, TimeUnit.SECONDS));
            InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
                ExoPlayer player = playerRef.get();
                assertEquals(Player.STATE_IDLE, player.getPlaybackState());
                assertNotNull(player.getPlayerError());
                assertTrue("Media3 retains playback intent after a source error", player.getPlayWhenReady());
                assertFalse("The widget currently displays a Play button", player.isPlaying());
                assertEquals(35000, player.getCurrentPosition());
                serviceRef.get().handleWidgetCommand(new Intent(DharmaAudioWidgetProvider.ACTION)
                    .putExtra("command", "toggle").putExtra("queueId", "stale-widget-queue"));
                assertTrue("A stale widget must not alter the current playback intent", player.getPlayWhenReady());
                assertEquals(35000, player.getCurrentPosition());
            });
            // Cùng URL nay có dữ liệu hợp lệ: retry không cần HTTP, tài khoản hay thay queue.
            try (InputStream input = target.getAssets().open("public/assets/audio/nhac-thien-02.m4a");
                 FileOutputStream output = new FileOutputStream(source)) {
                byte[] buffer = new byte[8192]; int count;
                while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
            }
            InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
                ExoPlayer player = playerRef.get();
                DharmaAudioWidgetStore.invalidateQueue();
                serviceRef.get().handleWidgetCommand(new Intent(DharmaAudioWidgetProvider.ACTION)
                    .putExtra("command", "toggle").putExtra("queueId", queueId));
                assertTrue("One widget Play must retry an IDLE error, not pause retained playback intent", player.getPlayWhenReady());
                assertTrue("Widget retry must prepare the existing player", player.getPlaybackState() == Player.STATE_BUFFERING || player.getPlaybackState() == Player.STATE_READY);
                assertEquals(1, player.getMediaItemCount());
                assertEquals(queueId, player.getCurrentMediaItem().mediaMetadata.extras.getString("queueId"));
                assertEquals(35000, player.getCurrentPosition());
            });
            assertTrue("The same local file must become ready after one widget Play", ready.await(10, TimeUnit.SECONDS));
            InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
                ExoPlayer player = playerRef.get();
                Intent toggle = new Intent(DharmaAudioWidgetProvider.ACTION).putExtra("command", "toggle").putExtra("queueId", queueId);
                serviceRef.get().handleWidgetCommand(toggle);
                assertFalse("An ordinary ready player must still pause", player.getPlayWhenReady());
                serviceRef.get().handleWidgetCommand(toggle);
                assertTrue("An ordinary paused player must still resume", player.getPlayWhenReady());
                assertEquals(queueId, player.getCurrentMediaItem().mediaMetadata.extras.getString("queueId"));
            });
        } finally {
            InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
                if (playerRef.get() != null) playerRef.get().release();
                DharmaAudioWidgetStore.clear(isolated);
            });
            File[] files = directory.listFiles();
            if (files != null) for (File file : files) assertTrue(file.delete());
            assertTrue(directory.delete());
        }
    }

    @Test public void unchangedPrincipalRefreshesWidgetsWithoutClearingTheSavedOwner() throws Exception {
        Context target = InstrumentationRegistry.getInstrumentation().getTargetContext();
        File directory = new File(target.getCacheDir(), "widget-resume-test-" + System.nanoTime());
        assertTrue(directory.mkdir());
        File marker = new File(directory, "dharma-audio-principal-v1.txt");
        AtomicInteger lookups = new AtomicInteger();
        Context context = new ContextWrapper(target) {
            @Override public File getNoBackupFilesDir() { return directory; }
            @Override public Object getSystemService(String name) {
                if (Context.APPWIDGET_SERVICE.equals(name)) lookups.incrementAndGet();
                return super.getSystemService(name);
            }
        };
        try {
            try (FileOutputStream stream = new FileOutputStream(marker)) { stream.write("guest".getBytes(StandardCharsets.UTF_8)); }
            CountDownLatch resolved = new CountDownLatch(1);
            PluginCall call = new PluginCall(null, "DharmaAudio", "widget-resume-test", "selectPrincipal", new JSObject().put("principalKey", "guest")) {
                @Override public void resolve() { resolved.countDown(); }
            };
            DharmaAudioPlugin plugin = new DharmaAudioPlugin() {
                @Override public Context getContext() { return context; }
            };
            plugin.selectPrincipal(call);
            assertTrue("Unchanged principal selection did not resolve", resolved.await(5, TimeUnit.SECONDS));
            assertTrue("Reopening the app must refresh the existing widgets", lookups.get() > 0);
            int firstRefreshLookups = lookups.get();
            CountDownLatch repeated = new CountDownLatch(1);
            PluginCall repeatedCall = new PluginCall(null, "DharmaAudio", "widget-resume-repeat", "selectPrincipal", new JSObject().put("principalKey", "guest")) {
                @Override public void resolve() { repeated.countDown(); }
            };
            plugin.selectPrincipal(repeatedCall);
            assertTrue("Repeated principal selection did not resolve", repeated.await(5, TimeUnit.SECONDS));
            assertEquals("The same bridge must refresh a principal only once", firstRefreshLookups, lookups.get());
            assertTrue(marker.isFile());
            assertEquals(1, directory.listFiles().length);
            java.lang.reflect.Field generation = DharmaAudioPlugin.class.getDeclaredField("principalGeneration");
            generation.setAccessible(true); assertEquals(0, generation.getInt(plugin));
        } finally {
            InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {});
            File[] files = directory.listFiles();
            if (files != null) for (File file : files) assertTrue(file.delete());
            assertTrue(directory.delete());
        }
    }
}
