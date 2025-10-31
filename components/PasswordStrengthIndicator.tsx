import React from 'react';

type Strength = {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too weak' | 'Weak' | 'Medium' | 'Strong' | 'Very Strong';
  color: string;
};

export const calculatePasswordStrength = (password: string): Strength => {
  if (password.length === 0) {
      return { score: 0, label: 'Too weak', color: 'bg-slate-700' };
  }
  if (password.length < 8) {
      return { score: 0, label: 'Too weak', color: 'bg-red-500' };
  }
  
  let score = 0;
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  switch (score) {
    case 1: return { score: 1, label: 'Weak', color: 'bg-red-500' };
    case 2: return { score: 2, label: 'Medium', color: 'bg-yellow-500' };
    case 3: return { score: 3, label: 'Strong', color: 'bg-cyan-500' };
    case 4: return { score: 4, label: 'Very Strong', color: 'bg-green-500' };
    default: return { score: 0, label: 'Too weak', color: 'bg-red-500' };
  }
};

export const validatePassword = (password: string): string => {
    if (password.length < 8) return 'Password must be at least 8 characters long.';

    const checks = {
        'a lowercase letter': /[a-z]/.test(password),
        'an uppercase letter': /[A-Z]/.test(password),
        'a number': /\d/.test(password),
        'a special character': /[^a-zA-Z0-9]/.test(password),
    };

    const missing = Object.entries(checks)
        .filter(([, passed]) => !passed)
        .map(([requirement]) => requirement);
    
    if (missing.length > 0) {
        return `Password must contain at least ${missing.join(', ')}.`;
    }

    return '';
};


export const PasswordStrengthIndicator: React.FC<{ password?: string }> = ({ password = '' }) => {
  const { score, label, color } = calculatePasswordStrength(password);

  if (!password) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 mt-2">
      <div className="w-full bg-slate-700 rounded-full h-1.5">
        <div
          className={`h-1.5 rounded-full ${color} transition-all duration-300`}
          style={{ width: `${(score / 4) * 100}%` }}
        ></div>
      </div>
      <span className="text-xs font-medium text-slate-400 w-24 text-right">{label}</span>
    </div>
  );
};