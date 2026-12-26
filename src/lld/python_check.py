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


@driver("lld-report-before")
def report_before(ns, inp):
    cls = ns[inp["format"].title() + inp["delivery"].title() + "Report"]
    return [cls(f"R{i}").publish() for i in inp["ids"]]


@driver("lld-report-after")
def report_after(ns, inp):
    fmt = ns[inp["format"].title()]()
    delivery = ns[inp["delivery"].title()]()
    return [ns["Report"](f"R{i}", fmt, delivery).publish() for i in inp["ids"]]


@driver("lld-factory")
def factory(ns, inp):
    ext = {"j": "json", "c": "csv", "x": "xml"}
    names = [f"f{i + 1}.{ext[f]}" for i, f in enumerate(inp["files"])]
    return ns["load"](ns["ParserFactory"](), names)


@driver("lld-builder")
def builder(ns, inp):
    toppings = {"c": "cheese", "m": "mushroom", "o": "olive"}
    b = ns["PizzaBuilder"]()
    try:
        if inp["size"] != "none":
            b.size(inp["size"])
        for t in inp["toppings"]:
            b.add(toppings[t])
        return [b.build().describe()]
    except ValueError as error:
        return [f"error: {error}"]


@driver("lld-decorator")
def decorator(ns, inp):
    drink = ns["Coffee"]()
    for e in inp["extras"]:
        drink = ns["Milk" if e == "m" else "Syrup"](drink)
    return [f"{drink.name()}: {drink.cost()}"]


@driver("lld-adapter")
def adapter(ns, inp):
    checkout = ns["Checkout"](ns["BankAdapter"](ns["OldBank"]()))
    return [checkout.buy(paise) for paise in inp["amounts"]]


@driver("lld-strategy")
def strategy(ns, inp):
    cls = ns["Cheapest" if inp["strategy"] == "cheap" else "Fastest"]
    options = [("post", inp["post"], 5), ("courier", inp["courier"], 2), ("air", inp["air"], 1)]
    return [ns["Shipping"](cls()).quote(options)]


@driver("lld-observer")
def observer(ns, inp):
    log = []
    stock = ns["Stock"]()
    stock.subscribe(ns["Display"](log))
    stock.subscribe(ns["Alert"](inp["limit"], log))
    for price in inp["prices"]:
        stock.set_price(price)
    return log


@driver("lld-state")
def state(ns, inp):
    doc = ns["Document"]()
    actions = {"s": doc.submit, "a": doc.approve, "r": doc.reject}
    return [actions[a]() for a in inp["actions"]]


@driver("lld-command")
def command(ns, inp):
    editor = ns["Editor"]()
    history = ns["History"](editor)
    out = []
    for k in inp["keys"]:
        if k == "<":
            history.undo()
        elif k == ">":
            history.redo()
        else:
            history.execute(ns["Type"](k))
        out.append(editor.text or "(empty)")
    return out


def two_withdrawals(ns, inp):
    """Takes turns between two generator "threads", as the schedule says, then finishes them."""
    account = ns["Account"](inp["balance"])
    threads = {name: account.withdraw(inp["amount"]) for name in "ab"}
    out = []

    def turn(name):
        if name not in threads:
            return
        try:
            next(threads[name])
        except StopIteration as done:
            out.append(f"{name.upper()}: {done.value}")
            del threads[name]

    for name in inp["schedule"]:
        turn(name)
    for _ in range(2):
        for name in "ab":
            for _ in range(4):
                turn(name)
    out.append(f"balance: {account.balance}")
    return out


DRIVERS["lld-race"] = DRIVERS["lld-lock"] = two_withdrawals


def signups(signup, inp):
    return [signup.register(f"{c}@x.io") for c in inp["signups"]]


@driver("lld-signup-before")
def signup_before(ns, inp):
    out = signups(ns["Signup"](), inp)
    return out + [f"real emails sent: {ns['Mailer'].sent_for_real}"]


@driver("lld-signup-after")
def signup_after(ns, inp):
    mailer = ns["FakeMailer"]()
    out = signups(ns["Signup"](mailer), inp)
    outbox = ", ".join(mailer.outbox) or "empty"
    return out + ["real emails sent: 0", f"fake outbox: {outbox}"]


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
