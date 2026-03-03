'use client';

import { useState } from 'react';
import { auth, db } from '@/lib/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { LayoutGrid, Mail, Lock, LogIn, UserPlus, Chrome, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      setError('Firebase is not configured. Please use the "Firebase Config" button in the bottom right to set up your project.');
      return;
    }
    setLoading(true);
    setError('');
    
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    if (!auth) {
      setError('Firebase is not configured. Please use the "Firebase Config" button in the bottom right to set up your project.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#313338] flex items-center justify-center p-4 overflow-y-auto">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,#5865F220,transparent_70%)] pointer-events-none" />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md bg-[#2b2d31] p-8 rounded-2xl shadow-2xl border border-[#3f4147] relative z-10"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-[#5865F2] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-[#5865F2]/20">
            <LayoutGrid className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">
            {isLogin ? 'Welcome back!' : 'Create an account'}
          </h1>
          <p className="text-[#949ba4] text-sm">
            {isLogin ? "We're so excited to see you again!" : "Join our community today."}
          </p>
        </div>

        {error && (
          <div className="bg-[#f23f43]/10 border border-[#f23f43]/20 text-[#f23f43] p-3 rounded-lg text-sm mb-6 flex items-center gap-2">
            <div className="w-1 h-1 bg-[#f23f43] rounded-full" />
            {error}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#b5bac1] uppercase mb-2">Email</label>
            <div className="relative">
              <Mail className="w-5 h-5 text-[#949ba4] absolute left-3 top-3" />
              <input 
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#1e1f22] text-[#dbdee1] rounded-lg pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#5865F2] border border-[#3f4147] transition-all"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#b5bac1] uppercase mb-2">Password</label>
            <div className="relative">
              <Lock className="w-5 h-5 text-[#949ba4] absolute left-3 top-3" />
              <input 
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#1e1f22] text-[#dbdee1] rounded-lg pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#5865F2] border border-[#3f4147] transition-all"
                required
              />
            </div>
          </div>

          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-[#5865F2] hover:bg-[#4752C4] text-white font-bold py-3 rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#5865F2]/20 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : isLogin ? <LogIn className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            {isLogin ? 'Log In' : 'Sign Up'}
          </button>
        </form>

        <div className="relative my-8">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[#3f4147]"></div></div>
          <div className="relative flex justify-center text-xs uppercase"><span className="bg-[#2b2d31] px-2 text-[#949ba4] font-bold">Or continue with</span></div>
        </div>

        <button 
          onClick={handleGoogleAuth}
          disabled={loading}
          className="w-full bg-[#1e1f22] hover:bg-[#35373c] text-white font-bold py-3 rounded-lg transition-all flex items-center justify-center gap-2 border border-[#3f4147] disabled:opacity-50"
        >
          <Chrome className="w-5 h-5" /> Google
        </button>

        <p className="text-center mt-6 text-sm text-[#949ba4]">
          {isLogin ? "Need an account?" : "Already have an account?"}
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="text-[#00a8fc] hover:underline ml-1 font-medium"
          >
            {isLogin ? 'Register' : 'Login'}
          </button>
        </p>
      </motion.div>
    </div>
  );
}
