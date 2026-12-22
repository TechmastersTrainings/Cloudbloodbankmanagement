import os
import sys

_repo_root = os.path.dirname(os.path.abspath(__file__))
_backend_dir = os.path.join(_repo_root, "backend")

chdir = _backend_dir
if _backend_dir not in sys.path:
    sys.path.insert(0, _backend_dir)
