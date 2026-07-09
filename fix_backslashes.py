import os

files_to_fix = [
    "frontend/src/app/messenger/page.tsx",
    "frontend/src/app/project-board/page.tsx",
    "frontend/src/app/task-detail/page.tsx",
]

for filepath in files_to_fix:
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()
    
    # I accidentally inserted \` and \$ during CodeContent creation
    content = content.replace("\\`", "`")
    content = content.replace("\\$", "$")
    
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(content)

print("Fixed syntax errors!")
