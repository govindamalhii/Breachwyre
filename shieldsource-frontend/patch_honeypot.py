import os

with open("src/pages/RegisterPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update handleRegister to bypass OTP and check honeypot
handle_reg_old = """    try {
      const formData = new FormData();"""

handle_reg_new = """    try {
      if (document.getElementById('bot_trap').value !== '') {
        toast.error('Spam detected.');
        setLoading(false);
        return;
      }
      const formData = new FormData();"""

if "getElementById('bot_trap')" not in content:
    content = content.replace(handle_reg_old, handle_reg_new)

# 2. Update the success logic in handleRegister to never trigger step 2
success_old = """      if (res.data.status === 'pending_verification') {
        setRegisteredEmail(res.data.email);
        setStep(2);
        toast.success('Verification code sent to your email!');
      } else {
        localStorage.setItem('ss_token', res.data.token);
        localStorage.setItem('ss_user', JSON.stringify(res.data.user));
        axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
        toast.success('Registration successful!');
        setPage('dashboard');
      }"""

success_new = """      // Bypass OTP entirely as requested
      localStorage.setItem('ss_token', res.data.token);
      localStorage.setItem('ss_user', JSON.stringify(res.data.user));
      axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
      toast.success(res.data.message || 'Registration successful!');
      setPage('dashboard');"""

content = content.replace(success_old, success_new)

# 3. Inject the honeypot input into the form
form_old = """<form className="mt-8 space-y-6" onSubmit={handleRegister}>"""
form_new = """<form className="mt-8 space-y-6" onSubmit={handleRegister}>
              <input type="text" id="bot_trap" style={{ display: 'none' }} tabIndex="-1" autoComplete="off" />"""
content = content.replace(form_old, form_new)


with open("src/pages/RegisterPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
