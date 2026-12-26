"""Runs the site's SQL on PostgreSQL and MySQL (see dialects.test.ts).

Reads {kinds, cases} on stdin and prints {postgres, mysql} for each case. A query case gives the
rows returned. A schema case is tried on PostgreSQL only, since MySQL's DDL differs, and gives []
when the inserts work and every rejected statement fails. A string says what went wrong.

Servers: POSTGRES_PORT and MYSQL_PORT on localhost, password "pw". Everything in the database
"t" (MySQL) and the schema "t" (PostgreSQL) is dropped.
"""

import json
import os
import sys
from decimal import Decimal

import psycopg
import pymysql

pg = psycopg.connect(
    host="127.0.0.1",
    port=int(os.environ.get("POSTGRES_PORT", 5432)),
    user="postgres",
    password="pw",
    autocommit=True,
)
my = pymysql.connect(
    host="127.0.0.1",
    port=int(os.environ.get("MYSQL_PORT", 3306)),
    user="root",
    password="pw",
    autocommit=True,
)


def plain(rows):
    return [[float(v) if isinstance(v, Decimal) else v for v in row] for row in rows]


def reset(db, dialect):
    cur = db.cursor()
    if dialect == "postgres":
        cur.execute("DROP SCHEMA IF EXISTS t CASCADE; CREATE SCHEMA t; SET search_path = t")
    else:
        for statement in ("DROP DATABASE IF EXISTS t", "CREATE DATABASE t", "USE t"):
            cur.execute(statement)
    return cur


def query(db, dialect, case, kinds):
    cur = reset(db, dialect)
    quote = '"' if dialect == "postgres" else "`"
    text = "TEXT" if dialect == "postgres" else "VARCHAR(100)"
    for t in case["tables"]:
        columns = ", ".join(
            f"{quote}{c}{quote} {'INTEGER' if kinds.get(t['name'] + '.' + c) == 'int' else text}"
            for c in t["columns"]
        )
        cur.execute(f"CREATE TABLE {t['name']} ({columns})")
        if t["rows"]:
            marks = ", ".join(["%s"] * len(t["columns"]))
            cur.executemany(f"INSERT INTO {t['name']} VALUES ({marks})", t["rows"])
    cur.execute(case["sql"])
    return plain(cur.fetchall())


def schema(case):
    cur = reset(pg, "postgres")
    cur.execute(case["ddl"])
    if case["accepts"]:
        cur.execute(case["accepts"])
    for statement in case["rejects"]:
        try:
            cur.execute(statement)
        except psycopg.errors.IntegrityError:
            continue
        except psycopg.errors.RaiseException:
            continue
        return f"accepted: {statement}"
    return []


def attempt(fn, *args):
    try:
        return fn(*args)
    except Exception as error:
        pg.rollback()
        return f"{type(error).__name__}: {error}"


data = json.load(sys.stdin)
out = []
for case in data["cases"]:
    if "ddl" in case:
        out.append({"postgres": attempt(schema, case), "mysql": None})
    else:
        out.append(
            {
                "postgres": attempt(query, pg, "postgres", case, data["kinds"]),
                "mysql": attempt(query, my, "mysql", case, data["kinds"]),
            }
        )
json.dump(out, sys.stdout)
