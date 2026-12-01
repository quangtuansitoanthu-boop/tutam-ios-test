package vn.quangtu.tutam;

import android.content.res.Configuration;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AppSystemBars")
public class AppSystemBarsPlugin extends Plugin {
    private Boolean lastSystemDark;

    private JSObject appearance(Configuration configuration) {
        return new JSObject().put("dark", (configuration.uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES);
    }

    @PluginMethod
    public void getAppearance(PluginCall call) {
        final android.app.Activity activity = getBridge() == null ? null : getActivity();
        if (activity == null || activity.isFinishing() || activity.isDestroyed()) { call.reject("Activity unavailable"); return; }
        call.resolve(appearance(activity.getResources().getConfiguration()));
    }

    private void publishAppearance(Configuration configuration) {
        JSObject value = appearance(configuration);
        boolean dark = value.optBoolean("dark");
        if (lastSystemDark != null && lastSystemDark == dark) return;
        lastSystemDark = dark;
        notifyListeners("appearanceChanged", value);
    }

    @Override
    protected void handleOnConfigurationChanged(Configuration configuration) {
        publishAppearance(configuration);
    }

    @Override
    protected void handleOnResume() {
        final android.app.Activity activity = getBridge() == null ? null : getActivity();
        if (activity != null && !activity.isFinishing() && !activity.isDestroyed()) publishAppearance(activity.getResources().getConfiguration());
    }

    @PluginMethod
    public void setFullscreen(PluginCall call) {
        final boolean enabled = call.getBoolean("enabled", false);
        final android.app.Activity activity = getBridge() == null ? null : getActivity();
        if (activity == null || activity.isFinishing() || activity.isDestroyed()) { call.reject("Activity unavailable"); return; }
        activity.runOnUiThread(() -> {
            if (activity.isFinishing() || activity.isDestroyed()) { call.reject("Activity unavailable"); return; }
            try {
                android.view.Window window = activity.getWindow();
                WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
                // Giữ owner inset của MainActivity; chỉ ẩn/hiện thanh trạng thái.
                if (enabled) controller.hide(WindowInsetsCompat.Type.statusBars());
                else controller.show(WindowInsetsCompat.Type.statusBars());
                call.resolve();
            } catch (RuntimeException error) {
                call.reject("Unable to update fullscreen status", error);
            }
        });
    }

    @PluginMethod
    public void setStyle(PluginCall call) {
        final boolean dark = call.getBoolean("dark", false);
        final String backgroundColor = call.getString("backgroundColor");
        final String navigationBackgroundColor = call.getString("navigationBackgroundColor");
        final boolean navigationDark = call.getBoolean("navigationDark", dark);
        final int background;
        final Integer navigationBackground;
        try {
            background = Color.parseColor(backgroundColor);
            navigationBackground = navigationBackgroundColor != null ? Color.parseColor(navigationBackgroundColor) : null;
        } catch (IllegalArgumentException | NullPointerException error) {
            call.reject("Invalid system bar background color");
            return;
        }
        final androidx.appcompat.app.AppCompatActivity activity = getBridge() == null ? null : getActivity();
        if (activity == null || activity.isFinishing() || activity.isDestroyed()) { call.reject("Activity unavailable"); return; }
        activity.runOnUiThread(() -> {
            if (activity.isFinishing() || activity.isDestroyed()) { call.reject("Activity unavailable"); return; }
            try {
                android.view.Window window = activity.getWindow();
                SystemBarStyle style = dark ? SystemBarStyle.dark(Color.TRANSPARENT) : SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT);
                SystemBarStyle navStyle = navigationBackground != null
                    ? (navigationDark ? SystemBarStyle.dark(Color.TRANSPARENT) : SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT))
                    : style;
                EdgeToEdge.enable(activity, style, navStyle);
                WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
                controller.setAppearanceLightStatusBars(!dark);
                if (navigationBackground != null) {
                    controller.setAppearanceLightNavigationBars(!navigationDark);
                } else {
                    controller.setAppearanceLightNavigationBars(!dark);
                }
                // Nền cửa sổ hiện dưới thanh trong suốt; không đổi màu thanh bằng API cũ.
                if (navigationBackground == null || navigationBackground == background) {
                    window.setBackgroundDrawable(new ColorDrawable(background));
                } else {
                    window.setBackgroundDrawable(new SplitBarsDrawable(background, navigationBackground));
                }
                call.resolve();
            } catch (RuntimeException error) {
                call.reject("Unable to update system bar appearance", error);
            }
        });
    }

    private static final class SplitBarsDrawable extends Drawable {
        private final Paint topPaint = new Paint();
        private final Paint bottomPaint = new Paint();

        SplitBarsDrawable(int topColor, int bottomColor) {
            topPaint.setColor(topColor);
            bottomPaint.setColor(bottomColor);
        }

        @Override
        public void draw(Canvas canvas) {
            android.graphics.Rect b = getBounds();
            int midY = b.top + (b.height() / 2);
            canvas.drawRect(b.left, b.top, b.right, midY, topPaint);
            canvas.drawRect(b.left, midY, b.right, b.bottom, bottomPaint);
        }

        @Override
        public void setAlpha(int alpha) {
            topPaint.setAlpha(alpha);
            bottomPaint.setAlpha(alpha);
        }

        @Override
        public void setColorFilter(ColorFilter colorFilter) {
            topPaint.setColorFilter(colorFilter);
            bottomPaint.setColorFilter(colorFilter);
        }

        @Override
        public int getOpacity() {
            return PixelFormat.OPAQUE;
        }
    }
}
