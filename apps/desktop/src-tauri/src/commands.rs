//! Tauri commands callable from JS via `invoke('cmd_name', args)`.

use serde::Serialize;

#[derive(Serialize)]
pub struct PingResponse {
    pub message: &'static str,
    pub crate_version: &'static str,
}

/// Smoke test — proves the JS ↔ Rust IPC bridge is wired.
#[tauri::command]
pub fn ping() -> PingResponse {
    PingResponse {
        message: "pong",
        crate_version: env!("CARGO_PKG_VERSION"),
    }
}
