"""In-memory thread-safe store for background ML training jobs."""

from dataclasses import dataclass, field
from datetime import UTC, datetime
from threading import Lock
from uuid import uuid4


@dataclass
class JobRecord:
    """State of a background training job."""

    job_id: str
    ticker: str
    status: str = "queued"
    created_at: str = field(default_factory=lambda: datetime.now(UTC).isoformat())
    updated_at: str = field(default_factory=lambda: datetime.now(UTC).isoformat())
    result: dict | None = None
    error: str | None = None


class JobStore:
    """Thread-safe in-memory job registry."""

    def __init__(self) -> None:
        self._jobs: dict[str, JobRecord] = {}
        self._lock = Lock()

    def create(self, ticker: str) -> JobRecord:
        """Create and store a new queued job."""
        job_id = uuid4().hex
        record = JobRecord(job_id=job_id, ticker=ticker.upper())
        with self._lock:
            self._jobs[job_id] = record
        return record

    def update(
        self,
        job_id: str,
        status: str,
        result: dict | None = None,
        error: str | None = None,
    ) -> JobRecord | None:
        """Update job status, result, or error."""
        with self._lock:
            record = self._jobs.get(job_id)
            if record is None:
                return None
            record.status = status
            record.updated_at = datetime.now(UTC).isoformat()
            if result is not None:
                record.result = result
            if error is not None:
                record.error = error
            return record

    def get(self, job_id: str) -> JobRecord | None:
        """Fetch a job record by ID."""
        with self._lock:
            return self._jobs.get(job_id)


job_store = JobStore()
