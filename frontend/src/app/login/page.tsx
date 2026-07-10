'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/axios';
import { toast } from 'sonner';
import { EyeOff, Eye } from 'lucide-react';
import { ForgotPasswordModal } from '@/components/ForgotPasswordModal';
import { ThemeToggle } from '@/components/ThemeToggle';
import { AuthIllustration } from '@/components/AuthIllustration';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const router = useRouter();
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      login(res.data, res.data.token);
      toast.success('Logged in successfully');
      router.push('/welcome');
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to login';
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="light flex min-h-dvh w-full bg-background font-sans text-foreground">
      {/* Left side - Login Form */}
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
          <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground text-center mb-3 tracking-tight">Welcome back!</h1>
          <p className="text-sm text-muted-foreground text-center mb-10 px-4 font-medium">
            Simplify your workflow and boost your productivity with Nexora. Get started for free.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <input
                id="email"
                type="email"
                placeholder="Username or Email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-5 py-3.5 bg-card border border-input rounded-full focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 text-foreground placeholder:text-muted-foreground font-medium transition-all"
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
                  className="w-full px-5 py-3.5 bg-card border border-input rounded-full focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 text-foreground placeholder:text-muted-foreground font-medium pr-12 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                </button>
              </div>
              <div className="flex justify-end mt-2 pr-2">
                <button 
                  type="button"
                  onClick={() => setIsForgotModalOpen(true)}
                  className="text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
                >
                  Forgot Password?
                </button>
              </div>
            </div>
            
            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-primary text-primary-foreground py-4 rounded-full font-bold hover:opacity-90 transition-all mt-4 disabled:opacity-50 flex items-center justify-center text-sm hover:scale-[1.01] active:scale-[0.99]"
            >
              {isLoading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <div className="text-center text-sm font-bold text-foreground mt-8">
            Not a member?{' '}
            <Link href="/register" className="text-accent hover:opacity-80 transition-opacity">
              Register now
            </Link>
          </div>
        </div>
      </div>

      <ForgotPasswordModal 
        isOpen={isForgotModalOpen} 
        onClose={() => setIsForgotModalOpen(false)}
        defaultEmail={email}
      />

      <AuthIllustration />
    </div>
  );
}
