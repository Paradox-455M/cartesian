"""Runs the SQL shown on the site in SQLite (see db.test.ts).

Reads a list of cases on stdin and prints one result for each. A query case
{sql, tables: [{name, columns, rows}]} gives the rows returned. A schema case
{ddl, accepts, rejects} gives [] when the inserts work and every rejected statement fails.
Its plans, if any, are checked with
EXPLAIN QUERY PLAN. A Python case {source, call} gives what the call returns.
A string describes what went wrong.
"""

import json
import sqlite3
import sys
from bisect import bisect_left, insort


def schema(case):
    db = sqlite3.connect(":memory:")
    db.execute("PRAGMA foreign_keys = ON")
    try:
        db.executescript(case["ddl"])
        db.executescript(case["accepts"])
        for statement in case["rejects"]:
            try:
                db.execute(statement)
            except sqlite3.IntegrityError:
                continue
            return f"accepted: {statement}"
        for plan in case.get("plans", []):
            rows = db.execute("EXPLAIN QUERY PLAN " + plan["sql"]).fetchall()
            detail = "; ".join(row[-1] for row in rows)
            wanted = plan["uses"]
            if (wanted and f"INDEX {wanted}" not in detail) or (not wanted and "INDEX" in detail):
                return f"plan for {plan['sql']!r}: {detail}"
        return []
    except sqlite3.Error as error:
        return f"{type(error).__name__}: {error}"
    finally:
        db.close()


def python(case):
    ns = {"bisect_left": bisect_left, "insort": insort, "Node": Node, "levels": levels}
    try:
        exec(case["source"], ns)
        return json.loads(json.dumps(eval(case["call"], ns)))
    except Exception as error:
        return f"{type(error).__name__}: {error}"


class Node:
    def __init__(self, keys=None, children=None):
        self.keys = keys or []
        self.children = children or []


def levels(root):
    rows, level, depth = [], [root], 0
    while level:
        rows += [[depth, " ".join(map(str, node.keys))] for node in level]
        level = [child for node in level for child in node.children]
        depth += 1
    return rows


def run(case):
    if "source" in case:
        return python(case)
    if "ddl" in case:
        return schema(case)
    db = sqlite3.connect(":memory:")
    try:
        for t in case["tables"]:
            columns = ", ".join(f'"{c}"' for c in t["columns"])
            db.execute(f'CREATE TABLE "{t["name"]}" ({columns})')
            marks = ", ".join("?" * len(t["columns"]))
            db.executemany(f'INSERT INTO "{t["name"]}" VALUES ({marks})', t["rows"])
        return [list(row) for row in db.execute(case["sql"])]
    except sqlite3.Error as error:
        return f"{type(error).__name__}: {error}"
    finally:
        db.close()


json.dump([run(c) for c in json.load(sys.stdin)], sys.stdout)
