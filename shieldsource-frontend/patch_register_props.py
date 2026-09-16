import os

with open("src/App.jsx", "r", encoding="utf-8") as f:
    content = f.read()

old_reg = "if (page === 'register') return <RegisterPage setPage={setPage} />;"
new_reg = "if (page === 'register') return <RegisterPage setAuthToken={setAuthToken} setCurrentUser={setCurrentUser} setPage={setPage} />;"
content = content.replace(old_reg, new_reg)

with open("src/App.jsx", "w", encoding="utf-8") as f:
    f.write(content)

with open("src/pages/RegisterPage.jsx", "r", encoding="utf-8") as f:
    content2 = f.read()

old_def = "export default function RegisterPage({ setPage }) {"
new_def = "export default function RegisterPage({ setPage, setAuthToken, setCurrentUser }) {"
content2 = content2.replace(old_def, new_def)

old_success = """      localStorage.setItem('ss_token', res.data.token);
      localStorage.setItem('ss_user', JSON.stringify(res.data.user));
      axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
      toast.success(res.data.message || 'Registration successful!');
      setPage('dashboard');"""

new_success = """      localStorage.setItem('ss_token', res.data.token);
      localStorage.setItem('ss_user', JSON.stringify(res.data.user));
      axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
      setAuthToken(res.data.token);
      setCurrentUser(res.data.user);
      toast.success(res.data.message || 'Registration successful!');
      setPage('dashboard');"""

content2 = content2.replace(old_success, new_success)

with open("src/pages/RegisterPage.jsx", "w", encoding="utf-8") as f:
    f.write(content2)
