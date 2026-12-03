#!/usr/bin/env python3
"""Validate sing-box configuration JSON with the official Draft 2020-12 schemas."""
import argparse
import json
from pathlib import Path
from urllib.request import urlopen

from jsonschema import Draft202012Validator, FormatChecker

SCHEMAS = (
    "https://sing-box.sagernet.org/schema.json",
    "https://raw.githubusercontent.com/SagerNet/sing-box/v1.14.7/docs/schema.json",
)
ROOT = Path(__file__).resolve().parents[1]
TEMPLATES = tuple(ROOT / "1.14.x" / name for name in
                  ("sing-box.json", "tun-linux.json", "tun-windows.json"))


def read_schema(source):
    if source.startswith("https://"):
        with urlopen(source, timeout=20) as response:
            return json.load(response)
    return json.loads(Path(source).read_text(encoding="utf-8"))


def describe(error):
    if isinstance(error.instance, dict) and error.validator in {"anyOf", "oneOf"}:
        kind = error.instance.get("type")
        matching = [
            child for child in error.context
            if kind is not None and isinstance(child.schema, dict)
            and child.schema.get("properties", {}).get("type", {}).get("const") == kind
        ]
        if matching:
            return "; ".join(describe(child) for child in matching)
    if error.validator in {"required", "additionalProperties"}:
        return error.message
    if error.validator == "type":
        return f"expected type {error.validator_value}"
    if error.validator == "format":
        return f"expected format {error.validator_value}"
    return f"does not satisfy {error.validator}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("configs", nargs="*", type=Path, default=TEMPLATES)
    parser.add_argument("--schema", action="append", help="HTTPS URL or local schema file")
    args = parser.parse_args()
    configs = {}
    for path in args.configs:
        try:
            configs[path] = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError) as error:
            parser.exit(1, f"{path}: {error}\n")
    failed = False
    for source in args.schema or SCHEMAS:
        try:
            schema = read_schema(source)
        except (OSError, ValueError) as error:
            parser.exit(1, f"{source}: {error}\n")
        Draft202012Validator.check_schema(schema)
        validator = Draft202012Validator(schema, format_checker=FormatChecker())
        for path, config in configs.items():
            errors = sorted(validator.iter_errors(config), key=lambda error: error.json_path)
            for error in errors:
                print(f"{source} | {path} {error.json_path}: {describe(error)}")
            if errors:
                failed = True
            else:
                print(f"OK {path} [{source}]")
    return int(failed)


if __name__ == "__main__":
    raise SystemExit(main())
