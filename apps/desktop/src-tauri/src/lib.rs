mod commands;

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            commands::ping,
            commands::reveal_in_finder,
            commands::open_path,
            commands::write_file_bytes,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
