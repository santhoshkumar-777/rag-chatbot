import React from 'react';
import { AIBuddyLogo } from './icons';

const RobotSVG: React.FC = () => (
    <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-64 h-64 md:w-80 md:h-80 drop-shadow-2xl">
        <defs>
            <linearGradient id="robot-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style={{stopColor: '#E5E7EB'}} />
                <stop offset="100%" style={{stopColor: '#F9FAFB'}} />
            </linearGradient>
            <linearGradient id="blue-glow" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style={{stopColor: '#3b82f6'}} />
                <stop offset="100%" style={{stopColor: '#60a5fa'}} />
            </linearGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3.5" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
        </defs>
        <g transform="translate(0, -10)">
            {/* Antenna */}
            <path d="M 100 35 Q 100 30, 105 30" stroke="#9ca3af" strokeWidth="2" fill="none" />
            <circle cx="105" cy="28" r="3" fill="#60a5fa" filter="url(#glow)"/>

            {/* Head */}
            <path d="M 60 50 C 60 40, 140 40, 140 50 L 140 90 C 140 105, 60 105, 60 90 Z" fill="url(#robot-gradient)" stroke="#4b5563" strokeWidth="1.5" />

            {/* Ear piece left */}
            <path d="M 60 60 C 50 60, 50 80, 60 80" fill="url(#blue-glow)" filter="url(#glow)" />
            <path d="M 55 65 C 52 65, 52 75, 55 75" fill="#f9fafb" />

            {/* Face */}
            <rect x="70" y="55" width="60" height="35" rx="5" fill="#111827" />
            {/* Eyes */}
            <circle cx="85" cy="72" r="6" fill="#f9fafb" />
            <circle cx="85" cy="72" r="3" fill="#1e293b" />
            <circle cx="115" cy="72" r="6" fill="#f9fafb" />
            <circle cx="115" cy="72" r="3" fill="#1e293b" />

            {/* Mouth */}
            <path d="M 90 85 Q 100 90, 110 85" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" />

            {/* Body */}
            <path d="M 70 105 C 65 110, 65 140, 70 145 L 130 145 C 135 140, 135 110, 130 105 Z" fill="url(#robot-gradient)" stroke="#4b5563" strokeWidth="1.5" />
            <rect x="85" y="115" width="30" height="10" rx="3" fill="#111827" />
            <circle cx="100" cy="110" r="4" fill="url(#blue-glow)" filter="url(#glow)" />

            {/* Left Arm */}
            <g transform="rotate(-15, 65, 115)">
                <rect x="55" y="105" width="20" height="30" rx="10" fill="url(#robot-gradient)" stroke="#4b5563" strokeWidth="1.5" />
                <rect x="50" y="130" width="30" height="15" rx="7" fill="url(#robot-gradient)" stroke="#4b5563" strokeWidth="1.5" />
            </g>

            {/* Right Arm waving */}
             <g transform="rotate(-45, 135, 115)">
                <rect x="125" y="105" width="20" height="30" rx="10" fill="url(#robot-gradient)" stroke="#4b5563" strokeWidth="1.5" />
                <rect x="120" y="130" width="30" height="15" rx="7" fill="url(#robot-gradient)" stroke="#4b5563" strokeWidth="1.5" />
            </g>

            {/* Legs */}
            <rect x="75" y="145" width="20" height="25" fill="#374151" />
            <rect x="105" y="145" width="20" height="25" fill="#374151" />
            <path d="M 70 170 C 60 170, 60 185, 80 185 L 90 185 C 100 185, 100 170, 90 170 Z" fill="url(#robot-gradient)" stroke="#4b5563" strokeWidth="1.5" />
            <path d="M 110 170 C 100 170, 100 185, 120 185 L 130 185 C 140 185, 140 170, 130 170 Z" fill="url(#robot-gradient)" stroke="#4b5563" strokeWidth="1.5" />
        </g>
    </svg>
);

const BackgroundWaves: React.FC = () => (
    <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
        <style>{`
            @keyframes wave-flow {
                0% { transform: translateX(0); }
                100% { transform: translateX(-50%); }
            }
            .wave-animation {
                animation: wave-flow 40s linear infinite;
            }
        `}</style>
        <svg className="absolute bottom-0 left-0 w-[200%] h-auto text-slate-900/10 wave-animation" viewBox="0 0 1440 320" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0,192L48,176C96,160,192,128,288,133.3C384,139,480,181,576,186.7C672,192,768,160,864,144C960,128,1056,128,1152,149.3C1248,171,1344,213,1392,234.7L1440,256L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z" stroke="currentColor" strokeWidth="2" fill="currentColor" />
        </svg>
    </div>
);

export const WelcomeView: React.FC<{ onGetStarted: () => void }> = ({ onGetStarted }) => {
  return (
    <div className="relative flex flex-col items-center justify-center h-screen bg-gradient-to-br from-[#1E1133] to-[#110E1A] text-white p-4 overflow-hidden">
        <BackgroundWaves />
        <div className="absolute top-5 left-5 p-2 bg-black/20 rounded-lg backdrop-blur-sm">
            <AIBuddyLogo className="w-10 h-10"/>
        </div>

        <div className="relative z-10 flex flex-col items-center text-center animate-fade-in-up">
            <style>{`
                @keyframes fade-in-up {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up { animation: fade-in-up 0.8s ease-out forwards; }
            `}</style>
            <div className="mb-4">
                <div className="px-4 py-1.5 bg-white/10 backdrop-blur-sm rounded-full border border-white/20">
                    <p className="text-sm font-medium text-purple-300">Personal AI Buddy</p>
                </div>
            </div>

            <div className="my-6">
                <RobotSVG />
            </div>
            
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
                How may I help you today!
            </h1>
            
            <button
                onClick={onGetStarted}
                className="mt-8 px-10 py-3 bg-white text-slate-900 font-semibold rounded-lg shadow-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-white transition-all duration-300 transform hover:scale-105"
            >
                Get Started
            </button>
        </div>
    </div>
  );
};