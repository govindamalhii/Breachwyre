import os
import re

with open("src/pages/ContentPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

contact_page = """
  'contact': {
    icon: <Globe className="w-12 h-12 text-[#20b286] mx-auto mb-6" />,
    title: "Contact Breachwyre",
    subtitle: "Get in touch with our global team.",
    content: [
      { h: "Global Support", p: "For billing questions, platform demos, or general support, please email us directly at contact@breachwyre.com. This is our sole official communication channel." },
      { h: "Emergency Incident Response", p: "If you are currently experiencing an active cyber attack (Ransomware, DDoS, etc.), please do NOT email us. Create an account and click 'Report Incident' on your dashboard to instantly trigger the AI routing protocol." },
      { h: "Media & Press", p: "For all press and media inquiries, please reach out to us at contact@breachwyre.com." }
    ]
  },"""

# Insert contact page at the beginning of CONTENT_DATA
if "'contact': {" not in content:
    content = content.replace("const CONTENT_DATA = {", "const CONTENT_DATA = {" + contact_page)

with open("src/pages/ContentPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
