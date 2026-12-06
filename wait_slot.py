"""Sleep until the next posting slot (11:00 or 18:00 IST). Posts right away if the slot already passed by < 2h."""
import datetime as dt, os, time
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
SLOTS = [(11, 0), (18, 0)]
now = dt.datetime.now(IST)
best = None
for day in (0, 1):
    for h, m in SLOTS:
        s = (now + dt.timedelta(days=day)).replace(hour=h, minute=m, second=0, microsecond=0)
        if s - now > dt.timedelta(hours=-2) and (best is None or s < best): best = s
wait = (best - now).total_seconds()
if os.environ.get("POST_NOW") == "true" or wait <= 0 or wait > 4 * 3600:
    print(f"posting now (slot {best:%H:%M}, wait would be {wait / 60:.0f} min)")
else:
    print(f"waiting {wait / 60:.0f} min for the {best:%H:%M} IST slot", flush=True); time.sleep(wait)
