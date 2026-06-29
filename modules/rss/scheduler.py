"""
modules/rss/scheduler.py
------------------------
Optional background scheduler for automatic RSS ingestion.

This module provides a ready-to-use APScheduler-based scheduler that can be
enabled in future phases.  It is intentionally NOT started automatically —
call ``start_scheduler()`` explicitly (e.g. from app.py) when you are ready
to enable automatic polling.

Dependencies
------------
APScheduler is NOT in requirements.txt by default.  If you want to enable
automatic scheduling, install it first:

    pip install apscheduler

Then uncomment the ``start_scheduler()`` call in app.py.
"""

import logging
from typing import Callable

from modules.utils.logger import get_logger

logger = get_logger(__name__)

# ---------------------------------------------------------------------------
# Type alias
# ---------------------------------------------------------------------------
JobFunc = Callable[[], None]

# ---------------------------------------------------------------------------
# Default schedule
# ---------------------------------------------------------------------------
DEFAULT_INTERVAL_HOURS: int = 6   # Run every 6 hours by default


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def start_scheduler(job: JobFunc, interval_hours: int = DEFAULT_INTERVAL_HOURS) -> None:
    """
    Start a background scheduler that calls ``job`` every ``interval_hours``.

    Parameters
    ----------
    job : callable
        The function to execute on the schedule.
        Typically this will be ``rss_pipeline.run_pipeline`` wrapped in an
        application-context push.
    interval_hours : int
        How often (in whole hours) to run the job.  Default is 6.

    Notes
    -----
    This function is intentionally NOT called anywhere in the codebase by
    default.  Uncomment the relevant line in ``app.py`` to activate it.
    """
    try:
        from apscheduler.schedulers.background import BackgroundScheduler  # noqa: PLC0415
        from apscheduler.triggers.interval import IntervalTrigger  # noqa: PLC0415
    except ImportError:
        logger.error(
            "APScheduler is not installed. "
            "Run 'pip install apscheduler' and add it to requirements.txt "
            "before calling start_scheduler()."
        )
        return

    scheduler = BackgroundScheduler(
        job_defaults={"coalesce": True, "max_instances": 1},
        logger=logging.getLogger("apscheduler"),
    )

    trigger = IntervalTrigger(hours=interval_hours)
    scheduler.add_job(
        func=job,
        trigger=trigger,
        id="rss_ingestion",
        name=f"RSS Ingestion (every {interval_hours}h)",
        replace_existing=True,
    )

    scheduler.start()
    logger.info(
        "RSS scheduler started — running every %d hour(s).", interval_hours
    )


def stop_scheduler(scheduler) -> None:
    """
    Gracefully shut down a running scheduler.

    Parameters
    ----------
    scheduler : BackgroundScheduler
        The scheduler instance returned from ``start_scheduler``.
    """
    if scheduler and scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("RSS scheduler stopped.")
