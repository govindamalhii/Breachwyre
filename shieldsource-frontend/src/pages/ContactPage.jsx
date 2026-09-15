import React, { useState } from 'react';
import axios from 'axios';
import { Mail, User, Send, ArrowLeft, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import { API } from '../config';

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
      toast.success('Message sent successfully!');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to send message.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-200 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <button onClick={() => setPage('landing')} className="flex items-center text-[#20b286] hover:text-emerald-400 font-bold mb-10 transition-colors uppercase tracking-wider text-sm">
          <ArrowLeft className="w-5 h-5 mr-2" /> Return to Platform
        </button>

        <div className="text-center mb-12">
          <Mail className="w-16 h-16 text-[#20b286] mx-auto mb-6 drop-shadow-[0_0_15px_rgba(32,178,134,0.5)]" />
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight mb-4">Contact Breachwyre</h1>
          <p className="text-lg text-slate-400 max-w-xl mx-auto">
            Our global support team is available for billing, platform demos, and enterprise deployment inquiries.
          </p>
        </div>

        <div className="bg-slate-900 rounded-3xl shadow-[0_0_50px_rgba(32,178,134,0.05)] border border-slate-800 p-8 sm:p-12">
          {submitted ? (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Send className="w-10 h-10 text-emerald-500" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-4">Message Received</h2>
              <p className="text-slate-400 mb-8">Our enterprise team will respond to {formData.email} shortly.</p>
              <button onClick={() => setPage('landing')} className="px-8 py-3 bg-[#20b286] hover:bg-emerald-500 text-white rounded-lg font-bold transition-all">
                Return to Dashboard
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-2">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
                    <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full pl-12 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white focus:ring-2 focus:ring-[#20b286] focus:border-[#20b286] transition-all outline-none" placeholder="John Doe" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-2">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
                    <input required type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full pl-12 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white focus:ring-2 focus:ring-[#20b286] focus:border-[#20b286] transition-all outline-none" placeholder="john@company.com" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Message</label>
                <div className="relative">
                  <MessageSquare className="absolute left-4 top-4 text-slate-500 w-5 h-5" />
                  <textarea required value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})} rows="5" className="w-full pl-12 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white focus:ring-2 focus:ring-[#20b286] focus:border-[#20b286] transition-all outline-none" placeholder="How can we help your organization?"></textarea>
                </div>
              </div>

              <div className="pt-4">
                <button type="submit" disabled={loading} className="w-full py-4 bg-[#20b286] hover:bg-emerald-500 text-white rounded-xl font-bold text-lg shadow-[0_0_20px_rgba(32,178,134,0.3)] transition-all flex items-center justify-center">
                  {loading ? 'Transmitting securely...' : 'Send Secure Message'} <Send className="w-5 h-5 ml-2" />
                </button>
              </div>
            </form>
          )}
        </div>

        <p className="text-center text-slate-500 text-sm mt-8">
          Experiencing an active cyber attack? <button onClick={() => setPage('register')} className="text-[#20b286] hover:underline font-bold">Deploy an Expert Now</button>
        </p>
      </div>
    </div>
  );
}
