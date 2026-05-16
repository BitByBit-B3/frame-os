import aiobotocore.session

from app.core.settings import settings


class S3Storage:
    def __init__(self) -> None:
        self._session = aiobotocore.session.get_session()

    def _client(self):
        return self._session.create_client(
            "s3",
            endpoint_url=settings.s3_endpoint_url,
            aws_access_key_id=settings.s3_access_key,
            aws_secret_access_key=settings.s3_secret_key,
            region_name=settings.s3_region,
        )

    async def ensure_bucket(self) -> None:
        async with self._client() as client:
            try:
                await client.head_bucket(Bucket=settings.s3_bucket)
            except client.exceptions.ClientError:
                await client.create_bucket(Bucket=settings.s3_bucket)

    async def put_object(
        self,
        key: str,
        body: bytes,
        content_type: str = "application/octet-stream",
    ) -> None:
        async with self._client() as client:
            await client.put_object(
                Bucket=settings.s3_bucket,
                Key=key,
                Body=body,
                ContentType=content_type,
            )

    async def get_object(self, key: str) -> bytes:
        async with self._client() as client:
            response = await client.get_object(Bucket=settings.s3_bucket, Key=key)
            async with response["Body"] as stream:
                return await stream.read()

    async def presigned_url(self, key: str, expires: int = 900) -> str:
        async with self._client() as client:
            url = await client.generate_presigned_url(
                "get_object",
                Params={"Bucket": settings.s3_bucket, "Key": key},
                ExpiresIn=expires,
            )
        if (
            settings.s3_public_url
            and settings.s3_endpoint_url
            and settings.s3_endpoint_url != settings.s3_public_url
        ):
            url = url.replace(settings.s3_endpoint_url, settings.s3_public_url, 1)
        return url


storage = S3Storage()
