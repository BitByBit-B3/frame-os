import { invoke } from "@tauri-apps/api/core";

export interface PingResponse {
  message: string;
  crate_version: string;
}

export function pingRust(): Promise<PingResponse> {
  return invoke<PingResponse>("ping");
}
