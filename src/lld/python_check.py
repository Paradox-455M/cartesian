"""Runs the Python shown in the LLD track (see lld.test.ts).

Reads {"cases": [{id, source, input}], "skeletons": {slug: code}} on stdin and prints
{"outputs": [...], "errors": {slug: message}}: what each session's code really produces,
to compare with what its trace shows, and any question skeleton that fails its asserts.
"""

import json
import sys

DRIVERS = {}


def driver(session_id):
    def register(fn):
        DRIVERS[session_id] = fn
        return fn

    return register


@driver("lld-parking")
def parking(ns, inp):
    lot = ns["ParkingLot"](inp["size"])
    out = []
    for e in inp["events"]:
        car = e.upper()
        out.append(f"{car}: {lot.park(car) if e == car else lot.leave(car)}")
    return out


@driver("lld-library")
def library(ns, inp):
    lib = ns["Library"](["A", "B", "C"])
    asha = ns["Member"]("Asha", inp["limit"])
    ben = ns["Member"]("Ben", inp["limit"])
    out = []
    for a in inp["actions"]:
        if a in "123":
            title = "ABC"[int(a) - 1]
            out.append(f"{title}: {lib.give_back(title)}")
        else:
            title = a.upper()
            out.append(f"{title}: {lib.lend(title, asha if a == title else ben)}")
    return out


KINDS = {"r": "regular", "m": "member", "s": "staff"}


@driver("lld-checkout-before")
def checkout_before(ns, inp):
    checkout = ns["Checkout"]()
    out = [checkout.place(KINDS[k], inp["amount"]) for k in inp["orders"]]
    assert checkout.saved == out
    return out


@driver("lld-checkout-after")
def checkout_after(ns, inp):
    receipts = ns["Receipts"]()
    rules = {"regular": ns["Regular"](), "member": ns["Member"](), "staff": ns["Staff"]()}
    checkout = ns["Checkout"](rules, receipts)
    out = [checkout.place(KINDS[k], inp["amount"]) for k in inp["orders"]]
    assert receipts.saved == out
    return out


@driver("lld-refunds-before")
def refunds_before(ns, inp):
    kinds = {"c": ns["Card"], "g": ns["GiftCard"]}
    log = []
    try:
        ns["cancel_order"]([kinds[m](inp["amount"]) for m in inp["methods"]], log)
    except RuntimeError as error:
        log.append(f"crash: {error}")
    return log


@driver("lld-refunds-after")
def refunds_after(ns, inp):
    class Notifier:
        def __init__(self):
            self.sent = []

        def send(self, text):
            self.sent.append(text)

    notifier = Notifier()
    order = ns["Order"](notifier)
    for m in inp["methods"]:
        (order.add_card if m == "c" else order.add_gift)(inp["amount"])
    order.pay()
    order.cancel()
    return notifier.sent


def run(source):
    ns = {"__name__": "shown"}
    exec(compile(source, "<shown>", "exec"), ns)
    return ns


def main():
    request = json.load(sys.stdin)
    outputs = []
    for case in request["cases"]:
        try:
            outputs.append(DRIVERS[case["id"]](run(case["source"]), case["input"]))
        except Exception as error:  # reported per case, so one failure names itself
            outputs.append(f"{type(error).__name__}: {error}")
    errors = {}
    for slug, code in request["skeletons"].items():
        try:
            run(code)
        except Exception as error:
            errors[slug] = f"{type(error).__name__}: {error}"
    json.dump({"outputs": outputs, "errors": errors}, sys.stdout)


main()
