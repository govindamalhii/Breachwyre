import os
import re

with open("src/components/Navbar.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# Replace the generic User icon with the profile picture if it exists
old_avatar = """<div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
              <User className="w-5 h-5 text-indigo-600" />
            </div>"""
new_avatar = """{user.profile_picture ? (
              <img src={`${API.replace('/api', '')}${user.profile_picture}`} alt="Profile" className="w-8 h-8 rounded-full object-cover border border-slate-200" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                <User className="w-5 h-5 text-indigo-600" />
              </div>
            )}"""

if "import { API }" not in content:
    content = content.replace("import { Shield", "import { API } from '../config';\nimport { Shield")

content = content.replace(old_avatar, new_avatar)

with open("src/components/Navbar.jsx", "w", encoding="utf-8") as f:
    f.write(content)
