import React, { useState } from 'react';
import { AIBuddyLogo, PhoneIcon, LockIcon, EyeIcon, EyeOffIcon, ArrowLeftIcon, CheckIcon, KeyIcon, EmailIcon } from './icons';
import { PasswordStrengthIndicator, validatePassword } from './PasswordStrengthIndicator';
import { api } from '../services/apiService';
import type { User } from '../types';

const AuthContainer: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="relative flex flex-col items-center justify-center h-screen bg-gradient-to-br from-[#1E1133] to-[#110E1A] text-white p-4 overflow-hidden">
        <div className="absolute top-5 left-5 p-2 bg-black/20 rounded-lg backdrop-blur-sm">
            <AIBuddyLogo className="w-10 h-10"/>
        </div>
        <div className="relative z-10 w-full max-w-sm">
            {children}
        </div>
    </div>
);

const InputField: React.FC<{
    id: string;
    type: string;
    placeholder: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    icon: React.ReactNode;
    disabled?: boolean;
    children?: React.ReactNode;
}> = ({ id, type, placeholder, value, onChange, icon, disabled = false, children }) => (
    <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            {icon}
        </div>
        <input
            id={id}
            name={id}
            type={type}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className="w-full bg-slate-900/50 border border-slate-700 rounded-lg py-3 pl-10 pr-4 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none transition-all duration-300 shadow-inner placeholder-slate-500 disabled:opacity-50"
            autoComplete="off"
            disabled={disabled}
        />
        {children}
    </div>
);

export const LoginView: React.FC<{
    onLoginSuccess: (token: string, user: User) => void;
    onNavigateToSignUp: () => void;
    onNavigateToForgotPassword: () => void;
    successMessage?: string;
}> = ({ onLoginSuccess, onNavigateToSignUp, onNavigateToForgotPassword, successMessage }) => {
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const trimmedPhone = phone.trim();
        if (!trimmedPhone || !password) {
            setError('Please fill in all fields.');
            return;
        }

        setIsLoading(true);
        try {
            const { token, user } = await api.login(trimmedPhone, password);
            onLoginSuccess(token, user);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <AuthContainer>
            <div className="bg-slate-800/50 backdrop-blur-md p-8 rounded-2xl border border-slate-700/50 shadow-2xl">
                <div className="text-center mb-8">
                    <h2 className="text-3xl font-bold tracking-tight">Welcome Back!</h2>
                    <p className="text-slate-400 mt-2 text-sm">Log in to your AI Buddy.</p>
                </div>
                
                {successMessage && (
                    <div className="bg-green-500/20 border border-green-500/50 text-green-300 text-sm rounded-lg p-3 mb-4 flex items-center gap-2">
                        <CheckIcon className="w-5 h-5"/>
                        <span>{successMessage}</span>
                    </div>
                )}
                {error && <p className="bg-red-500/20 text-red-300 text-sm rounded-lg p-3 mb-4">{error}</p>}

                <form onSubmit={handleLogin} className="space-y-4">
                    <InputField
                        id="phone" type="tel" placeholder="Phone Number"
                        value={phone} onChange={(e) => setPhone(e.target.value)}
                        icon={<PhoneIcon className="w-5 h-5" />}
                        disabled={isLoading}
                    />
                    <div>
                        <InputField
                            id="password" type={showPassword ? 'text' : 'password'} placeholder="Password"
                            value={password} onChange={(e) => setPassword(e.target.value)}
                            icon={<LockIcon className="w-5 h-5" />}
                            disabled={isLoading}
                        >
                            <button
                                type="button" onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200"
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? <EyeOffIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                            </button>
                        </InputField>
                         <div className="text-right pt-2">
                            <button
                                type="button" onClick={onNavigateToForgotPassword}
                                className="text-xs font-semibold text-cyan-400 hover:underline focus:outline-none"
                                disabled={isLoading}
                            >
                                Forgot Password?
                            </button>
                        </div>
                    </div>

                    <button type="submit" className="w-full mt-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-lg shadow-lg hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-white transition-transform duration-300 disabled:opacity-70 disabled:scale-100" disabled={isLoading}>
                        {isLoading ? 'Logging in...' : 'Login'}
                    </button>
                </form>

                <p className="text-center text-sm text-slate-400 mt-6">
                    Don't have an account?{' '}
                    <button onClick={onNavigateToSignUp} className="font-semibold text-cyan-400 hover:underline" disabled={isLoading}>
                        Sign Up
                    </button>
                </p>
            </div>
        </AuthContainer>
    );
};


export const SignUpView: React.FC<{
    onSignUpSuccess: () => void;
    onNavigateToLogin: () => void;
}> = ({ onSignUpSuccess, onNavigateToLogin }) => {
    const [step, setStep] = useState<'details' | 'password'>('details');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleDetailsSubmit = async () => {
        setError('');
        const trimmedPhone = phone.trim();
        const phoneRegex = /^\d{10,15}$/; 
        if (!phoneRegex.test(trimmedPhone)) {
            return setError('Please enter a valid phone number.');
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return setError('Please enter a valid email address.');
        }

        setIsLoading(true);
        try {
            // We can pre-validate if the user exists in a real API
            // For now, we simulate this check in the register function
            setStep('password');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleCreateAccount = async () => {
        setError('');
        const passwordError = validatePassword(password);
        if (passwordError) return setError(passwordError);
        if (password !== confirmPassword) return setError('Passwords do not match.');

        setIsLoading(true);
        try {
            await api.register(phone.trim(), email.trim(), password);
            onSignUpSuccess();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not create your account.');
            // If the error is user-exists, navigate back to the details step
            if (err instanceof Error && (err.message.includes('phone') || err.message.includes('email'))) {
                setStep('details');
            }
        } finally {
            setIsLoading(false);
        }
    };
    
    const renderStep = () => {
        switch (step) {
            case 'details':
                return (
                    <>
                        <InputField
                            id="phone" type="tel" placeholder="Phone Number"
                            value={phone} onChange={(e) => setPhone(e.target.value)}
                            icon={<PhoneIcon className="w-5 h-5" />}
                            disabled={isLoading}
                        />
                         <InputField
                            id="email" type="email" placeholder="Email Address"
                            value={email} onChange={(e) => setEmail(e.target.value)}
                            icon={<EmailIcon className="w-5 h-5" />}
                            disabled={isLoading}
                        />
                        <button onClick={handleDetailsSubmit} className="w-full mt-6 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-lg shadow-lg hover:scale-105 transition-transform disabled:opacity-70 disabled:scale-100" disabled={isLoading}>
                            {isLoading ? 'Verifying...' : 'Continue'}
                        </button>
                    </>
                );
            case 'password':
                return (
                    <>
                        <p className="text-center text-sm text-slate-300 mb-4">Create a secure password for your account.</p>
                        <div>
                            <InputField
                                id="password" type="password" placeholder="Create Password"
                                value={password} onChange={(e) => setPassword(e.target.value)}
                                icon={<LockIcon className="w-5 h-5" />}
                                disabled={isLoading}
                            />
                            <PasswordStrengthIndicator password={password} />
                        </div>
                        <div className="mt-4">
                         <InputField
                            id="confirmPassword" type="password" placeholder="Confirm Password"
                            value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                            icon={<LockIcon className="w-5 h-5" />}
                            disabled={isLoading}
                        />
                        </div>
                        <button onClick={handleCreateAccount} className="w-full mt-6 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-lg shadow-lg hover:scale-105 transition-transform disabled:opacity-70 disabled:scale-100" disabled={isLoading}>
                            {isLoading ? 'Creating Account...' : 'Create Account'}
                        </button>
                    </>
                );
        }
    };

    return (
        <AuthContainer>
            <div className="bg-slate-800/50 backdrop-blur-md p-8 rounded-2xl border border-slate-700/50 shadow-2xl">
                <button onClick={step === 'details' ? onNavigateToLogin : () => setStep('details')} className="flex items-center gap-2 text-sm text-slate-300 hover:text-white transition-colors mb-6 font-medium" disabled={isLoading}>
                    <ArrowLeftIcon className="w-5 h-5"/>
                    Back
                </button>
                <div className="mb-8">
                    <h2 className="text-3xl font-bold tracking-tight">Create Account</h2>
                    <p className="text-slate-400 mt-2 text-sm">Join the future of AI.</p>
                </div>
                {error && <p className="bg-red-500/20 text-red-300 text-sm rounded-lg p-3 mb-4">{error}</p>}
                <div className="space-y-4">
                    {renderStep()}
                </div>
            </div>
        </AuthContainer>
    );
};

export const ForgotPasswordView: React.FC<{
    onNavigateToLogin: (message: string) => void;
}> = ({ onNavigateToLogin }) => {
    const [step, setStep] = useState<'identify' | 'reset'>('identify');
    const [email, setEmail] = useState('');
    const [secretKey, setSecretKey] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [userPhone, setUserPhone] = useState<string | null>(null);

    const handleIdentifySubmit = async () => {
        setError('');
        if (!email || !secretKey) {
            return setError('Please enter both your email and secret key.');
        }
        setIsLoading(true);
        try {
            const { phone } = await api.forgotPassword(email, secretKey);
            setUserPhone(phone);
            setStep('reset');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleResetPassword = async () => {
        setError('');
        if (!userPhone) {
            return setError('An unexpected error occurred. Please start over.');
        }
        const passwordError = validatePassword(password);
        if (passwordError) return setError(passwordError);
        if (password !== confirmPassword) return setError('Passwords do not match.');

        setIsLoading(true);
        try {
            await api.resetPassword(userPhone, password);
            onNavigateToLogin('Password reset successfully! Please log in.');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not reset password.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AuthContainer>
            <div className="bg-slate-800/50 backdrop-blur-md p-8 rounded-2xl border border-slate-700/50 shadow-2xl">
                <button onClick={() => step === 'identify' ? onNavigateToLogin('') : setStep('identify')} className="absolute top-4 left-4 flex items-center gap-1 text-sm text-slate-400 hover:text-white transition-colors" disabled={isLoading}>
                    <ArrowLeftIcon className="w-4 h-4"/>
                    Back
                </button>

                <div className="text-center mb-8">
                    <h2 className="text-3xl font-bold tracking-tight">Reset Password</h2>
                </div>

                {error && <p className="bg-red-500/20 text-red-300 text-sm rounded-lg p-3 mb-4">{error}</p>}

                {step === 'identify' && (
                    <div className="space-y-4">
                        <p className="text-center text-sm text-slate-300">Enter your email and secret key to reset your password.</p>
                        <InputField
                            id="email" type="email" placeholder="Email Address"
                            value={email} onChange={(e) => setEmail(e.target.value)}
                            icon={<EmailIcon className="w-5 h-5" />}
                            disabled={isLoading}
                        />
                         <InputField
                            id="secretKey" type="text" placeholder="Secret Key"
                            value={secretKey} onChange={(e) => setSecretKey(e.target.value)}
                            icon={<KeyIcon className="w-5 h-5" />}
                            disabled={isLoading}
                        />
                        <button onClick={handleIdentifySubmit} className="w-full mt-6 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-lg shadow-lg hover:scale-105 transition-transform disabled:opacity-70 disabled:scale-100" disabled={isLoading}>
                            {isLoading ? 'Verifying...' : 'Verify'}
                        </button>
                    </div>
                )}

                {step === 'reset' && (
                    <div className="space-y-4">
                         <p className="text-center text-sm text-slate-300">Create a new password for your account.</p>
                        <div>
                            <InputField
                                id="password" type="password" placeholder="New Password"
                                value={password} onChange={(e) => setPassword(e.target.value)}
                                icon={<LockIcon className="w-5 h-5" />}
                                disabled={isLoading}
                            />
                            <PasswordStrengthIndicator password={password} />
                        </div>
                        <InputField
                            id="confirmPassword" type="password" placeholder="Confirm New Password"
                            value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                            icon={<LockIcon className="w-5 h-5" />}
                            disabled={isLoading}
                        />
                        <button onClick={handleResetPassword} className="w-full mt-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-lg shadow-lg hover:scale-105 transition-transform disabled:opacity-70 disabled:scale-100" disabled={isLoading}>
                            {isLoading ? 'Resetting...' : 'Reset Password'}
                        </button>
                    </div>
                )}
            </div>
        </AuthContainer>
    );
};