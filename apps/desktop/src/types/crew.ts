import type { ToolCallEvent } from "@/lib/api";

export type CrewRoleName = "planner" | "editor" | "captioner";

export interface CrewPlanStep {
  role: "editor" | "captioner";
  goal: string;
}

export interface CrewAgentStartEvent {
  type: "agent-start";
  role: CrewRoleName;
  label: string;
  goal: string;
}

export interface CrewAgentThinkingEvent {
  type: "agent-thinking";
  role: CrewRoleName;
  delta: string;
}

export interface CrewAgentDoneEvent {
  type: "agent-done";
  role: CrewRoleName;
  summary: string;
  plan?: CrewPlanStep[];
}

export interface CrewToolCallEvent {
  type: "tool-call";
  role: CrewRoleName;
  toolCall: ToolCallEvent;
}

export interface CrewProviderEvent {
  type: "provider";
  provider: string;
}

export interface CrewDoneEvent {
  type: "crew-done";
  summary: string;
}

export type CrewStreamEvent =
  | CrewAgentStartEvent
  | CrewAgentThinkingEvent
  | CrewAgentDoneEvent
  | CrewToolCallEvent
  | CrewProviderEvent
  | CrewDoneEvent;
