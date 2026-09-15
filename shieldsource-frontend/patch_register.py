import os
import re

with open("src/pages/RegisterPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# Add states
content = content.replace("const [expertise, setExpertise] = useState('');", "const [expertise, setExpertise] = useState('');\n  const [background, setBackground] = useState('');\n  const [profilePic, setProfilePic] = useState(null);")

# Update formData
old_formdata = """        formData.append('cnic_front', cnicFront);"""
new_formdata = """        formData.append('cnic_front', cnicFront);
        if (background) formData.append('background', background);
        if (profilePic) formData.append('profile_pic', profilePic);"""
content = content.replace(old_formdata, new_formdata)

# Update JSX fields
old_jsx_domain = """                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Top Domain of Cybersecurity</label>"""
                  
new_jsx_background = """                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Professional Background</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                    <select required value={background} onChange={e => setBackground(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow bg-white appearance-none">
                      <option value="" disabled>Select your current status...</option>
                      <option value="University Student">University Student</option>
                      <option value="Corporate Professional">Corporate Professional</option>
                      <option value="Independent Researcher">Independent Researcher</option>
                      <option value="Hobbyist / Enthusiast">Hobbyist / Enthusiast</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Profile Picture (Optional)</label>
                  <div className="relative">
                    <UploadCloud className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                    <input type="file" accept=".jpg,.jpeg,.png" onChange={e => setProfilePic(e.target.files[0])} className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Top Domain of Cybersecurity</label>"""

content = content.replace(old_jsx_domain, new_jsx_background)

with open("src/pages/RegisterPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
