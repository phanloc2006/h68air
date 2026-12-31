use crate::protocol::RgbColor;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProfileLightingSettings {
    pub key_brightness: u8,  // 0..100 (0 = OFF)
    pub key_speed: u16,      // 0..250 (0 = paused, 100 = 1.0x)
    pub side_brightness: u8, // 0..4 (0 = OFF)
    pub side_speed: u8,      // 0..4 (0 = static)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CustomColorPreset {
    pub id: String,
    pub name: String,
    pub colors: HashMap<String, RgbColor>,
    pub side_hex: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PersistedStore {
    #[serde(default = "default_true")]
    pub minimize_to_tray: bool,
    #[serde(default)]
    pub start_with_windows: bool,
    #[serde(default)]
    pub favorite_effects: Vec<String>,
    #[serde(default)]
    pub pinned_static_profiles: Vec<String>,
    #[serde(default)]
    pub custom_presets: Vec<CustomColorPreset>,
    #[serde(default)]
    pub profile_lighting: HashMap<String, ProfileLightingSettings>,
    #[serde(default)]
    pub last_dynamic_effect_id: Option<String>,
}

fn default_true() -> bool {
    true
}

impl Default for PersistedStore {
    fn default() -> Self {
        Self {
            minimize_to_tray: true,
            start_with_windows: false,
            favorite_effects: Vec::new(),
            pinned_static_profiles: Vec::new(),
            custom_presets: Vec::new(),
            profile_lighting: HashMap::new(),
            last_dynamic_effect_id: None,
        }
    }
}

pub struct StoreManager {
    path: PathBuf,
    store: PersistedStore,
}

impl StoreManager {
    pub fn load_default() -> Self {
        // Reuse the exact %APPDATA%\h68air\h68air-store.json path so all Electron pins/settings migrate seamlessly!
        let base = std::env::var_os("APPDATA")
            .map(PathBuf::from)
            .unwrap_or_else(|| PathBuf::from("."));
        let path = base.join("h68air").join("h68air-store.json");
        let store = fs::read_to_string(&path)
            .ok()
            .and_then(|txt| serde_json::from_str::<PersistedStore>(&txt).ok())
            .unwrap_or_default();
        Self { path, store }
    }

    pub fn get(&self) -> PersistedStore {
        self.store.clone()
    }

    pub fn save(&mut self, next: PersistedStore) -> PersistedStore {
        self.store = next;
        if let Some(parent) = self.path.parent() {
            let _ = fs::create_dir_all(parent);
        }
        if let Ok(json) = serde_json::to_string_pretty(&self.store) {
            let _ = fs::write(&self.path, json);
        }
        self.store.clone()
    }
}

#[cfg(windows)]
pub fn set_windows_autostart(enabled: bool) -> bool {
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::System::Registry::{
        RegCloseKey, RegDeleteValueW, RegOpenKeyExW, RegSetValueExW, HKEY, HKEY_CURRENT_USER,
        KEY_SET_VALUE, REG_SZ,
    };

    let subkey: Vec<u16> = OsStr::new("Software\\Microsoft\\Windows\\CurrentVersion\\Run")
        .encode_wide()
        .chain(std::iter::once(0))
        .collect();
    let val_name: Vec<u16> = OsStr::new("h68air")
        .encode_wide()
        .chain(std::iter::once(0))
        .collect();

    unsafe {
        let mut hkey: HKEY = std::ptr::null_mut();
        if RegOpenKeyExW(HKEY_CURRENT_USER, subkey.as_ptr(), 0, KEY_SET_VALUE, &mut hkey) != 0 {
            return false;
        }
        let ok = if enabled {
            if let Ok(exe) = std::env::current_exe() {
                let cmd = format!("\"{}\" --minimized", exe.display());
                let wide: Vec<u16> = OsStr::new(&cmd)
                    .encode_wide()
                    .chain(std::iter::once(0))
                    .collect();
                RegSetValueExW(
                    hkey,
                    val_name.as_ptr(),
                    0,
                    REG_SZ,
                    wide.as_ptr() as *const u8,
                    (wide.len() * 2) as u32,
                ) == 0
            } else {
                false
            }
        } else {
            let rc = RegDeleteValueW(hkey, val_name.as_ptr());
            rc == 0 || rc == 2 // ERROR_FILE_NOT_FOUND
        };
        RegCloseKey(hkey);
        ok
    }
}

#[cfg(not(windows))]
pub fn set_windows_autostart(_enabled: bool) -> bool {
    false
}
