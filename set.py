import os

base_path = "app/(dashboard)"

modules = {
    "finance": ("💰", "Finance Module"),
    "hr": ("👥", "HR Module"),
    "inventory": ("📦", "Inventory Module"),
    "procurement": ("🛒", "Procurement Module"),
    "sales": ("📈", "Sales Module"),
    "projects": ("📁", "Projects Module"),
    "reports": ("📊", "Reports Module"),
    "ai": ("🤖", "AI Module"),
    "settings": ("⚙️", "Settings Module"),
}

template = """export default function {name}() {{
  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 32, textAlign: "center" }}>
      <div style={{ fontSize: 32, marginBottom: 8 }}>{emoji}</div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>{title}</h2>
      <p style={{ color: "var(--text-secondary)", fontSize: 13 }}>Coming in Phase 3</p>
    </div>
  );
}}
"""

for module, (emoji, title) in modules.items():
    folder_path = os.path.join(base_path, module)
    os.makedirs(folder_path, exist_ok=True)

    file_path = os.path.join(folder_path, "page.js")

    component_name = module.capitalize() + "Page"

    with open(file_path, "w", encoding="utf-8") as f:
        f.write(template.format(
            name=component_name,
            emoji=emoji,
            title=title
        ))

print("✅ All dashboard module pages created successfully!")