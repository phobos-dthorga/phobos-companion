"""The window audit serves its pages at two fixed ports. Asked for here in the gate's first stage (0.246.0), since the audit itself comes
last: something else at one of them once cost a landing thirteen minutes. Exit 1 names the port that is taken.

The ports are read from playwright.config.ts, so they are written once.
"""
from pathlib import Path
import re
import socket
import sys

CONFIG = Path(__file__).resolve().parents[1] / "playwright.config.ts"


def taken(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as asked:
        if sys.platform == "win32":
            asked.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        try:
            asked.bind(("127.0.0.1", port))
        except OSError:
            return True
    return False


def main():
    ports = [int(port) for port in re.findall(r"--port (\d+)", CONFIG.read_text(encoding="utf-8"))]
    if not ports:
        print("playwright.config.ts names no port")
        return 1
    busy = [port for port in ports if taken(port)]
    for port in busy:
        print(f"Port {port} is in use, and the window audit needs it: another audit, or a preview left running.")
    return 1 if busy else 0


if __name__ == "__main__":
    sys.exit(main())
