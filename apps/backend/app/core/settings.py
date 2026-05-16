from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    env: str = "dev"
    port: int = 8080

    gemini_api_key: str = ""
    groq_api_key: str = ""
    pexels_api_key: str = ""

    s3_endpoint_url: str = "http://seaweedfs:8333"
    s3_public_url: str = "http://localhost:30333"
    s3_access_key: str = "frameos"
    s3_secret_key: str = "frameoslocalkey"
    s3_bucket: str = "frameos"
    s3_region: str = "us-east-1"

    qdrant_url: str = "http://qdrant:6333"
    qdrant_collection: str = "frameos"

    ollama_url: str = "http://ollama-host:11434"
    ollama_text_model: str = "llama3.2:3b"
    ollama_embed_model: str = "nomic-embed-text"
    ollama_multimodal_model: str = "gemma3:4b"

    default_llm_provider: str = "gemini"

    whisper_model: str = "base.en"
    whisper_device: str = "cpu"
    whisper_compute_type: str = "int8"

    sqlite_path: str = "/data/frameos.db"


settings = Settings()


def is_real_gemini_key() -> bool:
    key = settings.gemini_api_key
    return bool(key) and key != "REPLACE_ME"
