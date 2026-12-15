"""Structured logging configuration writing to console and logs/."""

import logging
import sys
from pathlib import Path


def setup_logging(log_level: str = "INFO", logs_dir: Path | None = None) -> logging.Logger:
    """Configure application logger without exposing secrets."""
    logger = logging.getLogger("smart.ml")
    if logger.handlers:
        return logger

    level = getattr(logging, log_level.upper(), logging.INFO)
    logger.setLevel(level)

    formatter = logging.Formatter(
        fmt="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
        datefmt="%Y-%m-%dT%H:%M:%S",
    )

    stream_handler = logging.StreamHandler(sys.stdout)
    stream_handler.setFormatter(formatter)
    logger.addHandler(stream_handler)

    if logs_dir is not None:
        try:
            logs_dir.mkdir(parents=True, exist_ok=True)
            file_handler = logging.FileHandler(logs_dir / "ml-service.log", encoding="utf-8")
            file_handler.setFormatter(formatter)
            logger.addHandler(file_handler)
        except OSError:
            logger.warning("Could not initialize file logging in %s", logs_dir)

    return logger
