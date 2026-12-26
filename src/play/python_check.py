"""Runs each spot-the-bug puzzle before and after its change (see play.test.ts).

Reads [{source, broken, call}] on stdin and prints [{expected, actual}]: the repr of what
the call returns in each version.
"""

import json
import sys
from collections import deque
from heapq import heapify, heappop, heappush
from math import ceil, inf


def run(source, call):
    ns = dict(
        deque=deque, heapify=heapify, heappop=heappop, heappush=heappush, ceil=ceil, inf=inf
    )
    try:
        exec(source, ns)
        return repr(eval(call, ns))
    except Exception as error:  # shows up as a mismatch against the stated output
        return f"{type(error).__name__}: {error}"


json.dump(
    [
        {"expected": run(c["source"], c["call"]), "actual": run(c["broken"], c["call"])}
        for c in json.load(sys.stdin)
    ],
    sys.stdout,
)
