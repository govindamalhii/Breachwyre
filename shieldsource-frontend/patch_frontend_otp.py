import os

with open("src/pages/RegisterPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add new state for step, registeredEmail, and otp
state_old = """  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);"""
state_new = """  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [otp, setOtp] = useState('');"""
content = content.replace(state_old, state_new)

# 2. Update handleRegister logic
handleRegister_old = """      const res = await axios.post(`${API}/auth/register`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      localStorage.setItem('ss_token', res.data.token);
      localStorage.setItem('ss_user', JSON.stringify(res.data.user));
      axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
      toast.success('Registration successful!');
      setPage('dashboard');
    } catch (err) {"""
handleRegister_new = """      const res = await axios.post(`${API}/auth/register`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      if (res.data.status === 'pending_verification') {
        setRegisteredEmail(res.data.email);
        setStep(2);
        toast.success('Verification code sent to your email!');
      } else {
        localStorage.setItem('ss_token', res.data.token);
        localStorage.setItem('ss_user', JSON.stringify(res.data.user));
        axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
        toast.success('Registration successful!');
        setPage('dashboard');
      }
    } catch (err) {"""
content = content.replace(handleRegister_old, handleRegister_new)

# 3. Add handleVerifyEmail function
verify_func = """  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/verify-email`, { email: registeredEmail, otp });
      localStorage.setItem('ss_token', res.data.token);
      localStorage.setItem('ss_user', JSON.stringify(res.data.user));
      axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
      toast.success('Email verified successfully!');
      setPage('dashboard');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

"""
content = content.replace("  return (", verify_func + "  return (")

# 4. Conditionally render the step 2 form
render_old = """          <div className="flex bg-slate-100 p-1 rounded-xl mb-8">"""
render_new = """          {step === 2 ? (
            <div className="text-center animate-fade-in-up">
              <Mail className="w-16 h-16 text-indigo-600 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Check your inbox</h3>
              <p className="text-sm text-slate-500 mb-8">We've sent a 6-digit secure verification code to <strong>{registeredEmail}</strong>.</p>
              <form onSubmit={handleVerifyEmail} className="space-y-6">
                <div>
                  <input type="text" required maxLength={6} value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ''))} className="w-full text-center tracking-[0.5em] text-3xl font-bold px-4 py-4 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow bg-slate-50" placeholder="••••••" />
                </div>
                <button type="submit" disabled={loading} className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-colors flex items-center justify-center">
                  {loading ? <Activity className="animate-spin h-5 w-5" /> : 'Verify & Continue'}
                </button>
              </form>
            </div>
          ) : (
            <>
              <div className="flex bg-slate-100 p-1 rounded-xl mb-8">"""

content = content.replace(render_old, render_new)
content = content.replace("""        <button onClick={() => setPage('landing')} className="mt-6 text-sm text-slate-400 hover:text-slate-600 mx-auto block transition-colors">&larr; Back to home</button>
      </div>
    </div>""", """            </>
          )}
        </div>
        <button onClick={() => setPage('landing')} className="mt-6 text-sm text-slate-400 hover:text-slate-600 mx-auto block transition-colors">&larr; Back to home</button>
      </div>
    </div>""")

with open("src/pages/RegisterPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
