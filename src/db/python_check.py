"""Runs the SQL shown on the site in SQLite (see db.test.ts).

Reads [{sql, tables: [{name, columns, rows}]}] on stdin and prints, for each, the rows the
query returns, or a string describing why it failed.
"""

import json
import sqlite3
import sys


def run(case):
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
