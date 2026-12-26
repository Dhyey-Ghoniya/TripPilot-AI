import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/common/Alert';
import { Mail, Lock, LogIn, Eye, EyeOff, ArrowLeft, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getPendingTripSession } from '../../utils/pendingTripStorage';
import BrandLogo from '../../components/common/BrandLogo';

const Login = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const pendingSession = getPendingTripSession();
  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email || !password) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await login(email, password);
      if (result.success) {
        showToast(`Welcome back, ${result.user.firstName}.`, 'success');

        const pendingInvite = localStorage.getItem('trippilot_pending_invite');
        if (pendingInvite) {
          navigate(`/join/${encodeURIComponent(pendingInvite)}`, { replace: true });
          return;
        }

        const pending = getPendingTripSession();
        if (pending) {
          if (pending.chatLog?.length > 0 || pending.lastPrompt) {
            showToast('Returning to your trip planner.', 'success');
            navigate('/plan-trip', { replace: true });
          } else {
            navigate(from, { replace: true });
          }
        } else {
          navigate(from, { replace: true });
        }
      } else {
        setErrorMessage(result.message || 'Invalid email or password.');
      }
    } catch (err) {
      setErrorMessage('An error occurred while logging in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F6F1E8] dark:bg-[#171613]">
      {/* Left Editorial Visual Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#24231F] text-white p-8 xl:p-12 flex-col justify-between relative overflow-hidden">
        <img
          src="/images/stitch/hero_udaipur_palace.jpg"
          alt="Udaipur Lake Pichola at golden hour"
          className="absolute inset-0 w-full h-full object-cover opacity-30 transition-transform duration-[2000ms] ease-out hover:scale-105"
        />
        <div className="relative z-10">
          <BrandLogo size="md" textColor="white" />
        </div>

        <div className="relative z-10 flex flex-col gap-4 max-w-md">
          <h2 className="font-display text-display-md text-white text-balance">
            Your India journeys, saved and ready.
          </h2>
          <p className="font-body text-body-md text-white/85 leading-relaxed">
            Sign in to continue planning with your AI travel copilot, manage saved itineraries, and explore any corner of India.
          </p>
        </div>

        <div className="relative z-10 font-mono text-xs text-white/70">
          India AI Travel Copilot · Saved Trips &amp; Budgets
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <main className="lg:col-span-7 flex flex-col justify-center items-center px-4 py-12 md:px-10">
        <div className="w-full max-w-md flex flex-col gap-6 animate-fadeUp">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B6257] dark:text-[#C4BCAF] hover:text-[#24231F] dark:hover:text-[#EFE8DA] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
            <div className="lg:hidden">
              <BrandLogo size="sm" />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
              Welcome back
            </h1>
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
              Sign in to access your AI trip planner, wishlist, and saved journeys.
            </p>
          </div>

          {pendingSession?.lastPrompt && (
            <div className="rounded-lg bg-[#F6E7DD] dark:bg-[#6E3320]/40 border border-[#B85C3B]/30 p-4 flex items-start gap-3">
              <Sparkles className="w-4 h-4 text-[#B85C3B] dark:text-[#E8A87C] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-semibold text-[#2A1A12] dark:text-[#F2D3BC]">
                  Your trip request is saved
                </span>
                <p className="text-xs text-[#B85C3B] dark:text-[#E8A87C]">
                  "{pendingSession.lastPrompt}" - Sign in to continue planning this trip.
                </p>
              </div>
            </div>
          )}

          {errorMessage && (
            <Alert variant="danger" title="Authentication Error">
              {errorMessage}
            </Alert>
          )}

          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <Input
              label="Email Address"
              type="email"
              placeholder="you@example.com"
              icon={Mail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                icon={Lock}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide Password' : 'Show Password'}
                className="absolute right-3 top-8 text-[#8A8173] hover:text-[#24231F] dark:hover:text-[#EFE8DA] transition-colors"
                title={showPassword ? 'Hide Password' : 'Show Password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              icon={LogIn}
              isLoading={isSubmitting}
              className="w-full mt-2"
            >
              Sign In
            </Button>
          </form>

          <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF] text-center pt-4 border-t border-[#DED3C2] dark:border-[#3A362F]">
            New to TripPilot AI?{' '}
            <Link to="/register" className="font-semibold text-[#B85C3B] dark:text-[#E8A87C] hover:underline ml-1">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Login;
