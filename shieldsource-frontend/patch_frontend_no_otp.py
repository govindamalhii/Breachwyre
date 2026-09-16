import os
import re

with open("src/pages/RegisterPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Remove step 2 state
content = content.replace("const [step, setStep] = useState(1);", "")
content = content.replace("const [otp, setOtp] = useState('');", "")
content = content.replace("const [registeredEmail, setRegisteredEmail] = useState('');", "")

# 2. Update the handleRegister function to ignore OTP flow
handle_reg_old = """    try {
      const res = await axios.post(`${API}/auth/register`, formData, {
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
    }"""

handle_reg_new = """    try {
      // HONEYPOT: If a bot fills out the hidden 'bot_trap' field, reject it silently
      if (formData.get('bot_trap')) {
        toast.error('Spam detected.');
        setIsLoading(false);
        return;
      }

      const res = await axios.post(`${API}/auth/register`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      localStorage.setItem('ss_token', res.data.token);
      localStorage.setItem('ss_user', JSON.stringify(res.data.user));
      axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
      toast.success(res.data.message || 'Registration successful!');
      setPage('dashboard');
    }"""

content = content.replace(handle_reg_old, handle_reg_new)

# 3. Add Honeypot field to the form
form_old = """<form className="mt-8 space-y-6" onSubmit={handleRegister}>"""
form_new = """<form className="mt-8 space-y-6" onSubmit={handleRegister}>
            {/* INVISIBLE HONEYPOT FIELD FOR BOT PREVENTION */}
            <div className="hidden" aria-hidden="true">
              <input type="text" name="bot_trap" tabIndex="-1" autoComplete="off" />
            </div>"""
content = content.replace(form_old, form_new)

# 4. Remove the Step 2 OTP JSX block entirely. We will just use regex to strip out the {step === 1 ? (...) : (...)} structure
# Actually, replacing the step 2 block is safer manually or by regex.
# Let's write a targeted regex replacement for the JSX structure.

# Instead of complex regex, let's just strip out the ternary wrapper and step 2
content = content.replace("{step === 1 ? (", "")
content = content.replace("<> /* JSX fragments were injected here earlier, we can clean them up */", "")

# We need to carefully remove the OTP block
otp_block_regex = re.compile(r"\s*:\s*\(\s*<>\s*<div className=\"flex bg-slate-100.*?</>\s*\)", re.DOTALL)
content = otp_block_regex.sub("", content)

# Also remove lingering <> and </> from the previous patch
content = content.replace("<>", "")
content = content.replace("</>", "")


with open("src/pages/RegisterPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
