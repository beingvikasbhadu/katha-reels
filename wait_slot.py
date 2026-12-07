"""Sleep until the posting slot (11:00, 18:00 or 21:00 IST).
SLOT=HH:MM (passed by kick.yml) pins the slot: wait for it, or post right away if it already passed.
Without SLOT (manual run): the nearest slot not more than 45 min in the past; POST_NOW=true skips the wait.
"""
import datetime as dt, os, time
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
SLOTS = [(11, 0), (18, 0), (21, 0)]
now = dt.datetime.now(IST)
pin = os.environ.get("SLOT", "").strip()
if pin:
    h, m = map(int, pin.split(":"))
    best = now.replace(hour=h, minute=m, second=0, microsecond=0)
else:
    best = min(s for day in (0, 1) for h, m in SLOTS
               for s in [(now + dt.timedelta(days=day)).replace(hour=h, minute=m, second=0, microsecond=0)]
               if s - now > dt.timedelta(minutes=-45))
wait = (best - now).total_seconds()
if os.environ.get("POST_NOW") == "true" or wait <= 0 or wait > 4 * 3600:
    print(f"posting now (slot {best:%H:%M}, wait would be {wait / 60:.0f} min)")
else:
    print(f"waiting {wait / 60:.0f} min for the {best:%H:%M} IST slot", flush=True); time.sleep(wait)
