"""List Composio Instagram connections (id, username, status) so the workflow knows which account to post with.
Needs COMPOSIO_API_KEY in the environment or in .env. Prints no secrets."""
import json, os, urllib.request
from pathlib import Path
k = os.environ.get("COMPOSIO_API_KEY") or next((l.split("=", 1)[1].strip() for l in (Path(__file__).parent / ".env").read_text().splitlines() if l.startswith("COMPOSIO_API_KEY=")), None)
if not k: raise SystemExit("add COMPOSIO_API_KEY=... to .env first")
req = urllib.request.Request("https://backend.composio.dev/api/v3/connected_accounts?toolkit_slugs=instagram&limit=50", headers={"x-api-key": k})
for a in json.load(urllib.request.urlopen(req, timeout=60)).get("items", []):
    print(a.get("id"), a.get("status"), a.get("user_id"), json.dumps(a.get("data", {}).get("username") or a.get("alias") or ""))
