import os

with open("src/App.jsx", "r", encoding="utf-8") as f:
    content = f.read()

bad_state = """  const [currentUser, setCurrentUser] = useState(JSON.parse(localStorage.getItem('ss_user') || 'null'));"""

good_state = """  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const stored = localStorage.getItem('ss_user');
      if (stored === "undefined") {
        localStorage.removeItem('ss_user');
        localStorage.removeItem('ss_token');
        return null;
      }
      return JSON.parse(stored || 'null');
    } catch (e) {
      localStorage.removeItem('ss_user');
      localStorage.removeItem('ss_token');
      return null;
    }
  });"""

content = content.replace(bad_state, good_state)

with open("src/App.jsx", "w", encoding="utf-8") as f:
    f.write(content)
