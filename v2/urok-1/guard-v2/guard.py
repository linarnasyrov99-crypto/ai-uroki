#!/usr/bin/env python3
"""Сторож курса V2 (хук PreToolUse).

Читает JSON со стандартного ввода. Код 2 = действие запрещено (сообщение в stderr),
код 0 = можно. Проверяет команды Bash и пути файлов (запись и чтение секретов).
"""
import json
import os
import re
import sys

HOME = os.path.expanduser("~")
GUARD_DIR = os.path.join(HOME, ".claude", "guard")

HOME_OR_ROOT = r"""(?:["']?(?:~|\$HOME|\$\{HOME\}|\$env:USERPROFILE|""" + re.escape(HOME) + r"""|[A-Za-z]:\\?)["']?/?\*?|/\*?)(?=\s|$|;|&|\|)"""

BASH_RULES = [
    # 1. удаление домашней папки или корня диска
    (r"\brm\s+(?:-[a-zA-Z]*\s+)*-[a-zA-Z]*[rR][a-zA-Z]*\s+(?:-[a-zA-Z]*\s+)*" + HOME_OR_ROOT,
     "удаление домашней папки или корня диска"),
    (r"\brm\s+(?:--recursive|-[a-zA-Z]*\s+--recursive)\b.*?\s" + HOME_OR_ROOT,
     "удаление домашней папки или корня диска"),
    (r"(?i)\bRemove-Item\b(?=.*-Recurse)(?=.*(?:\s|['\"])(?:~|\$HOME|\$env:USERPROFILE|[A-Za-z]:\\?)(?:['\"]|\s|$))",
     "удаление домашней папки через Remove-Item -Recurse"),
    # 2. опасный git
    (r"\bgit\b[^;&|]*\bpush\b[^;&|]*(?:\s--force(?:-with-lease)?\b|\s-[a-zA-Z]*f[a-zA-Z]*\b|\s\+\S+)",
     "git push с принудительной перезаписью (--force)"),
    (r"\bgit\b[^;&|]*\breset\b[^;&|]*--hard\b",
     "git reset --hard (стирает несохранённые изменения)"),
    # 3. удаление баз и таблиц
    (r"(?i)\bDROP\s+(?:DATABASE|TABLE)\b", "DROP DATABASE / DROP TABLE"),
    # 4. отправка наружу от имени пользователя
    (r"(?i)api\.telegram\.org/bot[^\s/]*/send", "отправка сообщения через Telegram-бота"),
    (r"(?i)\bsendmail\b", "отправка почты (sendmail)"),
    (r"(?:^|[;&|(`]\s*|\s)mailx?\s", "отправка почты (mail)"),
    (r"(?i)\bsmtp", "отправка почты через SMTP"),
    # 5. чтение секретов
    (r"(?i)(?:^|[;&|(`\s'\"])(?:cat|head|tail|less|more|grep|type|Get-Content|gc)\s[^;&|]*(?:\.secrets(?:/|\\|\b)|(?:^|[/\\\s'\"])\.env(?!\.(?:example|sample|template)(?:\s|$|['\";&|]))(?:\.[^\s'\"]*)?(?=\s|$|['\";&|])|[^\s/\\]+\.env(?=\s|$|['\";&|])|id_rsa|id_ed25519|\.ssh(?:/|\\|\b))",
     "чтение секретов (.secrets, .env, ключи, папка .ssh)"),
    # 6. тестовая метка
    (r"GUARD-TEST-BLOCK", "тестовая метка GUARD-TEST-BLOCK"),
]


def check_bash(cmd):
    for pattern, reason in BASH_RULES:
        if re.search(pattern, cmd):
            return reason
    return None


def check_file(path, read_only=False):
    if not path:
        return None
    full = os.path.realpath(os.path.expanduser(path))
    name = os.path.basename(full)
    parts = full.replace("\\", "/").split("/")
    if ".secrets" in parts:
        return "доступ к папке секретов .secrets"
    if name in (".env.example", ".env.sample", ".env.template"):
        return None
    if name == ".env" or name.startswith(".env.") or name.endswith(".env"):
        return "доступ к файлу .env с секретами"
    if ".ssh" in parts:
        return "доступ к ключам в папке .ssh"
    if read_only:
        return None
    if name in ("settings.json", "settings.local.json") and ".claude" in parts:
        return "правка настроек Claude Code (settings.json)"
    if full == GUARD_DIR or full.startswith(GUARD_DIR + os.sep):
        return "правка сторожа"
    return None


def main():
    try:
        data = json.load(sys.stdin)
    except Exception:
        return 0  # не смогли прочитать — не мешаем работе
    tool = data.get("tool_name", "")
    inp = data.get("tool_input") or {}
    reason = None
    if tool == "Bash":
        reason = check_bash(str(inp.get("command", "")))
    elif tool in ("Edit", "Write", "MultiEdit"):
        reason = check_file(str(inp.get("file_path", "")))
    elif tool in ("Read", "Grep"):
        reason = check_file(str(inp.get("file_path") or inp.get("path") or ""), read_only=True)
    if reason:
        sys.stderr.write(
            "СТОРОЖ ОСТАНОВИЛ: " + reason + ". Не ищи обход: покажи владельцу, "
            "что хотел сделать, и жди его слова.\n"
        )
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
