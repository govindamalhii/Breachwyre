import os

with open("src/pages/InternDashboard.jsx", "r", encoding="utf-8") as f:
    content = f.read()

bad_cert = """<div className="flex justify-end mb-4">
                <button onClick={downloadPDF} className="flex items-center px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded hover:bg-indigo-700 transition-colors">
                  <Download className="w-4 h-4 mr-2" /> Download PDF
                </button>
              </div>
              <div id="certificate-node" className="max-w-2xl mx-auto border-8 border-double border-slate-200 p-12 relative bg-gradient-to-b from-white to-slate-50">"""

good_cert = """<div>
                <div className="flex justify-end mb-4">
                  <button onClick={downloadPDF} className="flex items-center px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded hover:bg-indigo-700 transition-colors">
                    <Download className="w-4 h-4 mr-2" /> Download PDF
                  </button>
                </div>
                <div id="certificate-node" className="max-w-2xl mx-auto border-8 border-double border-slate-200 p-12 relative bg-gradient-to-b from-white to-slate-50">"""

content = content.replace(bad_cert, good_cert)

bad_close = """                  <div className="border-t border-slate-400 pt-2 text-xs text-slate-500 font-bold w-32">ID: BCR-{Math.random().toString(36).substr(2, 9).toUpperCase()}</div>
                </div>
              </div>
            ) : ("""

good_close = """                  <div className="border-t border-slate-400 pt-2 text-xs text-slate-500 font-bold w-32">ID: BCR-{Math.random().toString(36).substr(2, 9).toUpperCase()}</div>
                </div>
              </div>
              </div>
            ) : ("""

content = content.replace(bad_close, good_close)

with open("src/pages/InternDashboard.jsx", "w", encoding="utf-8") as f:
    f.write(content)
