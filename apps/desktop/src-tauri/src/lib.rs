//! FrameOS desktop core. The webview in `apps/desktop/src/` does the UI work
//! and calls these commands via `@tauri-apps/api/core` `invoke`. Heavy native
//! work (file I/O, sqlite cache, native menus) lives here.

mod commands;

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![commands::ping])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
