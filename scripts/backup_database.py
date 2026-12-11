
import sqlite3
from pathlib import Path
from datetime import datetime
from contextlib import closing
import logging

# Project directories
BASE_DIR = Path(__file__).resolve().parent.parent
DATABASE_PATH = BASE_DIR / "db.sqlite3"
BACKUP_DIR = BASE_DIR / "backups"
LOG_DIR = BASE_DIR / "logs"

# Backup retention
MAX_BACKUPS = 30

BACKUP_DIR.mkdir(parents=True, exist_ok=True)
LOG_DIR.mkdir(parents=True, exist_ok=True)

# Logging
logging.basicConfig(
    filename=LOG_DIR / "database_backup.log",
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)


def remove_old_backups():
    """Keep only the 30 most recent automated backups."""

    backups = sorted(
        BACKUP_DIR.glob("bizflow_backup_*.sqlite3"),
        key=lambda file: file.stat().st_mtime_ns,
        reverse=True
    )

    old_backups = backups[MAX_BACKUPS:]

    for backup in old_backups:
        try:
            backup.unlink()
            logging.info("Old backup removed: %s", backup)
            print("Removed old backup:", backup.name)
        except OSError:
            logging.exception(
                "Could not remove old backup: %s", backup
            )


def backup_database():
    if not DATABASE_PATH.exists():
        raise FileNotFoundError(
            f"Database not found: {DATABASE_PATH}"
        )

    timestamp = datetime.now().strftime(
        "%Y-%m-%d_%H-%M-%S_%f"
    )

    backup_path = (
        BACKUP_DIR /
        f"bizflow_backup_{timestamp}.sqlite3"
    )

    try:
        # Create a consistent SQLite backup.
        with closing(sqlite3.connect(DATABASE_PATH)) as source:
            with closing(sqlite3.connect(backup_path)) as destination:
                source.backup(destination)

                result = destination.execute(
                    "PRAGMA integrity_check"
                ).fetchone()[0]

                if result != "ok":
                    raise RuntimeError(
                        f"Backup integrity check failed: {result}"
                    )

        logging.info(
            "Backup created successfully: %s",
            backup_path
        )

        print("Backup successful!")
        print("Location:", backup_path)
        print("Integrity:", result)

        # Remove older backups only after successful verification.
        remove_old_backups()

    except Exception:
        if backup_path.exists():
            backup_path.unlink()

        logging.exception("Database backup failed")
        raise


if __name__ == "__main__":
    backup_database()
