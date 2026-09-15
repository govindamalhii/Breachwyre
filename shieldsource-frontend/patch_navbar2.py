import os
import re

with open("src/components/Navbar.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# I will just regex search for `<span className="text-sm text-slate-700 font-medium hidden lg:block">{user?.name}</span>`
# and insert the avatar right before it.

old_span = '<span className="text-sm text-slate-700 font-medium hidden lg:block">{user?.name}</span>'
new_avatar_and_span = """
            {user?.profile_picture ? (
              <img src={`${API.replace('/api', '')}${user.profile_picture}`} alt="Profile" className="w-8 h-8 rounded-full object-cover border border-slate-200" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                <Shield className="w-5 h-5 text-indigo-600" />
              </div>
            )}
            <span className="text-sm text-slate-700 font-medium hidden lg:block">{user?.name}</span>"""

content = content.replace(old_span, new_avatar_and_span)

with open("src/components/Navbar.jsx", "w", encoding="utf-8") as f:
    f.write(content)
