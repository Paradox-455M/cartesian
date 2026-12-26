"""Checks, on real PostgreSQL and MySQL, what the site says about behaviour (see dialects.test.ts).

Reads {lost_update: [[schedule, mode, result]], write_skew: [[schedule, level, result]]}, where
each result is what the session on the site shows, plays every schedule with two real
connections, and prints a list of disagreements. Servers as for dialect_check.py.
"""

import json
import os
import sys
import threading
import time

import psycopg
import pymysql

PG_PORT = int(os.environ.get("POSTGRES_PORT", 5432))
MY_PORT = int(os.environ.get("MYSQL_PORT", 3306))
failures = []


def pg():
    conn = psycopg.connect(
        host="127.0.0.1", port=PG_PORT, user="postgres", password="pw", autocommit=True
    )
    conn.execute("SET search_path = c")
    return conn


def my():
    conn = pymysql.connect(
        host="127.0.0.1", port=MY_PORT, user="root", password="pw", autocommit=True
    )
    conn.cursor().execute("USE c")
    return conn


def run(conn, sql):
    cur = conn.cursor()
    cur.execute(sql)
    return (list(map(list, cur.fetchall())) if cur.description else []), cur.rowcount


def check(name, got, want):
    if got != want:
        failures.append(f"{name}: got {got!r}, expected {want!r}")


def error_of(conn, sql):
    """The class name of the error a statement raises, or None."""
    try:
        run(conn, sql)
        return None
    except Exception as error:
        return type(error).__name__


pg().execute("DROP SCHEMA IF EXISTS c CASCADE; CREATE SCHEMA c")
_setup = pymysql.connect(host="127.0.0.1", port=MY_PORT, user="root", password="pw", autocommit=True)
for statement in ("DROP DATABASE IF EXISTS c", "CREATE DATABASE c"):
    _setup.cursor().execute(statement)


# --- the lost-update session, at each database's default isolation level ---


def lost_update(connect, schedule, mode, admin, pair):
    run(admin, "UPDATE accounts SET balance = 100, version = 1")
    seen, done = {}, []
    for name in schedule:
        if name in done:
            continue
        conn = pair[name]
        if name not in seen:
            run(conn, "BEGIN")
            rows, _ = run(conn, "SELECT balance, version FROM accounts WHERE id = 1")
            seen[name] = rows[0]
            continue
        read, version = seen[name]
        if mode == "atomic":
            run(conn, "UPDATE accounts SET balance = balance - 30 WHERE id = 1")
            run(conn, "UPDATE accounts SET version = version + 1 WHERE id = 1")
        elif mode == "plain":
            run(conn, f"UPDATE accounts SET balance = {read - 30}, version = version + 1 WHERE id = 1")
        else:
            _, changed = run(
                conn,
                f"UPDATE accounts SET balance = {read - 30}, version = version + 1 "
                f"WHERE id = 1 AND version = {version}",
            )
            if not changed:
                run(conn, "ROLLBACK")
                del seen[name]
                continue
        run(conn, "COMMIT")
        done.append(name)
    for conn in pair.values():
        run(conn, "ROLLBACK")
    rows, _ = run(admin, "SELECT balance FROM accounts")
    return [[rows[0][0], len(done)]]


# --- the write-skew session, on PostgreSQL ---


def write_skew(schedule, level, admin, pair):
    run(admin, "UPDATE doctors SET on_call = true")
    isolation = "REPEATABLE READ" if level == "snapshot" else "SERIALIZABLE"
    seen, status = {}, {}
    for name in schedule:
        if name in status:
            continue
        conn = pair[name]
        try:
            if name not in seen:
                run(conn, f"BEGIN ISOLATION LEVEL {isolation}")
                rows, _ = run(conn, "SELECT count(*) FROM doctors WHERE on_call")
                seen[name] = rows[0][0]
                continue
            if seen[name] >= 2:
                run(conn, f"UPDATE doctors SET on_call = false WHERE name = '{name}'")
            run(conn, "COMMIT")
            status[name] = "committed"
        except psycopg.errors.SerializationFailure:
            run(conn, "ROLLBACK")
            status[name] = "aborted"
    for conn in pair.values():
        run(conn, "ROLLBACK")
    rows, _ = run(admin, "SELECT count(*) FROM doctors WHERE on_call")
    return [[rows[0][0], list(status.values()).count("aborted")]]


data = json.load(sys.stdin)
for label, connect in (("postgres", pg), ("mysql", my)):
    admin, pair = connect(), {"A": connect(), "B": connect()}
    run(admin, "CREATE TABLE accounts (id INTEGER PRIMARY KEY, balance INTEGER, version INTEGER)")
    run(admin, "INSERT INTO accounts VALUES (1, 100, 1)")
    for schedule, mode, shown in data["lost_update"]:
        got = lost_update(connect, schedule, mode, admin, pair)
        check(f"{label} lost update {schedule} {mode}", got, shown)

admin, pair = pg(), {"A": pg(), "B": pg()}
run(admin, "CREATE TABLE doctors (name TEXT PRIMARY KEY, on_call BOOLEAN)")
run(admin, "INSERT INTO doctors VALUES ('A', true), ('B', true)")
for schedule, level, shown in data["write_skew"]:
    check(f"write skew {schedule} {level}", write_skew(schedule, level, admin, pair), shown)


# --- claims made in lessons, problems and follow-ups ---


def both(sql):
    return {"postgres": error_of(pg(), sql), "mysql": error_of(my(), sql)}


for conn in (pg(), my()):
    run(conn, "CREATE TABLE p (price INTEGER, qty INTEGER)")
    run(conn, "INSERT INTO p VALUES (60, 2), (70, 3)")

for name, outcome in both("SELECT price * qty AS total FROM p WHERE total > 100").items():
    check(f"{name} rejects an alias in WHERE", outcome is not None, True)
for name, outcome in both("SELECT price, COUNT(*) FROM p GROUP BY qty").items():
    check(f"{name} rejects a bare column in an aggregate query", outcome is not None, True)
for name, outcome in both("SELECT (SELECT price FROM p)").items():
    check(f"{name} rejects a scalar subquery with two rows", outcome is not None, True)
check("postgres 7 / 2", run(pg(), "SELECT 7 / 2")[0], [[3]])

for name, connect in (("postgres", pg), ("mysql", my)):
    conn = connect()
    run(conn, "CREATE TABLE u (x INTEGER UNIQUE)")
    run(conn, "INSERT INTO u VALUES (NULL), (NULL)")
    check(f"{name} allows two NULLs in a unique column", run(conn, "SELECT COUNT(*) FROM u")[0], [[2]])
    check(f"{name} NOT IN with a NULL", run(conn, "SELECT 1 WHERE 5 NOT IN (SELECT x FROM u)")[0] if name == "postgres" else run(conn, "SELECT 1 FROM DUAL WHERE 5 NOT IN (SELECT x FROM u)")[0], [])

    run(conn, "CREATE TABLE tr (x INTEGER)")
    run(conn, "INSERT INTO tr VALUES (1)")
    run(conn, "BEGIN")
    run(conn, "TRUNCATE TABLE tr")
    run(conn, "ROLLBACK")
    check(
        f"{name} TRUNCATE can be rolled back",
        run(conn, "SELECT COUNT(*) FROM tr")[0] == [[1]],
        name == "postgres",
    )

# Foreign key columns: MySQL indexes them itself, PostgreSQL does not.
for conn in (pg(), my()):
    run(conn, "CREATE TABLE parent (id INTEGER PRIMARY KEY)")
    run(conn, "CREATE TABLE child (parent_id INTEGER, FOREIGN KEY (parent_id) REFERENCES parent (id))")
check("postgres indexes on the child", run(pg(), "SELECT count(*) FROM pg_indexes WHERE tablename = 'child' AND schemaname = 'c'")[0], [[0]])
check("mysql indexes on the child", len(run(my(), "SHOW INDEX FROM child")[0]), 1)

# SKIP LOCKED gives a second worker the next job; a deadlock aborts exactly one transaction.
for name, connect, seconds in (("postgres", pg, "SET lock_timeout = '10s'"), ("mysql", my, "SET innodb_lock_wait_timeout = 10")):
    a, b = connect(), connect()
    run(a, "CREATE TABLE jobs (id INTEGER PRIMARY KEY, n INTEGER)")
    run(a, "INSERT INTO jobs VALUES (1, 0), (2, 0)")
    pick = "SELECT id FROM jobs ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED"
    run(a, "BEGIN")
    run(b, "BEGIN")
    check(f"{name} SKIP LOCKED first worker", run(a, pick)[0], [[1]])
    check(f"{name} SKIP LOCKED second worker", run(b, pick)[0], [[2]])
    run(a, "ROLLBACK")
    run(b, "ROLLBACK")

    for conn in (a, b):
        run(conn, seconds)
        run(conn, "BEGIN")
    run(a, "UPDATE jobs SET n = 1 WHERE id = 1")
    run(b, "UPDATE jobs SET n = 1 WHERE id = 2")
    outcomes = []

    def cross(conn, row):
        outcomes.append(error_of(conn, f"UPDATE jobs SET n = 2 WHERE id = {row}"))
        run(conn, "ROLLBACK")

    threads = [threading.Thread(target=cross, args=(a, 2)), threading.Thread(target=cross, args=(b, 1))]
    threads[0].start()
    time.sleep(0.3)
    threads[1].start()
    for t in threads:
        t.join(30)
    check(f"{name} deadlock aborts one transaction", sorted(o is None for o in outcomes), [False, True])

json.dump(failures, sys.stdout)
