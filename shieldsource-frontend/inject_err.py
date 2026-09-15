import os

with open("src/main.jsx", "r", encoding="utf-8") as f:
    content = f.read()

error_handler = """
window.onerror = function(message, source, lineno, colno, error) {
  document.body.innerHTML = '<div style="color:red; padding:20px; font-family:monospace; background:black;"><h1>React Crash</h1><p>' + message + '</p><pre>' + (error ? error.stack : '') + '</pre></div>';
};
"""

if "window.onerror" not in content:
    content = error_handler + content

with open("src/main.jsx", "w", encoding="utf-8") as f:
    f.write(content)
