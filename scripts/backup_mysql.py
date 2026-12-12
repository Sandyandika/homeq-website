#!/usr/bin/env python3
import gzip
import os
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import unquote, urlsplit


def required_env(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        raise RuntimeError(f"Required environment variable {name} is missing.")
    return value


def option_value(value: str) -> str:
    escaped = value.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "")
    return f'"{escaped}"'


def main() -> int:
    if len(sys.argv) != 2:
        raise RuntimeError("Usage: backup_mysql.py <output.sql.gz>")

    database_url = urlsplit(required_env("DATABASE_URL"))
    if database_url.scheme not in ("mysql", "mysqls"):
        raise RuntimeError("DATABASE_URL must use the mysql:// scheme.")

    database_name = unquote(database_url.path.lstrip("/"))
    if not database_name or not database_url.hostname:
        raise RuntimeError("DATABASE_URL must include a host and database name.")

    output_path = Path(sys.argv[1])
    output_path.parent.mkdir(parents=True, exist_ok=True)
    option_file = None

    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", delete=False) as config:
            option_file = Path(config.name)
            config.write("[client]\n")
            config.write(f"user={option_value(unquote(database_url.username or ''))}\n")
            config.write(f"password={option_value(unquote(database_url.password or ''))}\n")
            config.write(f"host={option_value(database_url.hostname)}\n")
            config.write(f"port={database_url.port or 3306}\n")
            config.write("protocol=tcp\n")

        if os.name != "nt":
            option_file.chmod(0o600)

        command = [
            "mysqldump",
            f"--defaults-extra-file={option_file}",
            "--single-transaction",
            "--routines",
            "--triggers",
            "--events",
            "--hex-blob",
            database_name,
        ]
        process = subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        if process.stdout is None or process.stderr is None:
            raise RuntimeError("Could not start mysqldump output streams.")

        with gzip.open(output_path, "wb", compresslevel=6) as compressed:
            shutil.copyfileobj(process.stdout, compressed)
        _, stderr = process.communicate()
        if process.returncode:
            output_path.unlink(missing_ok=True)
            details = stderr.decode("utf-8", errors="replace").strip()
            raise RuntimeError(f"mysqldump failed with exit code {process.returncode}: {details}")

        print(f"Database backup created: {output_path.name}")
        return 0
    finally:
        if option_file:
            option_file.unlink(missing_ok=True)


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"Backup failed: {error}", file=sys.stderr)
        raise SystemExit(1)
