"""Typed application settings loaded from environment variables."""

from functools import lru_cache
from pathlib import Path

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configuration for the SMART ML service."""

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    log_level: str = "INFO"
    ml_service_port: int = 8000
    internal_api_token: str = "change-me-to-a-random-local-secret"

    sentiment_model: str = "ProsusAI/finbert"
    random_seed: int = 42
    sequence_length: int = 60
    train_ratio: float = 0.70
    val_ratio: float = 0.15
    test_ratio: float = 0.15

    artifacts_dir: Path = Path("../artifacts")
    data_dir: Path = Path("../data")
    logs_dir: Path = Path("../logs")

    model_version: str = "0.1.0"

    @model_validator(mode="after")
    def validate_production_token(self) -> "Settings":
        """Fail fast if production environment uses the default insecure placeholder token."""
        if self.app_env.lower() == "production" and self.internal_api_token == "change-me-to-a-random-local-secret":
            raise ValueError(
                "Insecure configuration: INTERNAL_API_TOKEN must be changed from the default placeholder when APP_ENV is production."
            )
        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
