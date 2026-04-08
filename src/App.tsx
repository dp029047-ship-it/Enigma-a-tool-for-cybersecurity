import React, { useState } from 'react';
import { Shield, Lock, Unlock, Image as ImageIcon, Download, Info, ChevronRight, AlertCircle, Check, Eye, EyeOff, Loader2, LogIn, LogOut, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type Tab = 'encrypt' | 'decrypt' | 'about';

export default function App() {
  const MAX_CHARS = 2000;
  const MIN_KEY_LENGTH = 4;
  const [activeTab, setActiveTab] = useState<Tab>('encrypt');
  const [text, setText] = useState('');
  const [key, setKey] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [decryptedText, setDecryptedText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);

  // Clear errors when inputs change
  React.useEffect(() => {
    if (error) setError(null);
  }, [text, key, image]);

  React.useEffect(() => {
    if (loginError) setLoginError(null);
  }, [loginEmail, loginPassword]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoading(true);
    
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Login failed');
      }

      setIsLoggedIn(true);
    } catch (err: any) {
      setLoginError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoading(true);

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Registration failed');
      }

      // Automatically log in after registration or switch to login view
      setIsRegistering(false);
      setLoginError('Account created! Please sign in.');
    } catch (err: any) {
      setLoginError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    setError(null);
    
    if (!file.type.startsWith('image/')) {
      setError('Invalid file type. Please upload a valid image (PNG, JPG, etc.).');
      return;
    }

    const MAX_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_SIZE) {
      setError('File is too large. Please upload an image smaller than 10MB.');
      return;
    }

    setImage(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleEncrypt = async () => {
    if (!text || !image || !key) {
      setError('Please provide text, an image, and a secret key.');
      return;
    }

    if (key.length < MIN_KEY_LENGTH) {
      setError(`Secret key must be at least ${MIN_KEY_LENGTH} characters long.`);
      return;
    }

    if (text.length > MAX_CHARS) {
      setError(`Message exceeds the maximum limit of ${MAX_CHARS} characters.`);
      return;
    }

    setLoading(true);
    setError(null);
    setResultImage(null);

    const formData = new FormData();
    formData.append('text', text);
    formData.append('image', image);
    formData.append('key', key);

    try {
      const response = await fetch('/api/encrypt', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Encryption failed');
      }

      const blob = await response.blob();
      setResultImage(URL.createObjectURL(blob));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDecrypt = async () => {
    if (!key || !image) {
      setError('Please provide both the secret key and the stego-image.');
      return;
    }

    if (key.length < MIN_KEY_LENGTH) {
      setError(`Secret key must be at least ${MIN_KEY_LENGTH} characters long.`);
      return;
    }

    setLoading(true);
    setError(null);
    setDecryptedText(null);

    const formData = new FormData();
    formData.append('key', key);
    formData.append('image', image);

    try {
      const response = await fetch('/api/decrypt', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Decryption failed');
      }

      const data = await response.json();
      setDecryptedText(data.text);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-sans flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md space-y-8"
        >
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 mb-4">
              <Shield className="w-8 h-8 text-emerald-500" />
            </div>
            <h1 className="text-4xl font-bold tracking-tighter">ENIGMA</h1>
            <p className="text-zinc-500">{isRegistering ? 'Create your secure account' : 'Secure access to the steganography suite'}</p>
          </div>

          <form onSubmit={isRegistering ? handleRegister : handleLogin} className="bg-white/[0.02] border border-white/10 rounded-3xl p-8 space-y-6 shadow-2xl">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-400 ml-1">Email Address</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 pl-12 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                  />
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-400 ml-1">Password</label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 pl-12 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                  />
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                </div>
              </div>
            </div>

            {loginError && (
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={`p-4 rounded-xl flex items-center gap-3 text-xs ${
                  loginError.includes('Account created') 
                    ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' 
                    : 'bg-red-500/10 border border-red-500/20 text-red-400'
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                {loginError}
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black font-bold rounded-2xl transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 group"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <LogIn className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  {isRegistering ? 'Create Account' : 'Sign In to Suite'}
                </>
              )}
            </button>

            <div className="text-center space-y-4">
              <button
                type="button"
                onClick={() => {
                  setIsRegistering(!isRegistering);
                  setLoginError(null);
                }}
                className="text-sm text-emerald-500 hover:text-emerald-400 font-medium transition-colors"
              >
                {isRegistering ? 'Already have an account? Sign In' : "Don't have an account? Register"}
              </button>
              <p className="text-[10px] text-zinc-600 uppercase tracking-widest font-bold">
                End-to-End Encrypted Session
              </p>
            </div>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-b border-white/5 bg-black/20 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
              <Shield className="text-black w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">ENIGMA</h1>
              <p className="text-[10px] text-emerald-500 font-mono uppercase tracking-widest opacity-70">Cybersecurity Suite</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <nav className="flex gap-1 p-1 bg-white/5 rounded-xl border border-white/5">
              {[
                { id: 'encrypt', label: 'Encrypt', icon: Lock },
                { id: 'decrypt', label: 'Decrypt', icon: Unlock },
                { id: 'about', label: 'About', icon: Info },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as Tab);
                    setError(null);
                    setResultImage(null);
                    setDecryptedText(null);
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    activeTab === tab.id
                      ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20'
                      : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </nav>
            <div className="w-px h-6 bg-white/10" />
            <button
              onClick={() => setIsLoggedIn(false)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-zinc-400 hover:text-red-400 hover:bg-red-500/5 transition-all"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {activeTab === 'encrypt' && (
            <motion.div
              key="encrypt"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-12"
            >
              <div className="space-y-8">
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold tracking-tight">Secure Encryption</h2>
                  <p className="text-zinc-400">Hide your sensitive data inside an image using 3D PytoCrypt and LSB Steganography.</p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium text-zinc-300">Plain Text Message</label>
                    <span className={`text-[10px] font-mono ${text.length > MAX_CHARS ? 'text-red-500' : 'text-zinc-500'}`}>
                      {text.length} / {MAX_CHARS}
                    </span>
                  </div>
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Enter the secret message you want to hide..."
                    className={`w-full h-40 bg-white/5 border rounded-2xl p-4 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 transition-all resize-none ${
                      text.length > MAX_CHARS ? 'border-red-500 focus:ring-red-500/50' : 'border-white/10 focus:ring-emerald-500/50'
                    }`}
                  />
                </div>

                <div className="space-y-4">
                  <label className="block text-sm font-medium text-zinc-300">Carrier Image</label>
                  <div 
                    className="relative group"
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <div className={`border-2 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 transition-all bg-white/[0.02] ${
                      isDragging 
                        ? 'border-emerald-500 border-dashed bg-emerald-500/5 scale-[1.02] shadow-[0_0_20px_rgba(16,185,129,0.2)]' 
                        : image 
                          ? 'border-emerald-500 border-solid bg-emerald-500/[0.03] shadow-[0_0_25px_rgba(16,185,129,0.15)]' 
                          : 'border-white/10 border-dashed group-hover:border-emerald-500/50'
                    }`}>
                      {image && !isDragging ? (
                        <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/20">
                          <Check className="text-black w-6 h-6" />
                        </div>
                      ) : (
                        <ImageIcon className={`w-10 h-10 transition-colors ${isDragging || image ? 'text-emerald-500' : 'text-zinc-500 group-hover:text-emerald-500'}`} />
                      )}
                      <p className={`text-sm transition-colors ${isDragging || image ? 'text-emerald-400 font-medium' : 'text-zinc-400'}`}>
                        {isDragging ? 'Drop image here' : image ? image.name : 'Click or drag to upload carrier image'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium text-zinc-300">Secret Key</label>
                    <span className={`text-[10px] font-mono ${key.length > 0 && key.length < MIN_KEY_LENGTH ? 'text-amber-500' : 'text-zinc-500'}`}>
                      {key.length} / {MIN_KEY_LENGTH} min
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type={showKey ? "text" : "password"}
                      value={key}
                      onChange={(e) => setKey(e.target.value)}
                      placeholder="Enter a secret key for transformation..."
                      className={`w-full bg-white/5 border rounded-2xl p-4 pl-12 pr-12 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 transition-all ${
                        key.length > 0 && key.length < MIN_KEY_LENGTH ? 'border-amber-500/50 focus:ring-amber-500/30' : 'border-white/10 focus:ring-emerald-500/50'
                      }`}
                    />
                    <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors ${key.length >= MIN_KEY_LENGTH ? 'text-emerald-500' : 'text-zinc-500'}`} />
                    <button
                      type="button"
                      onClick={() => setShowKey(!showKey)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
                    >
                      {showKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-zinc-500 italic">This key will be used to transform characters before geometric encryption.</p>
                </div>

                <button
                  onClick={handleEncrypt}
                  disabled={loading}
                  className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold rounded-2xl transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <Lock className="w-5 h-5" />
                      Encrypt & Embed
                    </>
                  )}
                </button>

                <AnimatePresence>
                  {error && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0, y: -10 }}
                      animate={{ opacity: 1, height: 'auto', y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -10 }}
                      className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-sm overflow-hidden"
                    >
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="lg:border-l lg:border-white/5 lg:pl-12 flex flex-col items-center justify-center min-h-[400px]">
                {resultImage ? (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="space-y-6 w-full"
                  >
                    <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                      <img src={resultImage} alt="Result" className="w-full h-auto" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-6">
                        <p className="text-sm font-medium text-white flex items-center gap-2">
                          <Shield className="w-4 h-4 text-emerald-500" />
                          Stego-Image Generated Successfully
                        </p>
                      </div>
                    </div>
                    <a
                      href={resultImage}
                      download="stego_image.png"
                      className="w-full py-4 bg-white/5 hover:bg-white/10 text-white font-medium rounded-2xl border border-white/10 transition-all flex items-center justify-center gap-2"
                    >
                      <Download className="w-5 h-5" />
                      Download Stego-Image
                    </a>
                  </motion.div>
                ) : (
                  <div className="text-center space-y-4 opacity-30">
                    <div className="w-20 h-20 border-2 border-dashed border-zinc-700 rounded-full flex items-center justify-center mx-auto">
                      <ImageIcon className="w-8 h-8 text-zinc-700" />
                    </div>
                    <p className="text-sm text-zinc-500">Resulting stego-image will appear here</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'decrypt' && (
            <motion.div
              key="decrypt"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-12"
            >
              <div className="space-y-8">
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold tracking-tight">Secure Decryption</h2>
                  <p className="text-zinc-400">Extract and decrypt hidden messages from a stego-image using your secret key.</p>
                </div>

                <div className="space-y-4">
                  <label className="block text-sm font-medium text-zinc-300">Stego-Image</label>
                  <div 
                    className="relative group"
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <div className={`border-2 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 transition-all bg-white/[0.02] ${
                      isDragging 
                        ? 'border-emerald-500 border-dashed bg-emerald-500/5 scale-[1.02] shadow-[0_0_20px_rgba(16,185,129,0.2)]' 
                        : image 
                          ? 'border-emerald-500 border-solid bg-emerald-500/[0.03] shadow-[0_0_25px_rgba(16,185,129,0.15)]' 
                          : 'border-white/10 border-dashed group-hover:border-emerald-500/50'
                    }`}>
                      {image && !isDragging ? (
                        <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/20">
                          <Check className="text-black w-6 h-6" />
                        </div>
                      ) : (
                        <ImageIcon className={`w-10 h-10 transition-colors ${isDragging || image ? 'text-emerald-500' : 'text-zinc-500 group-hover:text-emerald-500'}`} />
                      )}
                      <p className={`text-sm transition-colors ${isDragging || image ? 'text-emerald-400 font-medium' : 'text-zinc-400'}`}>
                        {isDragging ? 'Drop image here' : image ? image.name : 'Upload the stego-image to extract data'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium text-zinc-300">Secret Key</label>
                    <span className={`text-[10px] font-mono ${key.length > 0 && key.length < MIN_KEY_LENGTH ? 'text-amber-500' : 'text-zinc-500'}`}>
                      {key.length} / {MIN_KEY_LENGTH} min
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type={showKey ? "text" : "password"}
                      value={key}
                      onChange={(e) => setKey(e.target.value)}
                      placeholder="Enter the secret key (e.g., '1234')..."
                      className={`w-full bg-white/5 border rounded-2xl p-4 pl-12 pr-12 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 transition-all ${
                        key.length > 0 && key.length < MIN_KEY_LENGTH ? 'border-amber-500/50 focus:ring-amber-500/30' : 'border-white/10 focus:ring-emerald-500/50'
                      }`}
                    />
                    <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors ${key.length >= MIN_KEY_LENGTH ? 'text-emerald-500' : 'text-zinc-500'}`} />
                    <button
                      type="button"
                      onClick={() => setShowKey(!showKey)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
                    >
                      {showKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-zinc-500 italic">Note: The key is used to descramble the message during extraction. Ensure you use the same key intended by the sender.</p>
                </div>

                <button
                  onClick={handleDecrypt}
                  disabled={loading}
                  className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold rounded-2xl transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <Unlock className="w-5 h-5" />
                      Extract & Decrypt
                    </>
                  )}
                </button>

                <AnimatePresence>
                  {error && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0, y: -10 }}
                      animate={{ opacity: 1, height: 'auto', y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -10 }}
                      className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-sm overflow-hidden"
                    >
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="lg:border-l lg:border-white/5 lg:pl-12 flex flex-col items-center justify-center min-h-[400px]">
                {decryptedText !== null ? (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="space-y-6 w-full"
                  >
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-8 space-y-4 shadow-2xl">
                      <div className="flex items-center gap-2 text-emerald-500">
                        <Unlock className="w-5 h-5" />
                        <span className="text-sm font-bold uppercase tracking-wider">Decrypted Message</span>
                      </div>
                      <p className="text-2xl font-medium text-white leading-relaxed break-words">
                        {decryptedText || <span className="text-zinc-600 italic">Empty message extracted</span>}
                      </p>
                    </div>
                  </motion.div>
                ) : (
                  <div className="text-center space-y-4 opacity-30">
                    <div className="w-20 h-20 border-2 border-dashed border-zinc-700 rounded-full flex items-center justify-center mx-auto">
                      <Unlock className="w-8 h-8 text-zinc-700" />
                    </div>
                    <p className="text-sm text-zinc-500">Decrypted message will appear here</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'about' && (
            <motion.div
              key="about"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-12"
            >
              <div className="text-center max-w-2xl mx-auto space-y-4">
                <h2 className="text-4xl font-bold tracking-tight">How ENIGMA Works</h2>
                <p className="text-zinc-400">A fusion of volumetric geometry and pixel-level data hiding for ultimate privacy.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-white/5 border border-white/10 rounded-3xl p-8 space-y-6">
                  <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center">
                    <Lock className="text-emerald-500 w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold">3D PytoCrypt Algorithm</h3>
                  <p className="text-zinc-400 leading-relaxed text-sm">
                    A custom cryptographic algorithm that maps characters to volumetric properties of 3D geometric shapes.
                  </p>
                  <ul className="space-y-3">
                    {[
                      { formula: 'Cube: V = a³', delay: 0.1 },
                      { formula: 'Sphere: V = (4/3)πr³', delay: 0.2 },
                      { formula: 'Cylinder: V = πr²h', delay: 0.3 },
                      { formula: 'Cone: V = (1/3)πr²h', delay: 0.4 },
                      { formula: 'Pyramid: V = (1/3)lwh', delay: 0.5 }
                    ].map((item) => (
                      <motion.li 
                        key={item.formula} 
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: item.delay, duration: 0.5 }}
                        className="flex items-center gap-2 text-xs font-mono text-emerald-500/70 hover:text-emerald-400 transition-colors cursor-default"
                      >
                        <ChevronRight className="w-3 h-3" />
                        {item.formula}
                      </motion.li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white/5 border border-white/10 rounded-3xl p-8 space-y-6">
                  <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center">
                    <ImageIcon className="text-emerald-500 w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold">LSB Steganography</h3>
                  <p className="text-zinc-400 leading-relaxed text-sm">
                    Least Significant Bit (LSB) steganography hides data by replacing the last bit of each pixel's color channel.
                  </p>
                  <div className="space-y-4">
                    <div className="p-4 bg-black/40 rounded-xl border border-white/5 space-y-2 group/lsb">
                      <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Pixel Bit Manipulation</p>
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <span className="text-zinc-500">1011010</span>
                        <motion.span 
                          animate={{ opacity: [1, 0.4, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="text-emerald-500 font-bold underline"
                        >
                          1
                        </motion.span>
                        <span className="text-zinc-600">→</span>
                        <span className="text-zinc-500">1011010</span>
                        <motion.span 
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ duration: 2, repeat: Infinity, delay: 1 }}
                          className="text-white font-bold underline"
                        >
                          0
                        </motion.span>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-500 italic">
                      This method preserves image quality as the change is imperceptible to the human eye.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-3xl p-8 text-center space-y-4">
                <h3 className="text-lg font-bold">Academic Project Scope</h3>
                <p className="text-sm text-zinc-400 max-w-3xl mx-auto leading-relaxed">
                  ENIGMA demonstrates the practical application of mathematical geometry in cryptography combined with digital steganography. It provides a robust framework for secure communication where the existence of the message itself is hidden.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-white/5 py-12 mt-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2 opacity-40">
            <Shield className="w-4 h-4" />
            <span className="text-xs font-mono uppercase tracking-widest">Enigma Core v1.0</span>
          </div>
          <p className="text-xs text-zinc-600">© 2026 ENIGMA Cybersecurity. For Academic Purposes Only.</p>
        </div>
      </footer>
    </div>
  );
}
