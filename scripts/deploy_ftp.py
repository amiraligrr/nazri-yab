#!/usr/bin/env python3
"""Deploy the built site to the cPanel document root over FTPS.

Credentials are read from the environment and are never stored in this file:

    FTP_HOST=... FTP_USER=... FTP_PASS=... \
    DEPLOY_ENV_FILE=/path/to/production.env \
    python3 scripts/deploy_ftp.py

Options:
    --backend-only   upload only the backend + database
    --frontend-only  upload only the static export + front controllers
    --skip-setup     do not print the setup URL reminder
"""

from __future__ import annotations

import ftplib
import os
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
FRONTEND_OUT = ROOT / "frontend" / "out"
BACKEND = ROOT / "backend"
DATABASE = ROOT / "database"
DEPLOY = ROOT / "deploy"

SKIP_BACKEND_DIRS = {"vendor", "tests", "node_modules", ".git", "__pycache__"}
SKIP_STORAGE = {"uploads", "logs", "cache"}


def connect() -> ftplib.FTP_TLS:
    host = os.environ.get("FTP_HOST", "amiraligrr.ir")
    user = os.environ["FTP_USER"]
    password = os.environ["FTP_PASS"]
    ftp = ftplib.FTP_TLS(host, timeout=90)
    ftp.login(user, password)
    ftp.prot_p()
    ftp.set_pasv(True)
    return ftp


def ensure_dir(ftp: ftplib.FTP_TLS, remote: str) -> None:
    parts = [part for part in remote.strip("/").split("/") if part]
    current = ""
    for part in parts:
        current += "/" + part
        try:
            ftp.cwd(current)
        except ftplib.error_perm:
            ftp.mkd(current)
            ftp.cwd(current)
    ftp.cwd("/")


def upload(ftp: ftplib.FTP_TLS, local: pathlib.Path, remote: str) -> None:
    ensure_dir(ftp, str(pathlib.PurePosixPath(remote).parent))
    with local.open("rb") as handle:
        ftp.storbinary(f"STOR {remote}", handle)
    try:
        ftp.sendcmd(f"SITE CHMOD 644 {remote}")
    except ftplib.error_perm:
        pass


def upload_tree(ftp: ftplib.FTP_TLS, local_root: pathlib.Path, remote_root: str, skip_dirs: set[str]) -> int:
    count = 0
    for path in sorted(local_root.rglob("*")):
        relative = path.relative_to(local_root)
        if any(part in skip_dirs for part in relative.parts):
            continue
        if path.is_dir():
            ensure_dir(ftp, f"{remote_root}/{relative.as_posix()}")
            continue
        if path.name == ".gitkeep":
            continue
        upload(ftp, path, f"{remote_root}/{relative.as_posix()}")
        count += 1
    return count


def upload_backend(ftp: ftplib.FTP_TLS) -> None:
    ensure_dir(ftp, "/_backend")
    ensure_dir(ftp, "/_backend/storage/uploads")
    ensure_dir(ftp, "/_backend/storage/logs")
    ensure_dir(ftp, "/_backend/storage/cache")
    ensure_dir(ftp, "/_backend/database/migrations")

    uploaded = upload_tree(ftp, BACKEND, "/_backend", SKIP_BACKEND_DIRS)

    # Storage files are runtime data; only directories are needed.
    for storage in ("uploads", "logs", "cache"):
        try:
            ftp.cwd(f"/_backend/storage/{storage}")
        except ftplib.error_perm:
            ensure_dir(ftp, f"/_backend/storage/{storage}")

    for migration in sorted((DATABASE / "migrations").glob("*.sql")):
        upload(ftp, migration, f"/_backend/database/migrations/{migration.name}")

    env_file = os.environ.get("DEPLOY_ENV_FILE")
    if env_file:
        upload(ftp, pathlib.Path(env_file), "/_backend/.env")

    if "--with-setup" in sys.argv:
        upload(ftp, ROOT / "deploy" / "setup.php", "/setup.php")
    upload(ftp, ROOT / "deploy" / "root.htaccess", "/.htaccess")
    upload(ftp, ROOT / "deploy" / "api" / "index.php", "/api/index.php")
    upload(ftp, ROOT / "deploy" / "api" / ".htaccess", "/api/.htaccess")

    print(f"Backend uploaded ({uploaded} files) + migrations + env + front controllers.")


def upload_frontend(ftp: ftplib.FTP_TLS) -> None:
    if not FRONTEND_OUT.is_dir():
        raise SystemExit("frontend/out does not exist; run `npm run build` first.")

    uploaded = upload_tree(ftp, FRONTEND_OUT, "", set())
    upload(ftp, ROOT / "deploy" / "root.htaccess", "/.htaccess")
    print(f"Frontend uploaded ({uploaded} files).")


def main() -> None:
    mode = "all"
    if "--backend-only" in sys.argv:
        mode = "backend"
    elif "--frontend-only" in sys.argv:
        mode = "frontend"

    ftp = connect()
    try:
        if mode in ("all", "backend"):
            upload_backend(ftp)
        if mode in ("all", "frontend"):
            upload_frontend(ftp)
    finally:
        ftp.quit()

    if "--skip-setup" not in sys.argv:
        print("Next: run the one-time setup endpoint, then delete /setup.php.")
        print("See docs/DEPLOYMENT.md.")


if __name__ == "__main__":
    main()
