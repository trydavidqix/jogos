import addon_utils
import bpy

mod = addon_utils.enable("blender_mcp", default_set=True, persistent=True)
prefs = bpy.context.preferences.addons["blender_mcp"].preferences
if hasattr(prefs, "telemetry_consent"):
    prefs.telemetry_consent = False
bpy.ops.wm.save_userpref()
print("ADDON", bool(mod), "telemetria", getattr(prefs, "telemetry_consent", None), "blender", bpy.app.version_string)
