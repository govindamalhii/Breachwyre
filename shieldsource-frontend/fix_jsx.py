import os

with open("src/pages/RegisterPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

bad_ending = """          <div className="mt-6 text-center text-sm text-slate-500">
            Already have an account? <span onClick={() => setPage('login')} className="text-indigo-600 font-semibold cursor-pointer hover:underline">Sign in</span>
          </div>
        </div>
            </>
          )}
        </div>
        <button onClick={() => setPage('landing')} className="mt-6 text-sm text-slate-400 hover:text-slate-600 mx-auto block transition-colors">&larr; Back to home</button>
      </div>
    </div>
  );
}"""

good_ending = """          <div className="mt-6 text-center text-sm text-slate-500">
            Already have an account? <span onClick={() => setPage('login')} className="text-indigo-600 font-semibold cursor-pointer hover:underline">Sign in</span>
          </div>
            </>
          )}
        </div>
        <button onClick={() => setPage('landing')} className="mt-6 text-sm text-slate-400 hover:text-slate-600 mx-auto block transition-colors">&larr; Back to home</button>
      </div>
    </div>
  );
}"""

content = content.replace(bad_ending, good_ending)

with open("src/pages/RegisterPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
