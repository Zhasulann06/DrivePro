import os
from pathlib import Path
import secrets
import subprocess
import urllib.request
import webbrowser
import threading

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)
BIN = Path(os.environ.get("PG_BIN", r"C:\Program Files\PostgreSQL\18\bin"))
DATA = ROOT / ".local"
CLUSTER = DATA / "pg"
PORT = 55438


def postgres(*args):
    return subprocess.run([BIN / (args[0] + ".exe"), *args[1:]], check=True)


def database():
    DATA.mkdir(exist_ok=True)
    key = DATA / "password"
    if not key.exists():
        key.write_text(secrets.token_hex(24), encoding="ascii")
    if not (CLUSTER / "PG_VERSION").exists():
        postgres("initdb", "-D", CLUSTER, "-U", "drivepro", "--encoding=UTF8",
                 "--locale=C", "--auth=scram-sha-256", f"--pwfile={key}")
    if subprocess.run([BIN / "pg_ctl.exe", "status", "-D", CLUSTER],
                      stdout=subprocess.DEVNULL).returncode:
        postgres("pg_ctl", "start", "-D", CLUSTER, "-l", DATA / "postgres.log",
                 "-o", f"-h 127.0.0.1 -p {PORT}", "-w")
    os.environ["DATABASE_URL"] = f"postgresql://drivepro:{key.read_text().strip()}@127.0.0.1:{PORT}/postgres"


if __name__ == "__main__":
    import uvicorn
    try:
        with urllib.request.urlopen("http://127.0.0.1:8040/", timeout=1) as page:
            if b"DrivePro" in page.read():
                webbrowser.open("http://127.0.0.1:8040/")
                raise SystemExit
    except OSError:
        pass
    database()
    if not os.getenv("NO_BROWSER"):
        threading.Timer(1.5, webbrowser.open, args=["http://127.0.0.1:8040"]).start()
    uvicorn.run("app:app", host="127.0.0.1", port=8040)
