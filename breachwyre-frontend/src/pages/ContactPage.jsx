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
      toast.success('Message sent successfully.');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to send message.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-950 flex flex-col">
      <PublicHeader setPage={setPage} current="contact" />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-14 lg:py-20">
        <div className="mb-10">
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-700 mb-2">
            Contact
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 mb-3">
            Get in touch with Breachwyre
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
            Questions about onboarding, specialist verification, or platform deployment? Send us a note or email <span className="font-mono text-zinc-900">contact@breachwyre.com</span>.
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8">
          {submitted ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto mb-3" />
              <h2 className="text-xl font-semibold text-zinc-950 mb-2">Message received</h2>
              <p className="text-sm text-zinc-600 mb-6">
                We will follow up at {formData.email} shortly.
              </p>
              <button
                onClick={() => setPage('landing')}
                className="px-5 py-2.5 bg-zinc-950 hover:bg-zinc-800 text-white rounded-lg text-sm font-medium transition-colors cursor-pointer"
              >
                Return home
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Full name</label>
                  <input
                    required
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-zinc-900"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Work email</label>
                  <input
                    required
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-zinc-900"
                    placeholder="you@company.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Message</label>
                <textarea
                  required
                  rows="5"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-zinc-900"
                  placeholder="How can we help?"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-zinc-950 hover:bg-zinc-800 text-white rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Sending...' : 'Send message'}
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

        <p className="text-xs text-zinc-500 mt-6">
          Handling an active security breach?{' '}
          <button
            onClick={() => setPage('register')}
            className="text-zinc-950 font-medium underline hover:text-emerald-700 cursor-pointer"
          >
            Report an incident directly
          </button>{' '}
          for immediate war room routing.
        </p>
      </main>

      <PublicFooter setPage={setPage} />
    </div>
  );
}
