import React, { useState, useRef } from 'react';
import type { User } from '../types';
import { ArrowLeftIcon, CopyIcon, CheckIcon, PhoneIcon, EmailIcon, KeyIcon, UploadIcon, TrashIcon } from './icons';

interface SettingsViewProps {
  user: User | null;
  onBack: () => void;
  onUpdateProfilePicture: (picture?: string) => Promise<void>;
}

const InfoRow: React.FC<{ label: string; value: string; icon: React.ReactNode; canCopy?: boolean }> = ({ label, value, icon, canCopy }) => {
    const [isCopied, setIsCopied] = useState(false);

    const handleCopy = () => {
        if (isCopied) return;
        navigator.clipboard.writeText(value).then(() => {
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        }).catch(err => {
            console.error('Failed to copy text: ', err);
        });
    };

    return (
        <div>
            <label className="text-sm font-medium text-slate-400">{label}</label>
            <div className="mt-1 relative flex items-center">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    {icon}
                </div>
                <p className="w-full bg-slate-900/70 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 text-sm text-slate-200">
                    {value}
                </p>
                {canCopy && (
                     <button
                        onClick={handleCopy}
                        className="absolute right-2 p-1.5 rounded-md text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors"
                        aria-label={isCopied ? "Copied!" : "Copy to clipboard"}
                        title={isCopied ? "Copied!" : "Copy to clipboard"}
                    >
                        {isCopied ? <CheckIcon className="w-4 h-4 text-green-400" /> : <CopyIcon className="w-4 h-4" />}
                    </button>
                )}
            </div>
        </div>
    );
}

const PlaceholderAvatar: React.FC<{ email: string }> = ({ email }) => {
    const getInitials = (email: string): string => {
        if (!email) return '??';
        const namePart = email.split('@')[0];
        const initials = namePart.split(/[._-]/).map(p => p[0]).join('').slice(0, 2).toUpperCase();
        return initials || namePart.slice(0, 2).toUpperCase();
    }
    
    const colors = ['bg-violet-500', 'bg-green-500', 'bg-cyan-500', 'bg-fuchsia-500', 'bg-blue-500', 'bg-rose-500', 'bg-teal-500'];
    const charCodeSum = email.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const colorClass = colors[charCodeSum % colors.length];

    return (
        <div className={`w-24 h-24 rounded-full flex items-center justify-center text-white ${colorClass}`}>
            <span className="text-3xl font-semibold tracking-wider">{getInitials(email)}</span>
        </div>
    );
};


export const SettingsView: React.FC<SettingsViewProps> = ({ user, onBack, onUpdateProfilePicture }) => {
    const [error, setError] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setError(null);
        const file = event.target.files?.[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) { // 2MB limit
            setError('File size must be less than 2MB.');
            return;
        }
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            setError('Please select a valid image file (JPEG, PNG, WEBP).');
            return;
        }

        const reader = new FileReader();
        reader.onloadstart = () => setIsUploading(true);
        reader.onloadend = async () => {
            if (typeof reader.result === 'string') {
                try {
                    await onUpdateProfilePicture(reader.result);
                } catch (apiError) {
                    setError(apiError instanceof Error ? apiError.message : 'Upload failed.');
                }
            } else {
                setError('Failed to read the image file.');
            }
            setIsUploading(false);
        };
        reader.onerror = () => {
            setError('An error occurred while reading the file.');
            setIsUploading(false);
        };
        reader.readAsDataURL(file);
        event.target.value = ''; // Reset for re-uploading the same file
    };

    const handleRemovePicture = async () => {
        setError(null);
        setIsUploading(true);
        try {
            await onUpdateProfilePicture(undefined);
        } catch (apiError) {
             setError(apiError instanceof Error ? apiError.message : 'Failed to remove picture.');
        } finally {
            setIsUploading(false);
        }
    };

    if (!user) {
        return (
            <div className="flex flex-col h-full bg-slate-800/60 rounded-lg p-6 justify-center items-center text-center border border-slate-700/50 shadow-2xl">
                <h2 className="text-xl font-semibold text-slate-200">User Not Found</h2>
                <p className="text-slate-400 mt-2">Could not load user data. Please try logging in again.</p>
                 <button
                    onClick={onBack}
                    className="mt-4 flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-600 text-white font-semibold hover:bg-slate-500 transition-colors"
                >
                    <ArrowLeftIcon className="w-5 h-5" />
                    Go Back
                </button>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-slate-800/60 rounded-lg overflow-hidden border border-slate-700/50 shadow-2xl">
            <div className="flex items-center justify-between p-3 border-b border-slate-700/50 bg-slate-800/80">
                <h2 className="text-base font-semibold text-slate-200">Account Settings</h2>
                 <button
                    onClick={onBack}
                    className="p-2 rounded-md text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors"
                    title="Back to chat"
                >
                    <ArrowLeftIcon className="w-5 h-5" />
                </button>
            </div>
            <div className="flex-1 overflow-y-auto">
                <div className="flex flex-col items-center gap-4 p-6 border-b border-slate-700/50 bg-slate-800/50">
                    <div className="relative">
                        {user.profilePicture ? (
                            <img src={user.profilePicture} alt="Profile" className="w-24 h-24 rounded-full object-cover shadow-lg" />
                        ) : (
                            <PlaceholderAvatar email={user.email} />
                        )}
                        {isUploading && (
                            <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center">
                                <div className="w-8 h-8 border-2 border-slate-400 border-t-white rounded-full animate-spin"></div>
                            </div>
                        )}
                    </div>
                    <div className="flex gap-4 mt-2">
                         <button
                            onClick={() => fileInputRef.current?.click()}
                            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-600 text-white text-sm font-semibold hover:bg-slate-500 transition-colors disabled:opacity-50"
                            disabled={isUploading}
                        >
                            <UploadIcon className="w-4 h-4" />
                            {user.profilePicture ? 'Change' : 'Upload'}
                        </button>
                        {user.profilePicture && (
                            <button
                                onClick={handleRemovePicture}
                                className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-700 text-slate-300 text-sm font-semibold hover:bg-red-600/50 hover:text-white transition-colors disabled:opacity-50"
                                disabled={isUploading}
                            >
                                <TrashIcon className="w-4 h-4" />
                                Remove
                            </button>
                        )}
                    </div>
                    {error && <p className="text-sm text-red-400 mt-2">{error}</p>}
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept="image/png, image/jpeg, image/webp"
                        disabled={isUploading}
                    />
                </div>

                <div className="p-4 sm:p-6 space-y-6">
                    <InfoRow label="Phone Number" value={user.phone} icon={<PhoneIcon className="w-5 h-5"/>} />
                    <InfoRow label="Email Address" value={user.email} icon={<EmailIcon className="w-5 h-5"/>} />
                    <InfoRow label="Secret Key (for password recovery)" value={user.secretKey} icon={<KeyIcon className="w-5 h-5"/>} canCopy />
                    <div>
                        <p className="text-xs text-slate-500 mt-2">
                            Your secret key is used to recover your account if you forget your password. Keep it safe and do not share it.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};