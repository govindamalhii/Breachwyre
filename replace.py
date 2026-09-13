import re
with open('shieldsource-frontend/src/pages/LandingPage.jsx', 'r', encoding='utf-8') as f:
    c = f.read()
c = re.sub(r'<p className="mb-1">Final Year Project[^<]+</p>', '<p className="mb-1 text-slate-400">&copy; 2026 Breachwyre Inc. All rights reserved.</p>', c)
c = re.sub(r'<p>University of Sindh[^<]+</p>', '<p className="text-slate-500 mt-2 space-x-4"><a href="#" className="hover:text-white transition-colors">Privacy Policy</a><span>&bull;</span><a href="#" className="hover:text-white transition-colors">Terms of Service</a><span>&bull;</span><a href="#" className="hover:text-white transition-colors">ISO 27001</a></p>', c)
with open('shieldsource-frontend/src/pages/LandingPage.jsx', 'w', encoding='utf-8') as f:
    f.write(c)
