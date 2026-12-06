import sys, time
from pathlib import Path
import common
if __name__ == "__main__":
    story, style, out = sys.argv[1], sys.argv[2], sys.argv[3]
    t = time.time()
    p = common.render(Path(story), style, out)
    print("DONE", p, round(time.time() - t), "s", flush=True)
