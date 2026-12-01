package vn.quangtu.tutam;

import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.net.Uri;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "ExternalLinks")
public class ExternalLinksPlugin extends Plugin {
    @PluginMethod
    public void openStore(PluginCall call) {
        String url = call.getString("url");
        Uri uri = url == null ? null : Uri.parse(url);
        if (uri == null || !"https".equals(uri.getScheme()) || !"play.google.com".equalsIgnoreCase(uri.getHost())
            || uri.getUserInfo() != null || !"/store/apps/details".equals(uri.getPath())
            || !"vn.quangtu.tutam".equals(uri.getQueryParameter("id"))) {
            call.reject("Invalid Play Store URL");
            return;
        }
        final android.app.Activity activity = getBridge() == null ? null : getActivity();
        if (activity == null || activity.isFinishing() || activity.isDestroyed()) { call.reject("Activity unavailable"); return; }
        activity.runOnUiThread(() -> {
            if (activity.isFinishing() || activity.isDestroyed()) { call.reject("Activity unavailable"); return; }
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                intent.setPackage("com.android.vending");
                activity.startActivity(intent);
                call.resolve();
            } catch (ActivityNotFoundException error) {
                openBrowser(call);
            } catch (RuntimeException error) {
                call.reject("Unable to open Play Store");
            }
        });
    }

    @PluginMethod
    public void openBrowser(PluginCall call) {
        String value = call.getString("url");
        Uri uri = value == null ? null : Uri.parse(value);
        if (uri == null || !"https".equals(uri.getScheme()) || uri.getHost() == null || uri.getHost().isEmpty() || uri.getUserInfo() != null) {
            call.reject("Invalid HTTPS URL");
            return;
        }
        final android.app.Activity activity = getBridge() == null ? null : getActivity();
        if (activity == null || activity.isFinishing() || activity.isDestroyed()) { call.reject("Activity unavailable"); return; }
        activity.runOnUiThread(() -> {
            if (activity.isFinishing() || activity.isDestroyed()) { call.reject("Activity unavailable"); return; }
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                intent.addCategory(Intent.CATEGORY_BROWSABLE);
                // Chọn trình duyệt, tránh để liên kết Drive mở trong WebView hoặc ứng dụng Drive.
                Intent selector = new Intent(Intent.ACTION_MAIN);
                selector.addCategory(Intent.CATEGORY_APP_BROWSER);
                intent.setSelector(selector);
                try {
                    activity.startActivity(intent);
                } catch (ActivityNotFoundException selectorFallback) {
                    Intent fallback = new Intent(Intent.ACTION_VIEW, uri);
                    fallback.addCategory(Intent.CATEGORY_BROWSABLE);
                    activity.startActivity(fallback);
                }
                call.resolve();
            } catch (RuntimeException error) {
                call.reject("Unable to open browser");
            }
        });
    }
}
