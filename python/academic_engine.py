"""
python/academic_engine.py — Аналітичне ядро та Оптимізатор ресурсів StudyPlanner v7.4.2 (build 754) RS8.
Автор: Максим Ковалишин (студент групи К-41, власник проєкту StudyPlanner, CEO @MaxNT_Official) | © 2026 Всі права захищені.

Не вимагає жодних сторонніх пакетів (працює виключно на стандартній бібліотеці Python 3).
"""
from __future__ import annotations

import gzip
import hashlib
import json
import math
import re
import statistics
from datetime import date, datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


VERSION = "7.2.1"
BUILD = 730
CODENAME = "RS6"


def score_to_ects(score: float) -> Tuple[str, float]:
    """Конвертація 100-бальної оцінки у літеру ECTS та міжнародний GPA (4.0)."""
    s = max(0.0, min(100.0, float(score or 0)))
    if s >= 90:
        return ("A", 4.0)
    if s >= 82:
        return ("B", 3.5)
    if s >= 74:
        return ("C", 3.0)
    if s >= 64:
        return ("D", 2.5)
    if s >= 60:
        return ("E", 2.0)
    if s >= 35:
        return ("FX", 0.0)
    return ("F", 0.0)


class AcademicAnalyticsEngine:
    """Статистичний аналіз завдань, прогнозування стипендії ECTS та алгоритм пріоритетів RS6."""

    @staticmethod
    def analyze_snapshot(snapshot: Dict[str, Any]) -> Dict[str, Any]:
        tasks: List[Dict[str, Any]] = snapshot.get("tasks") or []
        grades: List[Dict[str, Any]] = snapshot.get("grades") or []
        portfolio: Dict[str, Any] = snapshot.get("portfolio") or {}
        pomo: Dict[str, Any] = snapshot.get("pomoStats") or {}

        today_str = date.today().isoformat()
        total_tasks = len(tasks)
        done_tasks = sum(1 for t in tasks if t.get("status") == "DONE")
        in_progress = sum(1 for t in tasks if t.get("status") == "IN_PROGRESS")
        overdue = sum(
            1
            for t in tasks
            if t.get("status") != "DONE" and str(t.get("dueDate", "9999-12-31")) < today_str
        )
        remaining_minutes = sum(
            int(t.get("estimatedMinutes") or 45)
            for t in tasks
            if t.get("status") != "DONE"
        )

        # Статистика ECTS / GPA
        total_credits = 0.0
        weighted_score = 0.0
        weighted_gpa = 0.0
        raw_scores: List[float] = []

        for g in grades:
            cr = max(1.0, min(30.0, float(g.get("credits") or 4)))
            sc = max(0.0, min(100.0, float(g.get("score") or 0)))
            _, gpa_pt = score_to_ects(sc)
            total_credits += cr
            weighted_score += sc * cr
            weighted_gpa += gpa_pt * cr
            raw_scores.append(sc)

        avg_ects = round(weighted_score / total_credits, 2) if total_credits > 0 else 0.0
        gpa_4 = round(weighted_gpa / total_credits, 2) if total_credits > 0 else 0.0
        score_stdev = round(statistics.pstdev(raw_scores), 2) if len(raw_scores) > 1 else 0.0

        # Розрахунок необхідного бала на наступному іспиті (5 кредитів) для підвищеної стипендії (90.0)
        next_credits = 5.0
        needed_for_honors = round(
            ((90.0 * (total_credits + next_credits)) - weighted_score) / next_credits, 1
        ) if total_credits > 0 else 90.0

        # Ранжування активних завдань за алгоритмом Shortest-Slack-First + ECTS Weight
        credit_lookup = {
            str(g.get("subject", "")).strip().lower(): float(g.get("credits") or 4)
            for g in grades
        }
        ranked_active = []
        today_ord = date.today().toordinal()

        for t in tasks:
            if t.get("status") == "DONE":
                continue
            due_iso = str(t.get("dueDate") or today_str)
            try:
                y, m, d = (int(x) for x in due_iso.split("-"))
                days_left = date(y, m, d).toordinal() - today_ord
            except ValueError:
                days_left = 3

            prio = t.get("priority", "MEDIUM")
            prio_weight = 38 if prio == "HIGH" else (22 if prio == "MEDIUM" else 10)
            urgency_weight = 55 if days_left < 0 else max(6, 46 - days_left * 5)
            subj_cr = credit_lookup.get(str(t.get("subject", "")).strip().lower(), 3.0)
            pin_bonus = 14 if t.get("pinned") else 0
            score = round(prio_weight + urgency_weight + min(15.0, subj_cr * 2.5) + pin_bonus, 1)

            ranked_active.append({
                "id": t.get("id"),
                "title": t.get("title"),
                "subject": t.get("subject"),
                "dueDate": due_iso,
                "daysLeft": days_left,
                "priorityScore": score,
            })

        ranked_active.sort(key=lambda item: item["priorityScore"], reverse=True)

        projects = portfolio.get("projects") if isinstance(portfolio, dict) else []
        projects_count = len(projects) if isinstance(projects, list) else 0

        teacher_data: Dict[str, Any] = snapshot.get("teacherData") or {}
        t_courses = teacher_data.get("coursesProgress") or {}
        t_students = teacher_data.get("students") or []
        t_materials = teacher_data.get("materials") or []
        t_events = teacher_data.get("eventsAndOlympiads") or []
        t_practice = teacher_data.get("practiceReports") or []
        read_hours_sum = sum(int((v or {}).get("readHours") or 0) for v in t_courses.values()) if isinstance(t_courses, dict) else 0
        planned_hours_sum = sum(int((v or {}).get("plannedHours") or 0) for v in t_courses.values()) if isinstance(t_courses, dict) else 0

        completion_pct = round((done_tasks / total_tasks) * 100, 1) if total_tasks > 0 else 0.0

        return {
            "engine": f"StudyPlanner Python Analytics v{VERSION} (build {BUILD}) {CODENAME}",
            "generatedAt": datetime.now().isoformat(timespec="seconds"),
            "tasksSummary": {
                "total": total_tasks,
                "done": done_tasks,
                "inProgress": in_progress,
                "overdue": overdue,
                "completionPercent": completion_pct,
                "remainingMinutes": remaining_minutes,
                "recommendedPomodoroSessions": math.ceil(remaining_minutes / 25.0),
            },
            "ectsSummary": {
                "coursesCount": len(grades),
                "totalCredits": total_credits,
                "weightedAverage": avg_ects,
                "gpa4": gpa_4,
                "scoreStdDev": score_stdev,
                "targetScoreNext5CreditsFor90": max(0.0, min(100.0, needed_for_honors)),
            },
            "teacherSummaryF3": {
                "teacher": (teacher_data.get("teacherProfile") or {}).get("fullName", "Солонинко Наталія Миколаївна"),
                "studentsCount": len(t_students),
                "materialsPublished": len(t_materials),
                "eventsAndOlympiadsCount": len(t_events),
                "practiceReportsCount": len(t_practice),
                "readHours": read_hours_sum,
                "plannedHours": planned_hours_sum,
                "hoursPercent": round((read_hours_sum / planned_hours_sum) * 100, 1) if planned_hours_sum > 0 else 0.0,
            },
            "focusStats": {
                "pomoSessions": int(pomo.get("sessions") or 0),
                "pomoMinutes": int(pomo.get("totalMinutes") or 0),
                "portfolioCases": projects_count,
            },
            "topRecommendedTasks": ranked_active[:5],
        }


class StaticBundleOptimizer:
    """Аудитор та мініфікатор статичних ресурсів HTML, CSS, JS та SVG для StudyPlanner RS6."""

    TEXT_EXTS = {".html", ".css", ".js", ".svg", ".md", ".py"}

    @staticmethod
    def minify_css(css_text: str) -> str:
        text = re.sub(r"/\*[\s\S]*?\*/", "", css_text)
        text = re.sub(r"\s+", " ", text)
        text = re.sub(r"\s*([{};:,>])\s*", r"\1", text)
        return text.replace(";}", "}").strip()

    @classmethod
    def audit_workspace(cls, root_dir: Path) -> Dict[str, Any]:
        files_report: List[Dict[str, Any]] = []
        total_raw = 0
        total_gzip = 0

        for path in sorted(root_dir.rglob("*")):
            if not path.is_file():
                continue
            rel = path.relative_to(root_dir).as_posix()
            if rel.startswith((".git/", "dist/", "data/", "__pycache__/")):
                continue
            if path.suffix.lower() not in cls.TEXT_EXTS:
                continue

            raw_bytes = path.read_bytes()
            gz_bytes = gzip.compress(raw_bytes, compresslevel=9)
            raw_len = len(raw_bytes)
            gz_len = len(gz_bytes)
            total_raw += raw_len
            total_gzip += gz_len

            files_report.append({
                "file": rel,
                "rawKB": round(raw_len / 1024, 2),
                "gzipKB": round(gz_len / 1024, 2),
                "savingPercent": round((1 - gz_len / max(1, raw_len)) * 100, 1),
                "sha256Short": hashlib.sha256(raw_bytes).hexdigest()[:10],
            })

        # Перевірка цілісності локальних посилань у index.html
        missing_refs: List[str] = []
        index_file = root_dir / "index.html"
        if index_file.exists():
            html = index_file.read_text(encoding="utf-8")
            for match in re.finditer(r'(?:src|href)="([^"#?]+)"', html):
                ref = match.group(1).strip()
                if not ref or ref.startswith(("http://", "https://", "data:", "mailto:")):
                    continue
                if not (root_dir / ref).exists():
                    missing_refs.append(ref)

        saving_total = round((1 - total_gzip / max(1, total_raw)) * 100, 1)
        return {
            "version": f"{VERSION} (build {BUILD}) {CODENAME}",
            "checkedFiles": len(files_report),
            "totalRawKB": round(total_raw / 1024, 2),
            "totalGzipKB": round(total_gzip / 1024, 2),
            "gzipSavingPercent": saving_total,
            "integrityOk": len(missing_refs) == 0,
            "missingReferences": missing_refs,
            "files": files_report,
        }

    @classmethod
    def build_minified_css_bundle(cls, root_dir: Path, out_dir: Path) -> Dict[str, Any]:
        out_dir.mkdir(parents=True, exist_ok=True)
        css_files = ["css/themes.css", "css/styles.css", "css/views.css"]
        combined: List[str] = []
        raw_sum = 0
        for rel in css_files:
            p = root_dir / rel
            if p.exists():
                content = p.read_text(encoding="utf-8")
                raw_sum += len(content.encode("utf-8"))
                combined.append(cls.minify_css(content))

        minified = "\n".join(combined)
        target = out_dir / "studyplanner.rs6.min.css"
        target.write_text(minified, encoding="utf-8")
        min_bytes = len(minified.encode("utf-8"))
        return {
            "output": str(target.relative_to(root_dir).as_posix()),
            "rawKB": round(raw_sum / 1024, 2),
            "minifiedKB": round(min_bytes / 1024, 2),
            "savedPercent": round((1 - min_bytes / max(1, raw_sum)) * 100, 1),
        }
