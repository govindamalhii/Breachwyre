import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Trophy, Shield, Award, CheckCircle, ArrowLeft, Activity } from 'lucide-react';
import { API, resolveMediaUrl } from '../config';

export default function LeaderboardPage({ setPage }) {
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    axios.get(`${API}/leaderboard`)
      .then(res => {
        setLeaders(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-200 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <button onClick={() => setPage('landing')} className="flex items-center text-[#20b286] hover:text-emerald-400 font-bold mb-10 transition-colors uppercase tracking-wider text-sm">
          <ArrowLeft className="w-5 h-5 mr-2" /> Return to Platform
        </button>

        <div className="text-center mb-16">
          <Trophy className="w-16 h-16 text-amber-400 mx-auto mb-6 drop-shadow-[0_0_15px_rgba(251,191,36,0.5)]" />
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight mb-4">Global Leaderboard</h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto">
            The world's elite decentralized Security Operations Center. Ranked by verified threat mitigations and Escrow bounties secured.
          </p>
        </div>

        <div className="bg-slate-900 rounded-3xl shadow-[0_0_50px_rgba(32,178,134,0.05)] border border-slate-800 overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-500">
              <Activity className="w-8 h-8 animate-spin mx-auto mb-4" />
              Loading rankings...
            </div>
          ) : (
            <div className="divide-y divide-slate-800/50">
              {leaders.length === 0 && (
                <div className="p-12 text-center text-slate-500">No experts have joined the network yet.</div>
              )}
              {leaders.map((expert, idx) => (
                <div key={expert.id} className={`p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 transition-colors hover:bg-slate-800/50 ${idx === 0 ? 'bg-amber-500/5' : ''}`}>
                  
                  {/* Rank */}
                  <div className="flex items-center justify-center w-12 h-12 shrink-0">
                    {idx === 0 ? <Award className="w-10 h-10 text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]" /> : 
                     idx === 1 ? <Award className="w-8 h-8 text-slate-300 drop-shadow-[0_0_10px_rgba(203,213,225,0.5)]" /> : 
                     idx === 2 ? <Award className="w-8 h-8 text-amber-700 drop-shadow-[0_0_10px_rgba(180,83,9,0.5)]" /> : 
                     <span className="text-2xl font-bold text-slate-600">#{idx + 1}</span>}
                  </div>

                  {/* Avatar */}
                  <div className="shrink-0 relative">
                    {expert.profile_picture ? (
                      <img src={resolveMediaUrl(expert.profile_picture)} alt={expert.name} className="w-16 h-16 rounded-full object-cover border-2 border-slate-700" />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center">
                        <Shield className="w-8 h-8 text-slate-500" />
                      </div>
                    )}
                    {expert.is_verified && (
                      <div className="absolute -bottom-1 -right-1 bg-slate-900 rounded-full p-0.5" title="Verified Expert">
                        <CheckCircle className="w-5 h-5 text-[#20b286]" />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 text-center sm:text-left">
                    <h3 className="text-xl font-bold text-white mb-1 flex items-center justify-center sm:justify-start">
                      {expert.name}
                    </h3>
                    <p className="text-sm text-[#20b286] font-medium mb-1">{expert.expertise}</p>
                    <p className="text-xs text-slate-500">{expert.background}</p>
                  </div>

                  {/* Stats */}
                  <div className="flex gap-8 text-center mt-4 sm:mt-0">
                    <div>
                      <div className="text-2xl font-bold text-white">{expert.resolved_count}</div>
                      <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Mitigations</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-amber-400">${expert.total_bounties.toLocaleString()}</div>
                      <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Earned</div>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
