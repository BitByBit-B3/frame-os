from collections.abc import AsyncIterator
from dataclasses import dataclass, field
from typing import Any, Literal, Protocol, runtime_checkable

Role = Literal["system", "user", "assistant", "tool"]
ProviderName = Literal["gemini", "local"]


@dataclass(slots=True)
class ChatMessage:
    role: Role
    content: str
    images: list[str] | None = None


@dataclass(slots=True)
class ToolCall:
    id: str
    name: str
    arguments: dict[str, Any] = field(default_factory=dict)


@dataclass(slots=True)
class ChatChunk:
    delta: str = ""
    tool_call: ToolCall | None = None
    done: bool = False


@dataclass(slots=True)
class EmbedResult:
    vector: list[float]
    dim: int


@runtime_checkable
class LLMProvider(Protocol):
    name: ProviderName
    supports_video: bool

    async def chat(
        self,
        messages: list[ChatMessage],
        model: str | None = None,
        stream: bool = True,
        tools: list[dict[str, Any]] | None = None,
    ) -> AsyncIterator[ChatChunk]: ...

    async def embed(self, text: str, model: str | None = None) -> EmbedResult: ...

    async def describe_image(
        self,
        image_bytes: bytes,
        prompt: str,
        model: str | None = None,
    ) -> str: ...

    async def is_healthy(self) -> bool: ...
