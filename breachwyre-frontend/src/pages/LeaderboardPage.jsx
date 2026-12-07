import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { CheckCircle, Shield } from 'lucide-react';
import { API, resolveMediaUrl } from '../config';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';

export default function LeaderboardPage({ setPage }) {
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    axios
      .get(`${API}/leaderboard`)
      .then((res) => {
        setLeaders(Array.isArray(res.data) ? res.data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-zinc-950 flex flex-col">
      <PublicHeader setPage={setPage} current="leaderboard" />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-2">
            Team Activity
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 mb-3">
            Specialist Case Metrics
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
            Completed pentests, triaged incidents, and documented security findings across our team.
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-sm text-zinc-500">Loading team stats...</div>
          ) : leaders.length === 0 ? (
            <div className="p-12 text-center text-sm text-zinc-500">No specialists found yet.</div>
          ) : (
            <div className="divide-y divide-zinc-200">
              {leaders.map((expert, idx) => (
                <div
                  key={expert.id}
                  className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-4">
                    <span className="w-7 text-sm font-mono text-zinc-400 font-medium">#{idx + 1}</span>
                    {expert.profile_picture ? (
                      <img
                        src={resolveMediaUrl(expert.profile_picture)}
                        alt={expert.name}
                        className="w-11 h-11 rounded-full object-cover border border-zinc-200"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                        <Shield className="w-5 h-5 text-emerald-700" />
                      </div>
                    )}

                    <div>
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-sm font-semibold text-zinc-950">{expert.name}</h2>
                        {expert.is_verified && <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />}
                      </div>
                      <p className="text-xs text-emerald-700 font-medium">
                        {expert.team_title} &bull; {expert.expertise}
                      </p>
                      <p className="text-xs text-zinc-500 mt-0.5">{expert.background}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 pl-11 sm:pl-0">
                    <div className="text-right">
                      <div className="text-lg font-semibold text-zinc-950">{expert.resolved_count ?? 0}</div>
                      <div className="text-[11px] text-zinc-500 uppercase">Cases</div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-semibold text-emerald-700">{expert.findings_count ?? 0}</div>
                      <div className="text-[11px] text-zinc-500 uppercase">Findings</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <PublicFooter setPage={setPage} />
    </div>
  );
}
