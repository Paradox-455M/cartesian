"""Runs the SQL shown on the site in SQLite (see db.test.ts).

Reads a list of cases on stdin and prints one result for each. A query case
{sql, tables: [{name, columns, rows}]} gives the rows returned. A schema case
{ddl, accepts, rejects} gives [] when the inserts work and every rejected statement fails.
A string describes what went wrong.
"""

import json
import sqlite3
import sys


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
        return []
    except sqlite3.Error as error:
        return f"{type(error).__name__}: {error}"
    finally:
        db.close()


def run(case):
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
