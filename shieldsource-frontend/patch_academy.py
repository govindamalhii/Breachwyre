import os

with open("src/pages/AcademyPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

import_old = "import { Shield, GraduationCap, Award, BookOpen, Globe, ArrowRight, CheckCircle, Target } from 'lucide-react';"
import_new = "import { Shield, GraduationCap, Award, BookOpen, Globe, ArrowRight, CheckCircle, Target, ArrowLeft } from 'lucide-react';"

if "ArrowLeft" not in import_old and "ArrowLeft" not in content:
    content = content.replace(import_old, import_new)

hero_old = """      {/* Hero Section */}
      <div className="relative pt-24 pb-20 lg:pt-32 lg:pb-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none"></div>"""

hero_new = """      {/* Hero Section */}
      <div className="relative pt-12 pb-20 lg:pt-16 lg:pb-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        <div className="text-left mb-8 lg:mb-12">
          <button onClick={() => setPage('landing')} className="inline-flex items-center text-slate-400 hover:text-white font-medium transition-colors">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Home
          </button>
        </div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none"></div>"""

content = content.replace(hero_old, hero_new)

with open("src/pages/AcademyPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
