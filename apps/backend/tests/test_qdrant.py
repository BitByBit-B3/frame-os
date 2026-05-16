from unittest.mock import AsyncMock, MagicMock

import pytest
from qdrant_client.http.exceptions import UnexpectedResponse

from app.core.qdrant import ensure_collection


@pytest.mark.asyncio
async def test_ensure_collection_creates_when_missing() -> None:
    client = MagicMock()
    client.get_collections = AsyncMock(return_value=MagicMock(collections=[]))
    client.create_collection = AsyncMock()

    await ensure_collection(client, name="frameos-test")

    client.create_collection.assert_awaited_once()
    call = client.create_collection.await_args
    assert call.kwargs["collection_name"] == "frameos-test"


@pytest.mark.asyncio
async def test_ensure_collection_skips_when_exists() -> None:
    existing = MagicMock()
    existing.name = "frameos-test"
    client = MagicMock()
    client.get_collections = AsyncMock(return_value=MagicMock(collections=[existing]))
    client.create_collection = AsyncMock()

    await ensure_collection(client, name="frameos-test")

    client.create_collection.assert_not_awaited()


@pytest.mark.asyncio
async def test_ensure_collection_409_is_idempotent() -> None:
    client = MagicMock()
    client.get_collections = AsyncMock(return_value=MagicMock(collections=[]))
    error = UnexpectedResponse(
        status_code=409,
        reason_phrase="Conflict",
        content=b"already exists",
        headers=None,
    )
    client.create_collection = AsyncMock(side_effect=error)

    await ensure_collection(client, name="dup")


@pytest.mark.asyncio
async def test_ensure_collection_non_409_raises() -> None:
    client = MagicMock()
    client.get_collections = AsyncMock(return_value=MagicMock(collections=[]))
    error = UnexpectedResponse(
        status_code=500,
        reason_phrase="Server Error",
        content=b"boom",
        headers=None,
    )
    client.create_collection = AsyncMock(side_effect=error)

    with pytest.raises(UnexpectedResponse):
        await ensure_collection(client, name="boomed")
