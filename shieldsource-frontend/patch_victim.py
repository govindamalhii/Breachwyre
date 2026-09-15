import os
import re

with open("src/pages/VictimDashboard.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# Add serviceType state
content = content.replace("const [loading, setLoading] = useState(false);", "const [loading, setLoading] = useState(false);\n  const [serviceType, setServiceType] = useState('Emergency Response');")

# Send serviceType in payload
content = content.replace("const payload = { description: desc, fileName: file.name, evidenceContent: reader.result };", "const payload = { description: desc, fileName: file.name, evidenceContent: reader.result, service_type: serviceType };")

# Add a toggle or dropdown in the modal
old_modal_start = """              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-1">Incident Description</label>"""
new_modal_start = """              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-1">Service Required</label>
                <select value={serviceType} onChange={e => setServiceType(e.target.value)} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 mb-4 bg-white">
                  <option value="Emergency Response">Emergency Incident Response</option>
                  <option value="Proactive Website Testing">Proactive Website Penetration Test</option>
                </select>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description / Scope of Work</label>"""
content = content.replace(old_modal_start, new_modal_start)

# Add "Request Pen-Test" button next to "Report Incident"
old_buttons = """        <button onClick={() => setShowReportModal(true)} className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow hover:bg-indigo-700">
          <PlusCircle className="w-4 h-4 mr-2" /> Report Incident
        </button>"""
new_buttons = """        <div className="flex space-x-3">
          <button onClick={() => { setServiceType('Proactive Website Testing'); setShowReportModal(true); }} className="flex items-center px-4 py-2 bg-[#20b286] text-white rounded-lg text-sm font-bold shadow hover:bg-emerald-600 transition-colors">
            <Shield className="w-4 h-4 mr-2" /> Request Pen-Test
          </button>
          <button onClick={() => { setServiceType('Emergency Response'); setShowReportModal(true); }} className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow hover:bg-indigo-700">
            <PlusCircle className="w-4 h-4 mr-2" /> Report Incident
          </button>
        </div>"""
content = content.replace(old_buttons, new_buttons)

with open("src/pages/VictimDashboard.jsx", "w", encoding="utf-8") as f:
    f.write(content)
