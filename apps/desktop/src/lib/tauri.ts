import { invoke } from "@tauri-apps/api/core";

/** Tauri command wrappers. Currently exposes a rust-side ping for hello-world. */

export interface PingResponse {
  message: string;
  crate_version: string;
}

export function pingRust(): Promise<PingResponse> {
  return invoke<PingResponse>("ping");
}
