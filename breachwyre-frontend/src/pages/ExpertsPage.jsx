import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { CheckCircle, Search, Shield, ArrowRight } from 'lucide-react';
import { API, resolveMediaUrl } from '../config';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';
import Navbar from '../components/Navbar';

export default function ExpertsPage({ setPage, user, onLogout }) {
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    axios
      .get(`${API}/team`)
      .then((res) => {
        setTeam(Array.isArray(res.data) ? res.data : []);
        setLoading(false);
      })
      .catch(() => {
        setTeam([]);
        setLoading(false);
      });
  }, []);

  const filtered = team.filter((member) => {
    const q = search.toLowerCase();
    return (
      member.name?.toLowerCase().includes(q) ||
      member.team_title?.toLowerCase().includes(q) ||
      member.expertise?.toLowerCase().includes(q) ||
      member.background?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#f8fafc] text-zinc-950 flex flex-col pb-20 md:pb-0">
      {user ? (
        <Navbar user={user} onLogout={onLogout} setPage={setPage} />
      ) : (
        <PublicHeader setPage={setPage} current="experts" user={user} />
      )}

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-12">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-2">
            Our Team
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 mb-3">
            Verified Security Team
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
            Every team member listed below is registered and approved by the Team Lead to handle penetration tests, incident triage, and awareness support.
          </p>
        </div>

        <div className="relative mb-7">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, role, or specialty..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-zinc-300 rounded-xl text-sm focus:outline-none focus:border-zinc-900"
          />
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-zinc-500 bg-white border border-zinc-200 rounded-2xl">
            Loading team members...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center bg-white border border-zinc-200 rounded-2xl">
            <p className="text-sm font-medium text-zinc-800 mb-1">No matching team members found.</p>
            <p className="text-xs text-zinc-500">
              Team specialists added by the Team Lead in the Admin Dashboard will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((member) => (
              <div
                key={member.id}
                className="bg-white border border-zinc-200 rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    {member.profile_picture ? (
                      <img
                        src={resolveMediaUrl(member.profile_picture)}
                        alt={member.name}
                        className="w-12 h-12 rounded-full object-cover border border-zinc-200"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                        <Shield className="w-5 h-5 text-emerald-700" />
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-base font-semibold text-zinc-950">{member.name}</h2>
                        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      </div>
                      <p className="text-xs text-zinc-500">{member.team_title || member.role}</p>
                    </div>
                  </div>

                  {member.expertise && (
                    <span className="inline-block text-xs font-medium px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 mb-3">
                      {member.expertise}
                    </span>
                  )}

                  {member.background && (
                    <p className="text-sm text-zinc-600 leading-relaxed mb-4">{member.background}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-500">
                  <span>{member.resolved_count || 0} completed cases</span>
                  <button
                    onClick={() => setPage(user ? 'dashboard' : 'register')}
                    className="font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
                  >
                    Request Service <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {!user && <PublicFooter setPage={setPage} />}
    </div>
  );
}
