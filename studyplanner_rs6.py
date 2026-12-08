#!/usr/bin/env python3
"""
studyplanner_rs6.py — Локальний багатопотоковий Gzip HTTP/REST сервер та CLI-оптимізатор
для платформи StudyPlanner v7.4.2 (build 754) RS8.

Автор: Максим Ковалишин (студент групи К-41, власник проєкту StudyPlanner, CEO @MaxNT_Official)
Копірайт: © 2026, StudyPlanner v7.4.2 (build 754) RS8. Всі права захищені.

Приклади запуску:
  python studyplanner_rs6.py                 # Запустити сервер на http://127.0.0.1:8712
  python studyplanner_rs6.py --open          # Запустити сервер та відкрити у браузері
  python studyplanner_rs6.py --audit         # Перевірити цілісність HTML/CSS/JS та Gzip-розміри
  python studyplanner_rs6.py --build-dist    # Згенерувати мініфікований CSS-пакет у dist/
  python studyplanner_rs6.py --analyze FILE  # Статистичний аналіз JSON-бекапу в терміналі
"""
from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import mimetypes
import platform
import shutil
import sys
import time
import webbrowser
from datetime import datetime
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict

from python.academic_engine import (
    BUILD,
    CODENAME,
    VERSION,
    AcademicAnalyticsEngine,
    StaticBundleOptimizer,
)

ROOT_DIR = Path(__file__).resolve().parent
DATA_DIR = ROOT_DIR / "data"
BACKUPS_DIR = DATA_DIR / "backups"
DB_FILE = DATA_DIR / "studyplanner_rs6.json"
START_TS = time.time()

COMPRESSIBLE_MIMES = {
    "text/html",
    "text/css",
    "text/javascript",
    "application/javascript",
    "application/json",
    "image/svg+xml",
    "text/markdown",
    "text/plain",
}


class StudyPlannerRS6Handler(SimpleHTTPRequestHandler):
    """Високошвидкісний HTTP-обробник із підтримкою Gzip, ETag, CORS та REST API v7.1 RS6."""

    server_version = f"StudyPlannerRS6/{VERSION}.{BUILD}"

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def end_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def do_OPTIONS(self) -> None:
        self.send_response(HTTPStatus.NO_CONTENT)
        self.end_headers()

    def _send_json(self, payload: Dict[str, Any], status: int = 200) -> None:
        raw = json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")
        accept_enc = self.headers.get("Accept-Encoding", "")
        use_gzip = "gzip" in accept_enc and len(raw) > 256
        body = gzip.compress(raw, compresslevel=6) if use_gzip else raw

        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        if use_gzip:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > 15 * 1024 * 1024:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:
        clean_path = self.path.split("?", 1)[0]

        if clean_path == "/api/health":
            self._send_json({
                "ok": True,
                "app": "StudyPlanner",
                "version": VERSION,
                "build": BUILD,
                "codename": CODENAME,
                "author": "Максим Ковалишин",
                "python": platform.python_version(),
                "uptimeSeconds": round(time.time() - START_TS, 1),
                "dbExists": DB_FILE.exists(),
                "dbSizeKB": round(DB_FILE.stat().st_size / 1024, 2) if DB_FILE.exists() else 0.0,
            })
            return

        if clean_path == "/api/sync":
            if not DB_FILE.exists():
                self._send_json({"ok": True, "empty": True, "tasks": []})
                return
            try:
                saved = json.loads(DB_FILE.read_text(encoding="utf-8"))
                self._send_json(saved)
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, status=500)
            return

        if clean_path == "/api/audit":
            report = StaticBundleOptimizer.audit_workspace(ROOT_DIR)
            self._send_json(report)
            return

        # Оптимізована роздача статичних файлів із Gzip та ETag
        file_path = Path(self.translate_path(self.path))
        if file_path.is_dir():
            file_path = file_path / "index.html"

        if not file_path.is_file():
            super().do_GET()
            return

        mime, _ = mimetypes.guess_type(str(file_path))
        mime = mime or "application/octet-stream"
        raw = file_path.read_bytes()
        etag = '"' + hashlib.md5(raw).hexdigest()[:16] + '"'

        if self.headers.get("If-None-Match") == etag:
            self.send_response(HTTPStatus.NOT_MODIFIED)
            self.end_headers()
            return

        accept_enc = self.headers.get("Accept-Encoding", "")
        can_gzip = ("gzip" in accept_enc) and (mime in COMPRESSIBLE_MIMES) and len(raw) > 350
        body = gzip.compress(raw, compresslevel=6) if can_gzip else raw

        self.send_response(HTTPStatus.OK)
        ctype = f"{mime}; charset=utf-8" if mime.startswith("text/") or mime in ("application/javascript", "application/json") else mime
        self.send_header("Content-Type", ctype)
        self.send_header("ETag", etag)
        self.send_header("Cache-Control", "public, max-age=60")
        if can_gzip:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self) -> None:
        clean_path = self.path.split("?", 1)[0]

        if clean_path == "/api/sync":
            try:
                payload = self._read_json_body()
                if not isinstance(payload, dict) or "tasks" not in payload:
                    self._send_json({"ok": False, "error": "Очікується JSON-пакет StudyPlanner RS6"}, status=400)
                    return

                DATA_DIR.mkdir(parents=True, exist_ok=True)
                BACKUPS_DIR.mkdir(parents=True, exist_ok=True)

                if DB_FILE.exists():
                    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
                    shutil.copy2(DB_FILE, BACKUPS_DIR / f"studyplanner-backup-{stamp}.json")
                    backups = sorted(BACKUPS_DIR.glob("studyplanner-backup-*.json"))
                    while len(backups) > 12:
                        backups.pop(0).unlink(missing_ok=True)

                payload["serverSyncedAt"] = datetime.now().isoformat(timespec="seconds")
                DB_FILE.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

                tasks_count = len(payload.get("tasks") or [])
                self._send_json({
                    "ok": True,
                    "savedTasks": tasks_count,
                    "dbPath": str(DB_FILE.relative_to(ROOT_DIR).as_posix()),
                    "syncedAt": payload["serverSyncedAt"],
                })
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, status=500)
            return

        if clean_path == "/api/analyze":
            try:
                payload = self._read_json_body()
                if not payload and DB_FILE.exists():
                    payload = json.loads(DB_FILE.read_text(encoding="utf-8"))
                analysis = AcademicAnalyticsEngine.analyze_snapshot(payload)
                self._send_json({"ok": True, "analysis": analysis})
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, status=500)
            return

        self._send_json({"ok": False, "error": "Маршрут API не знайдено"}, status=404)


def run_cli() -> int:
    parser = argparse.ArgumentParser(
        description=f"StudyPlanner v{VERSION} (build {BUILD}) {CODENAME} — Python Server & Optimizer"
    )
    parser.add_argument("--port", type=int, default=8712, help="Порт HTTP/REST сервера (за замовчуванням: 8712)")
    parser.add_argument("--host", type=str, default="127.0.0.1", help="Хост прив'язки сервера")
    parser.add_argument("--open", action="store_true", help="Автоматично відкрити StudyPlanner у браузері")
    parser.add_argument("--audit", action="store_true", help="Виконати аудит цілісності та Gzip-стиснення коду")
    parser.add_argument("--build-dist", action="store_true", help="Зібрати мініфікований CSS-пакет у каталог dist/")
    parser.add_argument("--analyze", type=str, metavar="JSON_FILE", help="Проаналізувати JSON-файл бекапу StudyPlanner")
    args = parser.parse_args()

    if args.audit:
        report = StaticBundleOptimizer.audit_workspace(ROOT_DIR)
        print(f"=== StudyPlanner v{VERSION} (build {BUILD}) {CODENAME} — Аудит коду ===")
        print(f"Перевірено файлів : {report['checkedFiles']}")
        print(f"Сирий розмір коду : {report['totalRawKB']} КБ")
        print(f"Розмір із Gzip-9  : {report['totalGzipKB']} КБ (економія {report['gzipSavingPercent']}%)")
        print(f"Цілісність шляхів : {'OK (помилок не виявлено)' if report['integrityOk'] else report['missingReferences']}")
        return 0 if report["integrityOk"] else 1

    if args.build_dist:
        res = StaticBundleOptimizer.build_minified_css_bundle(ROOT_DIR, ROOT_DIR / "dist")
        print(f"Зібрано мініфікований пакет: {res['output']} ({res['rawKB']} КБ -> {res['minifiedKB']} КБ, -{res['savedPercent']}%)")
        return 0

    if args.analyze:
        target = Path(args.analyze)
        if not target.exists():
            print(f"Файл не знайдено: {target}", file=sys.stderr)
            return 1
        raw_data = json.loads(target.read_text(encoding="utf-8"))
        bundle = raw_data if isinstance(raw_data, dict) else {"tasks": raw_data}
        result = AcademicAnalyticsEngine.analyze_snapshot(bundle)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0

    url = f"http://{args.host}:{args.port}"
    server = ThreadingHTTPServer((args.host, args.port), StudyPlannerRS6Handler)
    print(f"🚀 StudyPlanner v{VERSION} (build {BUILD}) {CODENAME} — Python Server запущено!")
    print(f"🌐 Вебінтерфейс  : {url}")
    print(f"🐍 REST Health   : {url}/api/health")
    print(f"📊 Code Audit    : {url}/api/audit")
    print("Натисніть Ctrl+C для завершення роботи сервера.")

    if args.open:
        webbrowser.open(url)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nСервер StudyPlanner RS6 зупинено.")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(run_cli())
