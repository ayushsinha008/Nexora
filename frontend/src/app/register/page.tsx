'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/axios';
import { toast } from 'sonner';
import { EyeOff, Eye, ArrowLeft } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { AuthIllustration } from '@/components/AuthIllustration';

const inputClass =
  'w-full px-5 py-3.5 bg-card border border-input rounded-full focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 text-foreground placeholder:text-muted-foreground font-medium transition-all';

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
      const res = await api.post('/auth/register', { name, email, password });
      if (res.data.otp) {
        setOtp(res.data.otp);
        toast.success(`Your OTP: ${res.data.otp}`, { duration: 30000 });
      } else {
        toast.success('OTP sent to your email!');
      }
      setStep(2);
    } catch (error: any) {
      if (error.code === 'ECONNABORTED') {
        toast.error('Server is waking up or email is slow. Wait 30s and try again.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to register');
      }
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
    <div className="light flex min-h-dvh w-full bg-background font-sans text-foreground">
      <div className="flex flex-col flex-1 items-center justify-center p-6 sm:p-8 lg:p-12 animate-fade-in">
        <div className="w-full max-w-[400px]">
          <div className="flex items-center justify-between mb-6">
            <Link href="/" className="text-xl font-extrabold tracking-tight lg:hidden">
              Nex<span className="text-accent">ora</span>
            </Link>
            <div className="ml-auto">
              <ThemeToggle />
            </div>
          </div>

          {step === 1 ? (
            <>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground text-center mb-3 tracking-tight">
                Create an account
              </h1>
              <p className="text-sm text-muted-foreground text-center mb-10 px-4 font-medium">
                Set up your profile to start using your workspace.
              </p>

              <form onSubmit={handleRegister} className="space-y-4">
                <input
                  id="name"
                  type="text"
                  placeholder="Full Name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
                <input
                  id="email"
                  type="email"
                  placeholder="Email address"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
                <div>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 ml-2 font-medium">
                    Must be at least 8 characters long.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-primary text-primary-foreground py-4 rounded-full font-bold hover:opacity-90 transition-all mt-4 disabled:opacity-50 flex items-center justify-center text-sm hover:scale-[1.01] active:scale-[0.99]"
                >
                  {isLoading ? 'Sending OTP...' : 'Continue'}
                </button>
              </form>

              <div className="text-center text-sm font-bold text-foreground mt-8">
                Already have an account?{' '}
                <Link href="/login" className="text-accent hover:opacity-80 transition-opacity">
                  Sign in
                </Link>
              </div>
            </>
          ) : (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300 flex flex-col items-center">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="self-start mb-6 flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm font-bold"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground text-center mb-3 tracking-tight">
                Verify your email
              </h1>
              <p className="text-sm text-muted-foreground text-center mb-10 px-4 font-medium">
                We&apos;ve sent a 6-digit code to{' '}
                <strong className="text-foreground">{email}</strong>.
              </p>

              <form onSubmit={handleVerifyOTP} className="space-y-6 w-full">
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  placeholder="000000"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-5 py-4 bg-card border border-input rounded-2xl focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 text-foreground placeholder:text-muted-foreground text-center font-bold tracking-[0.5em] text-2xl transition-all"
                />

                <button
                  type="submit"
                  disabled={isLoading || otp.length !== 6}
                  className="w-full bg-primary text-primary-foreground py-4 rounded-full font-bold hover:opacity-90 transition-all mt-4 disabled:opacity-50 flex items-center justify-center text-sm"
                >
                  {isLoading ? 'Verifying...' : 'Verify & Create Account'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      <AuthIllustration />
    </div>
  );
}
