import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/common/Alert';
import { Mail, Lock, User, UserPlus, Phone, CheckCircle2, XCircle, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getPendingTripSession } from '../../utils/pendingTripStorage';
import BrandLogo from '../../components/common/BrandLogo';

const Register = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [errorList, setErrorList] = useState([]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const password = formData.password;
  const passCheck = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
  };

  const isPasswordValid = Object.values(passCheck).every(Boolean);
  const isConfirmMatch = password && formData.confirmPassword === password;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setErrorList([]);

    if (!formData.firstName || !formData.lastName || !formData.email || !formData.password) {
      setErrorMessage('Please fill in all required fields.');
      return;
    }

    if (!isPasswordValid) {
      setErrorMessage('Password does not meet all security requirements.');
      return;
    }

    if (!isConfirmMatch) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await register({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
      });

      if (result.success) {
        showToast('Account created. Welcome to TripPilot.', 'success');

        const pendingInvite = localStorage.getItem('trippilot_pending_invite');
        if (pendingInvite) {
          navigate(`/join/${encodeURIComponent(pendingInvite)}`, { replace: true });
          return;
        }

        const pending = getPendingTripSession();
        if (pending) {
          if (pending.chatLog?.length > 0 || pending.lastPrompt) {
            showToast('Returning to your trip planner.', 'info');
            navigate('/plan-trip', { replace: true });
          } else {
            navigate('/dashboard', { replace: true });
          }
        } else {
          navigate('/dashboard', { replace: true });
        }
      } else {
        setErrorMessage(result.message || 'Registration failed.');
        if (result.errors) setErrorList(result.errors);
      }
    } catch (err) {
      setErrorMessage('An unexpected error occurred during registration.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F6F1E8] dark:bg-[#171613]">
      {/* Left Editorial Visual Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#24231F] text-white p-8 xl:p-12 flex-col justify-between relative overflow-hidden">
        <img
          src="/images/stitch/dest_ziro_valley.jpg"
          alt="Ziro Valley in Arunachal Pradesh"
          className="absolute inset-0 w-full h-full object-cover opacity-30 transition-transform duration-[2000ms] ease-out hover:scale-105"
        />
        <div className="relative z-10">
          <BrandLogo size="md" textColor="white" />
        </div>

        <div className="relative z-10 flex flex-col gap-4 max-w-md">
          <h2 className="font-display text-display-md text-white text-balance">
            Plan anywhere in India with one conversation.
          </h2>
          <p className="font-body text-body-md text-white/85 leading-relaxed">
            Save custom itineraries, compare stays, and carry your personal travel guide from Kashmir to Kanyakumari.
          </p>
        </div>

        <div className="relative z-10 font-mono text-xs text-white/70">
          All 28 States &amp; 8 Union Territories · INR Budgeting
        </div>
      </div>

      {/* Right Registration Form */}
      <main className="lg:col-span-7 flex flex-col justify-center items-center px-4 py-10 md:px-10">
        <div className="w-full max-w-lg flex flex-col gap-5 animate-fadeUp">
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
              Create your account
            </h1>
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
              Start planning custom trips across every corner of India.
            </p>
          </div>

          {errorMessage && (
            <Alert variant="danger" title="Registration Error">
              <p>{errorMessage}</p>
              {errorList.length > 0 && (
                <ul className="list-disc pl-5 mt-1 space-y-0.5 text-xs">
                  {errorList.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              )}
            </Alert>
          )}

          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="First Name *"
                name="firstName"
                placeholder="Aarav"
                icon={User}
                value={formData.firstName}
                onChange={handleChange}
                required
              />
              <Input
                label="Last Name *"
                name="lastName"
                placeholder="Mehta"
                icon={User}
                value={formData.lastName}
                onChange={handleChange}
                required
              />
            </div>

            <Input
              label="Email Address *"
              type="email"
              name="email"
              placeholder="you@example.in"
              icon={Mail}
              value={formData.email}
              onChange={handleChange}
              required
            />

            <Input
              label="Phone Number (Optional)"
              name="phone"
              placeholder="+91 9876543210"
              icon={Phone}
              value={formData.phone}
              onChange={handleChange}
            />

            <div className="relative">
              <Input
                label="Password *"
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="At least 8 characters"
                icon={Lock}
                value={formData.password}
                onChange={handleChange}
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

            {formData.password && (
              <div className="p-3.5 rounded-lg bg-[#EFE8DA] dark:bg-[#25231E] text-xs space-y-1.5 border border-[#DED3C2] dark:border-[#3A362F]">
                <span className="font-semibold text-[#24231F] dark:text-[#F3EEE3] block mb-1">Password Requirements:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
                  <div className={`flex items-center gap-1.5 ${passCheck.length ? 'text-[#1B4332] dark:text-[#E8A87C]' : 'text-[#8A8173]'}`}>
                    {passCheck.length ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    <span>Min 8 characters</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${passCheck.upper ? 'text-[#1B4332] dark:text-[#E8A87C]' : 'text-[#8A8173]'}`}>
                    {passCheck.upper ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    <span>Uppercase letter (A-Z)</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${passCheck.lower ? 'text-[#1B4332] dark:text-[#E8A87C]' : 'text-[#8A8173]'}`}>
                    {passCheck.lower ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    <span>Lowercase letter (a-z)</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${passCheck.number ? 'text-[#1B4332] dark:text-[#E8A87C]' : 'text-[#8A8173]'}`}>
                    {passCheck.number ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    <span>Number (0-9)</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${passCheck.special ? 'text-[#1B4332] dark:text-[#E8A87C]' : 'text-[#8A8173]'}`}>
                    {passCheck.special ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    <span>Special char (@!#$%^&*)</span>
                  </div>
                </div>
              </div>
            )}

            <Input
              label="Confirm Password *"
              type="password"
              name="confirmPassword"
              placeholder="Re-enter your password"
              icon={Lock}
              value={formData.confirmPassword}
              onChange={handleChange}
              error={
                formData.confirmPassword && !isConfirmMatch
                  ? 'Passwords do not match'
                  : undefined
              }
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="md"
              icon={UserPlus}
              isLoading={isSubmitting}
              disabled={!isPasswordValid || !isConfirmMatch}
              className="w-full mt-2"
            >
              Create Account
            </Button>
          </form>

          <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF] text-center pt-4 border-t border-[#DED3C2] dark:border-[#3A362F]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#B85C3B] dark:text-[#E8A87C] hover:underline ml-1">
              Log In
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Register;
