"""Event names, and the code that sends the trigger event.

How an announcement email goes out (the functions are in functions.py):

    create_announcement
      -> ANNOUNCEMENT_EMAIL_REQUESTED          one event per announcement
      -> fan-out function                      pages through the recipients and sends
      -> ANNOUNCEMENT_EMAIL_QUEUED             one event per recipient
      -> worker function                       batches those events, then one Resend call per batch

This module must not import functions.py: the announcements app imports it on every request.
"""

import logging

logger = logging.getLogger(__name__)

# data: {"announcement_id": int}
ANNOUNCEMENT_EMAIL_REQUESTED = "announcements/email.requested"

# data: {"announcement_id": int, "user_id": int}
ANNOUNCEMENT_EMAIL_QUEUED = "announcements/email.queued"


def request_announcement_email(announcement_id: int) -> bool:
    """Send the one event that starts emailing an announcement. Returns whether it was sent.

    Never raises. An unreachable Inngest must not turn an announcement that is already
    published into an error, so a failure is logged and the announcement stays as it is.
    """
    # Imported here so nothing from Inngest is loaded while the feature is switched off.
    from django.conf import settings

    if not settings.ANNOUNCEMENT_EMAILS_ENABLED:
        return False

    import inngest

    from .client import inngest_client

    try:
        inngest_client.send_sync(
            inngest.Event(
                name=ANNOUNCEMENT_EMAIL_REQUESTED,
                # A repeated send of the same announcement is ignored by Inngest.
                id=f"announcement-{announcement_id}-email-requested",
                data={"announcement_id": announcement_id},
            )
        )
    except Exception:
        logger.exception(
            "announcement_email_not_requested announcement_id=%s", announcement_id
        )
        return False

    logger.info("announcement_email_requested announcement_id=%s", announcement_id)
    return True
