from __future__ import annotations

import base64
import requests

from .schema import RepoMetadata


def fetch_repo_context(repo_full_name: str) -> tuple[RepoMetadata, str]:
    """Fetch public GitHub repository metadata and a truncated README excerpt."""
    api_base = f"https://api.github.com/repos/{repo_full_name.strip('/')}"
    headers = {"Accept": "application/vnd.github+json"}

    resp = requests.get(api_base, headers=headers, timeout=15)
    resp.raise_for_status()
    data = resp.json()

    license_info = data.get("license") or {}
    meta = RepoMetadata(
        full_name=data["full_name"],
        description=data.get("description") or "No description provided.",
        stars=int(data.get("stargazers_count", 0)),
        language=data.get("language") or "Multi",
        license=license_info.get("spdx_id") or "Unknown",
        url=data["html_url"],
    )

    readme_text = ""
    readme_resp = requests.get(f"{api_base}/readme", headers=headers, timeout=15)
    if readme_resp.ok:
        encoded = readme_resp.json().get("content", "")
        if encoded:
            readme_text = base64.b64decode(encoded).decode("utf-8", errors="ignore")[:6000]

    return meta, readme_text
