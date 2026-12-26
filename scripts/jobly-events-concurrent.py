"""Exercise the deployed SQL contract in independent local psql sessions."""
import json
import os
import subprocess
import time

DATABASE = "jobly_event_concurrency_test"
PSQL = ["psql", "-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-h", "127.0.0.1",
        "-p", "5432", "-U", "postgres", "-d", DATABASE]
OPTIONS = "-c statement_timeout=25000 -c idle_in_transaction_session_timeout=35000 -c timezone=UTC"


def settings(name):
    return {**os.environ, "PGAPPNAME": name, "PGOPTIONS": OPTIONS}


def query(sql):
    return subprocess.run(PSQL, input=sql + "\n", text=True, capture_output=True,
                          check=True, timeout=8, env=settings("jobly-observer")).stdout.strip()


def require(actual, expected, stage):
    if actual != expected:
        raise RuntimeError(f"{stage}: expected {expected!r}, got {actual!r}")


def booking(event, actor, action):
    # All arguments are fixed fixture constants, never supplied by the workflow.
    return f"select public.jobly_event_booking('{event}', '{actor}', '{action}');"


def response(event, registered, remaining):
    return {"eventId": event, "registered": registered, "remaining": remaining, "open": True}


def read(event, actor, registered, remaining):
    body = query("set role service_role; " + booking(event, actor, "READ"))
    require(json.loads(body), response(event, registered, remaining), "readback")


def wait_for(sql, stage):
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline:
        if query(sql) == "t":
            return
        time.sleep(0.08)
    raise RuntimeError(f"{stage}: required database state was never observed")


def start(name, event, actor):
    proc = subprocess.Popen(PSQL, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                            stderr=subprocess.PIPE, text=True, env=settings(name))
    proc.stdin.write("begin; set local role service_role;\n" + booking(event, actor, "REGISTER") + "\n")
    proc.stdin.flush()
    return proc


def finish(proc, command):
    out, err = proc.communicate(command + ";\n", timeout=15)
    if proc.returncode:
        raise RuntimeError(f"psql failed: {err[:600]}")
    return json.loads(out)


def race(label, first, second, second_expected, rollback=False):
    # Keep the first INSERT uncommitted. The second backend must actually wait
    # on that transaction. A serial test, or a missing lock, cannot pass here.
    a = start("jobly-first", *first)
    b = None
    try:
        wait_for("""
            select exists (select from pg_stat_activity
              where datname=current_database() and application_name='jobly-first'
              and state='idle in transaction' and query like '%jobly_event_booking%');
        """, "first registration")
        b = start("jobly-second", *second)
        wait_for("""
            select exists (select from pg_stat_activity a join pg_stat_activity b
              on a.pid = any(pg_blocking_pids(b.pid))
              where a.datname=current_database() and b.datname=current_database()
              and a.application_name='jobly-first' and b.application_name='jobly-second'
              and b.state='active' and b.wait_event_type='Lock'
              and b.query like '%jobly_event_booking%');
        """, "concurrent registration")
        # A third connection must still see the last committed state.
        read(*first, False, 1)
        require(finish(a, "rollback" if rollback else "commit"),
                response(first[0], True, 0), "first claimant")
        require(finish(b, "commit"), second_expected, "second claimant")
    finally:
        for proc in (a, b):
            if proc and proc.poll() is None:
                proc.kill()
                proc.communicate(timeout=5)

    winner = second if rollback else first
    for event, actor in (first, second):
        read(event, actor, (event, actor) == winner, int(event != winner[0]))
    ids = ",".join(f"'{event}'" for event in (first[0], second[0]))
    rows = query(f"""select "eventId" || ':' || "userId" from public."JoblyEventBooking"
                      where "eventId" in ({ids}) order by 1;""")
    require(rows, ":".join(winner), "exactly one committed registration")
    print(f"PASS {label} | lock observed | uncommitted row hidden | both replies and stored owner verified", flush=True)


if __name__ == "__main__":
    require(query("select current_database();"), DATABASE, "isolated database")
    race("last seat", ("last-seat", "seat-a"), ("last-seat", "seat-b"), {"error": "FULL"})
    race("same actor retry", ("same-request", "retry"), ("same-request", "retry"),
         response("same-request", True, 0))
    race("overlap", ("slot-a", "slot"), ("slot-b", "slot"), {"error": "OVERLAP"})
    race("rollback frees seat", ("rollback-seat", "rollback-a"), ("rollback-seat", "rollback-b"),
         response("rollback-seat", True, 0), rollback=True)
    adjacent = query("set role service_role; " + booking("slot-next", "slot", "REGISTER"))
    require(json.loads(adjacent), response("slot-next", True, 0), "adjacent time slot")
    read("slot-next", "slot", True, 0)
    print("PASS exactly adjacent slots allowed | 4 verified lock waits and 1 boundary case")
