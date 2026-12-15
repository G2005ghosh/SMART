"""Trading-day and market-close date helpers."""

from datetime import UTC, date, datetime, time, timedelta
from zoneinfo import ZoneInfo

MARKET_TZ_BY_SUFFIX = {
    ".NS": ZoneInfo("Asia/Kolkata"),
    ".BO": ZoneInfo("Asia/Kolkata"),
}
DEFAULT_MARKET_TZ = ZoneInfo("America/New_York")

MARKET_CLOSE_BY_SUFFIX = {
    ".NS": time(15, 30),
    ".BO": time(15, 30),
}
DEFAULT_MARKET_CLOSE = time(16, 0)


def parse_iso_date(value: str | date | datetime) -> date:
    """Parse an ISO date or datetime string into a date object."""
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    return datetime.fromisoformat(value).date()


def next_trading_day(current_date: date, trading_dates: list[date] | None = None) -> date:
    """Return the next trading day on or after current_date + 1 day."""
    candidate = current_date + timedelta(days=1)
    if trading_dates:
        for d in trading_dates:
            if d >= candidate:
                return d
    while candidate.weekday() >= 5:
        candidate += timedelta(days=1)
    return candidate


def generate_future_trading_dates(last_date: date, horizon: int) -> list[date]:
    """Generate `horizon` weekday trading dates strictly after `last_date`."""
    dates: list[date] = []
    cursor = last_date
    while len(dates) < horizon:
        cursor += timedelta(days=1)
        if cursor.weekday() < 5:
            dates.append(cursor)
    return dates


def map_publication_to_trading_date(
    published_at: datetime | str,
    ticker: str,
    trading_dates: list[date] | None = None,
) -> date:
    """Map an article timestamp to its effective trading date.

    Articles published after market close are shifted to the next trading day.
    """
    if isinstance(published_at, str):
        dt = datetime.fromisoformat(published_at)
    else:
        dt = published_at

    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=UTC)

    suffix = ""
    upper_ticker = ticker.upper()
    if "." in upper_ticker:
        suffix = "." + upper_ticker.split(".")[-1]

    tz = MARKET_TZ_BY_SUFFIX.get(suffix, DEFAULT_MARKET_TZ)
    close_time = MARKET_CLOSE_BY_SUFFIX.get(suffix, DEFAULT_MARKET_CLOSE)

    local_dt = dt.astimezone(tz)
    pub_date = local_dt.date()

    # Weekend articles or after-close articles shift to the next trading day
    if local_dt.weekday() >= 5 or local_dt.time() >= close_time:
        return next_trading_day(pub_date, trading_dates)

    if trading_dates and pub_date not in trading_dates:
        for d in trading_dates:
            if d >= pub_date:
                return d
    return pub_date
