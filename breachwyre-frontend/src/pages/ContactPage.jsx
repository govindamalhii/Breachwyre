import React, { useState } from 'react';
import axios from 'axios';
import { Send, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { API } from '../config';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';

export default function ContactPage({ setPage }) {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API}/contact`, formData);
      setSubmitted(true);
      toast.success('Message sent.');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to send message.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#111315] flex flex-col">
      <PublicHeader setPage={setPage} current="contact" />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="mb-8">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-2">
            INQUIRIES &amp; DEMO SUPPORT
          </p>
          <h1 className="text-3xl font-semibold tracking-[-0.02em] text-[#111315] mb-3">
            Contact BreachWyre
          </h1>
          <p className="text-sm text-[#555B66] leading-relaxed">
            Academic / Demo Scope: Questions about onboarding, responder account approval, or local deployment? Send a note using the form below.
          </p>
        </div>

        <div className="bg-white border border-[#DCDCD4] rounded-sm p-6 sm:p-8">
          {submitted ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-8 h-8 text-[#111315] mx-auto mb-3" />
              <h2 className="text-lg font-semibold text-[#111315] mb-2">Message recorded</h2>
              <p className="text-xs text-[#555B66] mb-6">
                Submitted for <span className="font-mono">{formData.email}</span>.
              </p>
              <button
                onClick={() => setPage('landing')}
                className="px-5 py-2 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] rounded-sm text-xs font-medium transition-colors cursor-pointer"
              >
                Return home
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1.5">
                    Full name
                  </label>
                  <input
                    required
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm text-sm focus:outline-none focus:border-[#111315] focus:bg-white"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1.5">
                    Email
                  </label>
                  <input
                    required
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm text-sm focus:outline-none focus:border-[#111315] focus:bg-white"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1.5">
                  Message
                </label>
                <textarea
                  required
                  rows="5"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm text-sm focus:outline-none focus:border-[#111315] focus:bg-white"
                  placeholder="How can we help?"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] rounded-sm text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Sending...' : 'Send message'}
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>

        <p className="text-xs text-[#555B66] mt-6">
          Testing an incident workflow?{' '}
          <button
            onClick={() => setPage('register')}
            className="text-[#111315] font-medium underline cursor-pointer"
          >
            Create a requester account
          </button>{' '}
          and submit an approved Scope Attestation before opening a case.
        </p>
      </main>

      <PublicFooter setPage={setPage} />
    </div>
  );
}
