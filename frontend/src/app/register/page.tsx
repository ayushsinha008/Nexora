'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/axios';
import { toast } from 'sonner';
import { EyeOff, Eye, ArrowLeft } from 'lucide-react';

export default function RegisterPage() {
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { login } = useAuth();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await api.post('/auth/register', { name, email, password });
      toast.success('OTP sent to your email!');
      setStep(2);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to register');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await api.post('/auth/verify-otp', { email, otp });
      login(res.data, res.data.token);
      toast.success('Account verified and registered successfully');
      router.push('/welcome');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Invalid or expired OTP');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-white font-sans">
      
      {/* Left side - Register Form */}
      <div className="flex flex-col flex-1 items-center justify-center p-8 lg:p-12">
        <div className="w-full max-w-[400px]">
          
          {step === 1 ? (
             <>
                <h1 className="text-4xl font-extrabold text-[#111827] text-center mb-3 tracking-tight">Create an account</h1>
                <p className="text-sm text-gray-500 text-center mb-10 px-4 font-medium">
                  Set up your profile to start using your workspace.
                </p>

                <form onSubmit={handleRegister} className="space-y-4">
                  <div>
                    <input
                      id="name"
                      type="text"
                      placeholder="Full Name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-5 py-3.5 bg-white border border-gray-300 rounded-full focus:outline-none focus:border-black focus:ring-1 focus:ring-black text-gray-800 placeholder:text-gray-400 font-medium"
                    />
                  </div>
                  <div>
                    <input
                      id="email"
                      type="email"
                      placeholder="Email address"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-5 py-3.5 bg-white border border-gray-300 rounded-full focus:outline-none focus:border-black focus:ring-1 focus:ring-black text-gray-800 placeholder:text-gray-400 font-medium"
                    />
                  </div>
                  <div>
                    <div className="relative">
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-5 py-3.5 bg-white border border-gray-300 rounded-full focus:outline-none focus:border-black focus:ring-1 focus:ring-black text-gray-800 placeholder:text-gray-400 font-medium pr-12"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPassword ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-2 ml-2 font-medium">Must be at least 8 characters long.</p>
                  </div>
                  
                  <button 
                    type="submit" 
                    disabled={isLoading}
                    className="w-full bg-black text-white py-4 rounded-full font-bold hover:bg-gray-800 transition-colors mt-4 disabled:opacity-50 flex items-center justify-center text-sm"
                  >
                    {isLoading ? 'Sending OTP...' : 'Continue'}
                  </button>
                </form>

                <div className="text-center text-sm font-bold text-gray-700 mt-8">
                  Already have an account?{' '}
                  <Link href="/login" className="text-[#68A168] hover:text-[#4f824f]">
                    Sign in
                  </Link>
                </div>
             </>
          ) : (
             <div className="animate-in fade-in slide-in-from-right-4 duration-300 flex flex-col items-center">
                <button onClick={() => setStep(1)} className="self-start mb-6 flex items-center gap-2 text-gray-500 hover:text-black transition-colors text-sm font-bold">
                   <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <h1 className="text-4xl font-extrabold text-[#111827] text-center mb-3 tracking-tight">Verify your email</h1>
                <p className="text-sm text-gray-500 text-center mb-10 px-4 font-medium">
                   We've sent a 6-digit one-time password to <strong className="text-black">{email}</strong>.
                </p>

                <form onSubmit={handleVerifyOTP} className="space-y-6 w-full">
                  <div>
                    <input
                      id="otp"
                      type="text"
                      placeholder="000000"
                      maxLength={6}
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      className="w-full px-5 py-4 bg-white border border-gray-300 rounded-2xl focus:outline-none focus:border-black focus:ring-2 focus:ring-black text-gray-800 placeholder:text-gray-300 text-center font-bold tracking-[0.5em] text-2xl"
                    />
                  </div>
                  
                  <button 
                    type="submit" 
                    disabled={isLoading || otp.length !== 6}
                    className="w-full bg-black text-white py-4 rounded-full font-bold hover:bg-gray-800 transition-colors mt-4 disabled:opacity-50 flex items-center justify-center text-sm"
                  >
                    {isLoading ? 'Verifying...' : 'Verify & Create Account'}
                  </button>
                </form>
             </div>
          )}
        </div>
      </div>

      {/* Right side - Illustration */}
      <div className="hidden lg:flex flex-col flex-1 bg-[#F5FAF5] m-4 rounded-[40px] items-center justify-center relative overflow-hidden">
        {/* Decorative elements - Clouds / abstract outlines */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-40">
           <div className="absolute top-[10%] w-[500px] h-[300px]">
              <div className="absolute top-10 left-20 w-32 h-32 border-4 border-[#94CC94] rounded-full"></div>
              <div className="absolute top-0 left-40 w-40 h-40 border-4 border-[#94CC94] rounded-full"></div>
              <div className="absolute top-5 right-24 w-36 h-36 border-4 border-[#94CC94] rounded-full"></div>
              <div className="absolute top-20 right-10 w-28 h-28 border-4 border-[#94CC94] rounded-full"></div>
           </div>
        </div>
        
        {/* Center Illustration Composition */}
        <div className="relative z-10 flex flex-col items-center">
           <div className="w-[400px] h-72 relative mb-16 flex justify-center items-end pb-8">
              {/* Green body shape (sweater) */}
              <div className="w-48 h-32 bg-[#9ACD9A] rounded-[40px] rounded-b-none absolute bottom-12 z-10 flex items-center justify-center shadow-sm border-2 border-black">
                 <svg className="w-12 h-12 text-white fill-current opacity-90 mt-2" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
              </div>
              
              {/* Head / Hair */}
              <div className="w-20 h-24 bg-gray-900 rounded-t-[40px] rounded-b-xl absolute bottom-[140px] z-20 flex flex-col items-center pt-2 border-2 border-black">
                 <div className="w-16 h-16 bg-white rounded-full mt-2 flex items-center justify-center border-2 border-black">
                    <div className="flex gap-3">
                       <div className="w-2 h-1 bg-gray-900 rounded-full"></div>
                       <div className="w-2 h-1 bg-gray-900 rounded-full"></div>
                    </div>
                 </div>
              </div>
              
              {/* Legs (Lotus position abstraction) */}
              <div className="w-64 h-16 bg-white border-2 border-black rounded-[40px] absolute bottom-6 z-20 shadow-sm flex items-center justify-center overflow-hidden">
                 <div className="w-full h-1 bg-gray-200 mt-2"></div>
              </div>
              
              {/* Arms (abstraction) */}
              <div className="w-16 h-8 bg-[#9ACD9A] border-2 border-black rounded-full absolute bottom-24 left-16 z-0 transform -rotate-45"></div>
              <div className="w-16 h-8 bg-[#9ACD9A] border-2 border-black rounded-full absolute bottom-24 right-16 z-0 transform rotate-45"></div>
              
              {/* Top left avatar */}
              <div className="absolute top-10 left-0 w-16 h-16 bg-[#B5E0B5] rounded-full border border-gray-300 flex justify-center items-center shadow-sm">
                 <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center border border-gray-400">
                    <div className="flex gap-1.5">
                       <div className="w-1.5 h-1.5 bg-gray-800 rounded-full"></div>
                       <div className="w-1.5 h-1.5 bg-gray-800 rounded-full"></div>
                    </div>
                 </div>
              </div>
              
              {/* Bottom right avatar */}
              <div className="absolute top-32 -right-4 w-16 h-16 bg-white rounded-full border border-gray-300 flex justify-center items-center shadow-sm">
                 <div className="w-10 h-10 bg-gray-900 rounded-full flex items-center justify-center overflow-hidden">
                    <div className="w-full h-full bg-gray-800 mt-4 rounded-full"></div>
                 </div>
              </div>

              {/* Canva Design Card */}
              <div className="absolute bottom-8 left-[-40px] w-52 bg-white rounded-3xl p-6 shadow-xl border border-gray-200 z-30">
                 <h4 className="font-bold text-gray-900 mb-1 text-[15px]">Nexora Design</h4>
                 <p className="text-sm text-gray-400 mb-6 font-semibold">10 Task</p>
                 <div className="flex justify-between items-center">
                    <div className="px-4 py-1 bg-white border border-gray-300 rounded-full text-xs font-bold text-gray-700">
                       Design
                    </div>
                    {/* Progress Circle */}
                    <div className="relative w-10 h-10 flex items-center justify-center">
                       <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                         <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#E5E7EB" strokeWidth="3.5" />
                         <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#68A168" strokeWidth="3.5" strokeDasharray="84, 100" />
                       </svg>
                       <span className="absolute text-[9px] font-bold text-gray-800">84%</span>
                    </div>
                 </div>
              </div>
           </div>

           {/* Carousel Dots */}
           <div className="flex gap-2 mb-10">
              <div className="w-2.5 h-2.5 rounded-full bg-gray-300"></div>
              <div className="w-7 h-2.5 rounded-full bg-black"></div>
           </div>

           <h2 className="text-[28px] font-medium text-center text-gray-900 max-w-sm leading-[1.3]">
             Make your work easier and organized with <span className="font-extrabold">Nexora</span>
           </h2>
        </div>
      </div>
    </div>
  );
}
