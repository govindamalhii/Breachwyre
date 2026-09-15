import os
import re

with open("src/components/Navbar.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# Add Menu and X icons
if "Menu," not in content:
    content = content.replace("Shield, LogOut", "Shield, LogOut, Menu, X")
    
# Add mobile state
if "const [isMobileMenuOpen" not in content:
    content = content.replace("export default function Navbar({ user, onLogout, setPage }) {", "export default function Navbar({ user, onLogout, setPage }) {\n  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);")

# Add hamburger button and mobile menu rendering
old_nav_end = """          </div>
        </div>
      </div>
    </nav>"""

new_nav_end = """          </div>
          
          {/* Mobile Menu Toggle */}
          <div className="flex items-center md:hidden ml-4">
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-slate-600 hover:text-indigo-600 focus:outline-none">
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 shadow-lg absolute w-full left-0 z-50">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            <button onClick={() => { setPage('dashboard'); setIsMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-indigo-600 hover:bg-slate-50 flex items-center">
              <LayoutDashboard className="w-5 h-5 mr-3 text-slate-400" /> Dashboard
            </button>
            <button onClick={() => { setPage('academy'); setIsMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-indigo-600 hover:bg-slate-50 flex items-center">
              <GraduationCap className="w-5 h-5 mr-3 text-indigo-500" /> Academy & Internships
            </button>
            <button onClick={() => { setPage('guide'); setIsMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-indigo-600 hover:bg-slate-50 flex items-center">
              <HelpCircle className="w-5 h-5 mr-3 text-slate-400" /> How It Works
            </button>
            <button onClick={() => { setPage('legal'); setIsMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-indigo-600 hover:bg-slate-50 flex items-center">
              <FileText className="w-5 h-5 mr-3 text-slate-400" /> Legal & Policies
            </button>
          </div>
        </div>
      )}
    </nav>"""

content = content.replace(old_nav_end, new_nav_end)

with open("src/components/Navbar.jsx", "w", encoding="utf-8") as f:
    f.write(content)
