"""The editor link's runtime for Linux (0.255.0): the language server's packages and Visual Studio Code's add-on, as the kit's own
`lsp runtime` makes them, without Visual Studio's, which only Windows has and builds.

    python scripts/linux-editor-link.py <runtime folder>

Run by scripts/installer.mjs from the kit's folder."""

import os
import sys

sys.path.insert(0, os.getcwd())
from phobos_modkit.lsp import runtime  # noqa: E402

if __name__ == "__main__":
    runtime.build(sys.argv[1], builders=[one for one in runtime.ADDONS if one[0] != "visualstudio"])
