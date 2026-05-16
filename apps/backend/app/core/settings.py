"""Application settings — sourced from environment / k8s ConfigMap + Secret."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration.

    All values come from environment variables. In k8s these are wired from
    `backend-config` (ConfigMap) and `api-keys` (Secret) via `envFrom`.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    env: str = "dev"
    port: int = 8080

    # external APIs
    gemini_api_key: str = ""
    groq_api_key: str = ""
    pexels_api_key: str = ""

    # storage (SeaweedFS via S3 API)
    s3_endpoint_url: str = "http://seaweedfs:8333"
    s3_access_key: str = "frameos"
    s3_secret_key: str = "frameoslocalkey"
    s3_bucket: str = "frameos"
    s3_region: str = "us-east-1"

    # vector store (Qdrant — self-hosted in cluster)
    qdrant_url: str = "http://qdrant:6333"
    qdrant_collection: str = "frameos"


settings = Settings()
