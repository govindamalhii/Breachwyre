import os

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

import_old = """import React from 'react';"""
import_new = """import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../config';"""
if "import { API } from '../config'" not in content:
    content = content.replace(import_old, import_new)

# Add state
component_old = """export default function LandingPage({ setPage }) {
  return ("""
component_new = """export default function LandingPage({ setPage }) {
  const [intel, setIntel] = useState([
    { cve: "Loading...", name: "Fetching Live Threats..." },
    { cve: "Loading...", name: "Fetching Live Threats..." }
  ]);

  useEffect(() => {
    const fetchIntel = async () => {
      try {
        const res = await axios.get(`${API}/threat-intel`);
        if (res.data && res.data.length > 0) setIntel(res.data);
      } catch (err) {
        console.error("Failed to fetch live threat intel");
      }
    };
    fetchIntel();
  }, []);

  return ("""
if "const [intel" not in content:
    content = content.replace(component_old, component_new)

# Replace ticker JSX
ticker_old = """        {/* Live Threat Ticker */}
        <div className="border-y border-white/5 bg-slate-900/50 py-4 overflow-hidden relative">
          <div className="absolute left-0 w-32 h-full bg-gradient-to-r from-slate-950 to-transparent z-10"></div>
          <div className="absolute right-0 w-32 h-full bg-gradient-to-l from-slate-950 to-transparent z-10"></div>
          <div className="flex space-x-12 animate-[marquee_20s_linear_infinite] whitespace-nowrap opacity-70">
            <span className="flex items-start text-sm font-mono"><Globe className="w-4 h-4 mr-2 text-red-400" /> Active Threat: LockBit 3.0 Ransomware Surge</span>
            <span className="flex items-start text-sm font-mono"><ShieldAlert className="w-4 h-4 mr-2 text-amber-400" /> Critical: CVE-2026-9042 Cloud Misconfiguration</span>
            <span className="flex items-start text-sm font-mono"><Globe className="w-4 h-4 mr-2 text-red-400" /> Active Threat: Supply Chain Poisoning (NPM/PyPI)</span>
            <span className="flex items-start text-sm font-mono"><ShieldAlert className="w-4 h-4 mr-2 text-amber-400" /> Critical: Zero-Day Exchange Server Exploit</span>
          </div>
        </div>"""

ticker_new = """        {/* Live Threat Ticker */}
        <div className="border-y border-white/5 bg-slate-900/50 py-4 overflow-hidden relative">
          <div className="absolute left-0 w-32 h-full bg-gradient-to-r from-slate-950 to-transparent z-10"></div>
          <div className="absolute right-0 w-32 h-full bg-gradient-to-l from-slate-950 to-transparent z-10"></div>
          <div className="flex space-x-12 animate-[marquee_20s_linear_infinite] whitespace-nowrap opacity-70 hover:opacity-100 transition-opacity">
            {intel.map((threat, idx) => (
              <span key={idx} className="flex items-start text-sm font-mono text-slate-300">
                {idx % 2 === 0 ? <Globe className="w-4 h-4 mr-2 text-red-400" /> : <ShieldAlert className="w-4 h-4 mr-2 text-amber-400" />} 
                {threat.cve}: {threat.name}
              </span>
            ))}
            {intel.map((threat, idx) => (
              <span key={`dup-${idx}`} className="flex items-start text-sm font-mono text-slate-300">
                {idx % 2 === 0 ? <Globe className="w-4 h-4 mr-2 text-red-400" /> : <ShieldAlert className="w-4 h-4 mr-2 text-amber-400" />} 
                {threat.cve}: {threat.name}
              </span>
            ))}
          </div>
        </div>"""

content = content.replace(ticker_old, ticker_new)

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
