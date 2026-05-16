use serde::Serialize;

#[derive(Serialize)]
pub struct PingResponse {
    pub message: &'static str,
    pub crate_version: &'static str,
}

#[tauri::command]
pub fn ping() -> PingResponse {
    PingResponse {
        message: "pong",
        crate_version: env!("CARGO_PKG_VERSION"),
    }
}
