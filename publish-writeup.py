#!/usr/bin/env python3
"""
publish-writeup.py — Publica una nota Markdown (p. ej. desde Obsidian/htb-notes)
como writeup en g0nxz.github.io, limpiando sintaxis Obsidian y comprobando
que no se filtren flags, hashes, tokens ni IPs privadas.

Uso:
  ./publish-writeup.py ~/ruta/maquina-retirada.md \
    --category "HTB Retired" \
    --difficulty Medium \
    --title "HTB · Ejemplo (Linux)" \
    --summary "Resumen breve del reto y las técnicas clave." \
    --tags "Linux,Web,PrivEsc"
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import math
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WRITEUPS_DIR = ROOT / "writeups"
INDEX_FILE = WRITEUPS_DIR / "index.json"

SENSITIVE_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("Posible flag HTB/THM/CTF", re.compile(r"\b(?:HTB|THM|CTF|FLAG)\{[^}\n]{4,}\}", re.I)),
    ("Posible token/clave privada", re.compile(r"(?:BEGIN (?:RSA|OPENSSH|EC) PRIVATE KEY|ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})")),
    ("Posible hash/flag hexadecimal de 32 caracteres", re.compile(r"(?<![A-Za-z0-9])[a-f0-9]{32}(?![A-Za-z0-9])", re.I)),
    ("Posible IP LAN/Tailscale privada real", re.compile(r"\b(?:192\.168\.\d{1,3}\.\d{1,3}|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3})\b")),
]


def slugify(text: str) -> str:
    norm = unicodedata.normalize("NFD", text).encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", norm.lower()).strip("-")
    return slug or "writeup"


def clean_obsidian(raw: str) -> str:
    text = raw.replace("\r\n", "\n")
    # Convertir callouts Obsidian (> [!note] Titulo) a citas Markdown limpias
    text = re.sub(r"^>\s*\[!([a-zA-Z0-9_-]+)\][+-]?\s*(.*)$", lambda m: f"> **{m.group(2).strip() or m.group(1).capitalize()}:**", text, flags=re.M)
    # Convertir wikilinks [[Destino|Alias]] -> Alias y [[Destino]] -> Destino
    text = re.sub(r"!\[\[([^\]]+)\]\]", r"", text)
    text = re.sub(r"\[\[([^\]|]+)\|([^\]]+)\]\]", r"\2", text)
    text = re.sub(r"\[\[([^\]]+)\]\]", r"\1", text)
    return text.strip() + "\n"


def strip_frontmatter(text: str) -> tuple[dict[str, str], str]:
    meta: dict[str, str] = {}
    lines = text.splitlines()
    if lines and lines[0].strip() == "---":
        end = 1
        while end < len(lines) and lines[end].strip() != "---":
            if ":" in lines[end]:
                k, v = lines[end].split(":", 1)
                meta[k.strip().lower()] = v.strip().strip('"').strip("'")
            end += 1
        if end < len(lines):
            return meta, "\n".join(lines[end + 1 :]).lstrip("\n")
    return meta, text


def scan_sensitive(text: str) -> list[str]:
    findings: list[str] = []
    for label, pattern in SENSITIVE_PATTERNS:
        matches = pattern.findall(text)
        if matches:
            sample = matches[0] if isinstance(matches[0], str) else str(matches[0])
            preview = sample[:16] + ("…" if len(sample) > 16 else "")
            findings.append(f"- {label} ({len(matches)} coincidencia(s), ej: {preview})")
    return findings


def estimate_read_time(text: str) -> str:
    words = len(re.findall(r"\b\w+\b", text))
    mins = max(2, math.ceil(words / 210))
    return f"{mins} min"


def main() -> int:
    parser = argparse.ArgumentParser(description="Publica un writeup Markdown en g0nxz.github.io")
    parser.add_argument("source", type=Path, help="Ruta del archivo .md origen")
    parser.add_argument("--slug", help="Slug URL destino (por defecto se deriva del título/archivo)")
    parser.add_argument("--title", help="Título público del writeup")
    parser.add_argument("--category", default="HTB Retired", help="Categoría (ej: HTB Retired, CTF, Infraestructura, Metodología)")
    parser.add_argument("--difficulty", default="Medium", help="Dificultad o etiqueta (Easy, Medium, Hard, Guía, Arquitectura, Metodología)")
    parser.add_argument("--date", default=dt.date.today().isoformat(), help="Fecha YYYY-MM-DD")
    parser.add_argument("--summary", help="Resumen de 1-2 frases para la tarjeta")
    parser.add_argument("--tags", default="", help="Etiquetas separadas por comas")
    parser.add_argument("--force", action="store_true", help="Publicar aunque el escáner de privacidad emita avisos")
    args = parser.parse_args()

    src = args.source.expanduser().resolve()
    if not src.is_file():
        print(f"Error: no existe el archivo {src}", file=sys.stderr)
        return 1

    raw = src.read_text(encoding="utf-8")
    fm, body_raw = strip_frontmatter(raw)
    body = clean_obsidian(body_raw)

    findings = scan_sensitive(body)
    if findings and not args.force:
        print("BLOQUEADO por revisión de privacidad/seguridad antes de publicar:", file=sys.stderr)
        for f in findings:
            print(f, file=sys.stderr)
        print("\nRevisa y redacta esas cadenas (flags, hashes, IPs privadas o tokens) antes de publicar, o usa --force si son ejemplos ficticios.", file=sys.stderr)
        return 2

    title = args.title or fm.get("title") or src.stem.replace("-", " ").replace("_", " ").strip()
    slug = slugify(args.slug or title)
    summary = args.summary or fm.get("summary") or f"Notas técnicas y resolución paso a paso de {title}."
    tags = [t.strip() for t in (args.tags or fm.get("tags", "").strip("[]")).split(",") if t.strip()]
    read_time = estimate_read_time(body)

    WRITEUPS_DIR.mkdir(parents=True, exist_ok=True)
    out_file = WRITEUPS_DIR / f"{slug}.md"

    frontmatter = "\n".join(
        [
            "---",
            f"title: {title}",
            f"category: {args.category}",
            f"difficulty: {args.difficulty}",
            f"date: {args.date}",
            f"readTime: {read_time}",
            f"tags: [{', '.join(tags)}]",
            "---",
            "",
        ]
    )
    out_file.write_text(frontmatter + body, encoding="utf-8")

    data = {"items": []}
    if INDEX_FILE.is_file():
        data = json.loads(INDEX_FILE.read_text(encoding="utf-8"))
    items = [it for it in data.get("items", []) if it.get("slug") != slug]
    entry = {
        "slug": slug,
        "file": out_file.name,
        "title": title,
        "category": args.category,
        "difficulty": args.difficulty,
        "date": args.date,
        "readTime": read_time,
        "summary": summary,
        "tags": tags,
    }
    items.insert(0, entry)
    items.sort(key=lambda x: x.get("date", ""), reverse=True)
    INDEX_FILE.write_text(json.dumps({"items": items}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"OK: writeup publicado en {out_file.relative_to(ROOT)}")
    print(f"URL local/Pages: #writeups/{slug}")
    if findings:
        print("Avisos ignorados con --force:")
        for f in findings:
            print(f)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
