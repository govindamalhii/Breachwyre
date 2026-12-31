import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, ArrowRight } from 'lucide-react';
import { API, resolveMediaUrl } from '../config';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';
import Navbar from '../components/Navbar';
import StateNotice from '../components/StateNotice';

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
      member.title?.toLowerCase().includes(q) ||
      member.specialty?.toLowerCase().includes(q) ||
      member.bio?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#111315] flex flex-col pb-20 md:pb-0">
      {user ? (
        <Navbar user={user} onLogout={onLogout} setPage={setPage} />
      ) : (
        <PublicHeader setPage={setPage} current="experts" user={user} />
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-12">
        <div className="max-w-2xl mb-8">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-2">
            OPERATIONS DIRECTORY
          </p>
          <h1 className="text-3xl font-semibold tracking-[-0.02em] text-[#111315] mb-3">
            Security Operations Team
          </h1>
          <p className="text-sm text-[#555B66] leading-relaxed">
            Accounts listed here are enabled by the platform administrator (<code className="text-xs">is_approved</code>) to handle scoped penetration test requests and triage workflows.
          </p>
        </div>

        <div className="relative mb-6">
          <Search className="w-4 h-4 text-[#747A86] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, role, or focus..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#DCDCD4] rounded-sm text-sm focus:outline-none focus:border-[#111315]"
          />
        </div>

        {loading ? (
          <StateNotice variant="loading" title="Loading team directory..." />
        ) : filtered.length === 0 ? (
          <StateNotice
            variant="empty"
            code="DIRECTORY · EMPTY"
            title="No matching team accounts"
            description="Approved responder and admin accounts appear here once provisioned by the administrator."
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((member) => (
              <div
                key={member.id}
                className="bg-white border border-[#DCDCD4] rounded-sm p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    {member.avatar_url ? (
                      <img
                        src={resolveMediaUrl(member.avatar_url)}
                        alt={member.name}
                        className="w-11 h-11 rounded-sm object-cover border border-[#DCDCD4]"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-sm bg-[#F6F6F4] border border-[#DCDCD4] flex items-center justify-center font-mono text-xs font-semibold text-[#111315]">
                        {(member.name || 'BW').slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h2 className="text-sm font-semibold text-[#111315]">{member.name}</h2>
                      <p className="font-mono text-[11px] text-[#555B66]">{member.title || member.role}</p>
                    </div>
                  </div>

                  {member.specialty && (
                    <span className="inline-block font-mono text-[11px] px-2 py-0.5 rounded-xs bg-[#F6F6F4] text-[#111315] border border-[#DCDCD4] mb-3">
                      {member.specialty}
                    </span>
                  )}

                  {member.bio && (
                    <p className="text-xs text-[#555B66] leading-relaxed mb-4">{member.bio}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#EFEFE9] flex items-center justify-between text-xs text-[#555B66]">
                  <span className="font-mono text-[11px]">{member.resolved_count || 0} RESOLVED</span>
                  <button
                    onClick={() => setPage(user ? 'dashboard' : 'register')}
                    className="font-semibold text-[#111315] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    Open Workspace <ArrowRight className="w-3.5 h-3.5" />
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
