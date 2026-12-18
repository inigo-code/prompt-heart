package expo.modules.appicon

import android.content.ComponentName
import android.content.pm.PackageManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Premium: the app icon. plugins/withAppIcons.js gives MainActivity one launcher alias per icon
// (MainActivityInk, MainActivityButter, ...), with only Ink on. Choosing an icon turns its alias on and the
// others off. The launcher redraws by itself; on some phones it moves or drops a home-screen shortcut.
// Android closes the screens opened through an alias the moment that alias is turned off, so the switch waits until
// the app goes to the background: setIcon only notes the choice (kept, in case the app is closed first).
class AppIconModule : Module() {
  private val icons = listOf("Ink", "Butter", "Coral", "Lilac")
  private val prefs get() = appContext.reactContext?.getSharedPreferences("app-icon", android.content.Context.MODE_PRIVATE)

  // Aliases are named after MainActivity's own class, whose package is the app's namespace (it can differ from the
  // package name, as in test builds).
  private fun aliasName(icon: String): String? {
    val context = appContext.reactContext ?: return null
    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)?.component?.className
    val main = appContext.currentActivity?.javaClass?.name ?: launch?.replace(Regex("MainActivity\\w*$"), "MainActivity") ?: return null
    return "${main}$icon"
  }

  // Turns the chosen alias on and the others off.
  private fun apply(icon: String): Boolean {
    val context = appContext.reactContext ?: return false
    val pm = context.packageManager
    // Turn the new one on first, so there's never a moment with no launcher entry at all.
    val chosen = aliasName(icon) ?: return false
    pm.setComponentEnabledSetting(ComponentName(context.packageName, chosen), PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP)
    for (other in icons) {
      if (other == icon) continue
      val name = aliasName(other) ?: continue
      pm.setComponentEnabledSetting(ComponentName(context.packageName, name), PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
    }
    return true
  }

  override fun definition() = ModuleDefinition {
    Name("AppIcon")

    // The chosen icon: one waiting for the app to leave the screen, else the one whose alias is on (Ink on a new install).
    Function("getIcon") {
      prefs?.getString("pending", null)?.takeIf { it in icons }?.let { return@Function it }
      val context = appContext.reactContext ?: return@Function "Ink"
      val pm = context.packageManager
      icons.firstOrNull { icon ->
        icon != "Ink" && aliasName(icon)?.let { pm.getComponentEnabledSetting(ComponentName(context.packageName, it)) } == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
      } ?: "Ink"
    }

    Function("setIcon") { icon: String ->
      if (icon !in icons) return@Function false
      val store = prefs ?: return@Function false
      store.edit().putString("pending", icon).apply()
      true
    }

    OnActivityEntersBackground {
      val store = prefs ?: return@OnActivityEntersBackground
      val icon = store.getString("pending", null) ?: return@OnActivityEntersBackground
      if (icon !in icons || apply(icon)) store.edit().remove("pending").apply()
    }
  }
}
