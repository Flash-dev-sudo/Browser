"""Application configuration."""

from typing import List, Optional

from pydantic import BaseSettings
try:
    from pydantic_settings import SettingsConfigDict
except ImportError:
    # For older versions of pydantic
    SettingsConfigDict = None


class Settings(BaseSettings):
    """Application settings."""

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False

    # Server Configuration
    HOST: str = "127.0.0.1"
    PORT: int = 8000
    DEBUG: bool = False

    # AI Provider Configuration
    OPENAI_API_KEY: Optional[str] = None
    AI_MODEL: str = "gpt-3.5-turbo"
    AI_TEMPERATURE: float = 0.7
    AI_MAX_TOKENS: int = 1000

    # Database Configuration
    DATABASE_URL: str = "sqlite:///./ai_browser.db"

    # Security
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # CORS Configuration
    ALLOWED_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:8080"]

    # Logging
    LOG_LEVEL: str = "INFO"

    @property
    def database_url_sync(self) -> str:
        """Get synchronous database URL for SQLAlchemy."""
        return self.DATABASE_URL.replace("sqlite://", "sqlite:///")


settings = Settings()