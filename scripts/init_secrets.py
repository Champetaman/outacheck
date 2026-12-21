"""Create missing Compose secrets, never rotate existing credentials implicitly."""

import os
import secrets
from pathlib import Path

base = Path(__file__).resolve().parents[1] / "secrets"
base.mkdir(mode=0o700, exist_ok=True)
for role in ("postgres", "owner", "writer", "reader"):
    path = base / role
    if not path.exists() or not path.stat().st_size:
        value = secrets.token_urlsafe(48)
        # Compose file secrets are bind mounts. The parent is host-owner only.
        with path.open("w" if path.exists() else "x", encoding="ascii") as f:
            f.write(value)
        if os.name == "posix":
            path.chmod(0o444)
