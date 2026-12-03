#!/usr/bin/env python3
"""Compile the ACL4SSR Online Full Adblock Plus lists for sing-box 1.14."""
import argparse
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlparse
from urllib.request import urlopen

SOURCE = "https://raw.githubusercontent.com/ACL4SSR/ACL4SSR"
CONFIG = "Clash/config/ACL4SSR_Online_Full_AdblockPlus.ini"
OUTPUT = Path(__file__).resolve().parents[1] / "1.14.x/rules/acl4ssr"
TYPES = {
    "DOMAIN": "domain",
    "DOMAIN-SUFFIX": "domain_suffix",
    "DOMAIN-KEYWORD": "domain_keyword",
    "IP-CIDR": "ip_cidr",
    "IP-CIDR6": "ip_cidr",
    "PROCESS-NAME": "process_name",
}
# These five patterns identify hosts. Match the entire hostname so that the
# resulting rule cannot also match text in a URL path or query.
HOST_PATTERNS = {
    r"^https?:\/\/int[\w-\.]+iqiyi\.com":
        r"^int[\w.-]+iqiyi\.com$",
    r"(api|ps|sv|offnavi|newvector|ulog.imap|newloc)(.map|).(baidu|n.shifen).com":
        r"^(api|ps|sv|offnavi|newvector|ulog\.imap|newloc)(\.map)?\.(baidu|n\.shifen)\.com$",
    r"(.+.|^)(360|so|qihoo|360safe|qhimg|360totalsecurity|yunpan).(cn|com)":
        r"(^|\.)(360|so|qihoo|360safe|qhimg|360totalsecurity|yunpan)\.(cn|com)$",
    r"(.+\.|^)(360|so)\.(cn|com)":
        r"(^|\.)(360|so)\.(cn|com)$",
    r"assets\d+\.xboxlive\.(com|cn)":
        r"^assets\d+\.xboxlive\.(com|cn)$",
}


def get(url):
    with urlopen(url, timeout=45) as response:
        return response.read().decode("utf-8-sig")


def compile_list(path, revision, compiler, staging):
    name = Path(path).stem
    fields = defaultdict(set)
    omitted = []
    lines = 0
    for line in get(f"{SOURCE}/{revision}/{path}").splitlines():
        line = line.strip()
        if not line or line.startswith(("#", ";", "//")):
            continue
        kind, value = line.split(",", 1)
        lines += 1
        if kind == "URL-REGEX":
            if value in HOST_PATTERNS:
                fields["domain_regex"].add(HOST_PATTERNS[value])
            else:
                omitted.append(value)
            continue
        if kind not in TYPES:
            raise ValueError(f"{path}: unsupported rule {kind}")
        value = value.split(",", 1)[0].strip()
        if kind.startswith("DOMAIN"):
            value = value.lower().rstrip(".")
        fields[TYPES[kind]].add(value)
    # Separate fields preserve the ACL list's OR semantics, including process
    # names and IP prefixes, which sing-box otherwise combines with domains.
    rules = [{field: sorted(values)} for field, values in sorted(fields.items())]
    src = staging / f"{name}.json"
    dst = staging / f"{name}.srs"
    src.write_text(json.dumps({"version": 3, "rules": rules}), encoding="utf-8")
    subprocess.run([compiler, "rule-set", "compile", str(src), "-o", str(dst)], check=True)
    return {"source": path, "input_rules": lines, "omitted_url_regex": omitted}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("revision", help="40-character ACL4SSR commit SHA")
    parser.add_argument("--sing-box", default="sing-box")
    args = parser.parse_args()
    if not re.fullmatch(r"[0-9a-f]{40}", args.revision):
        parser.error("revision must be a full commit SHA")
    config = get(f"{SOURCE}/{args.revision}/{CONFIG}")
    urls = re.findall(r"^ruleset=.*?,(https://\S+)", config, re.M)
    prefix = "/ACL4SSR/ACL4SSR/master/"
    paths = []
    for url in urls:
        parsed = urlparse(url)
        if parsed.hostname != "raw.githubusercontent.com" or not parsed.path.startswith(prefix):
            raise ValueError(f"unexpected ruleset source: {url}")
        paths.append(parsed.path.removeprefix(prefix))
    if len(paths) != len(set(Path(path).stem for path in paths)):
        raise ValueError("ruleset filenames are not unique")
    template = json.loads((OUTPUT.parents[1] / "sing-box.json").read_text())
    expected = {rule["tag"].removeprefix("acl/") for rule in template["route"]["rule_set"]
                if rule["tag"].startswith("acl/")}
    if expected != {Path(path).stem for path in paths}:
        raise ValueError("the template's ACL list names differ from the upstream config")
    with TemporaryDirectory() as directory, ThreadPoolExecutor(max_workers=8) as pool:
        staging = Path(directory)
        reports = list(pool.map(lambda path: compile_list(path, args.revision, args.sing_box, staging), paths))
        OUTPUT.mkdir(parents=True, exist_ok=True)
        for file in staging.glob("*.srs"):
            (OUTPUT / file.name).write_bytes(file.read_bytes())
        manifest = {"upstream": SOURCE, "revision": args.revision, "lists": reports}
        (OUTPUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
