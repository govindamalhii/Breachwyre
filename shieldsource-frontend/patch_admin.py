import os
import re

with open("src/pages/AdminDashboard.jsx", "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace("ID Front:", "Certification:")
content = content.replace('{expert.cnic_back ? "Uploaded" : "Missing"}', "")
content = content.replace('<span className="px-2 py-1 bg-slate-100 rounded border text-xs">ID Back: </span>', "")

# To cleanly remove the ID Back span, let's just do a regex replace
old_span = r'<span className="px-2 py-1 bg-slate-100 rounded border text-xs">ID Back: \{expert.cnic_back \? "Uploaded" : "Missing"\}</span>'
content = re.sub(old_span, "", content)

# Change the download links
content = content.replace('href={expert.cnic_front}', 'href={expert.cnic_front} target="_blank"')
content = content.replace('Download Front', 'View Certification')
content = content.replace('<a href={expert.cnic_back} className="text-xs text-indigo-600 hover:underline" download>Download Back</a>', "")

with open("src/pages/AdminDashboard.jsx", "w", encoding="utf-8") as f:
    f.write(content)
