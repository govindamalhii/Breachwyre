import os

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

footer = """
      {/* Footer */}
      <footer className="border-t border-white/10 mt-12 py-12 text-center text-slate-400">
        <p className="font-mono text-sm">&copy; 2026 Breachwyre Inc. All rights reserved.</p>
        <p className="font-mono text-sm mt-2">
          Emergency Contact & Support: <a href="mailto:contact@breachwyre.com" className="text-indigo-400 hover:text-indigo-300">contact@breachwyre.com</a>
        </p>
      </footer>
    </div>
  );
}
"""

content = content.replace("    </div>\n  );\n}", footer)

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
