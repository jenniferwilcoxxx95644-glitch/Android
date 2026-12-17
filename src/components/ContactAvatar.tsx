import { useState } from 'react';

interface ContactAvatarProps {
  name: string;
  initials: string;
  avatarUrl?: string;
  accentTone?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
};

export function ContactAvatar({
  name,
  initials,
  avatarUrl,
  accentTone = 'bg-slate-800 text-white',
  size = 'md',
}: ContactAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={`${name} profile portrait`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover shrink-0 border border-slate-200 bg-slate-100`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${SIZE_CLASSES[size]} ${accentTone} rounded-full flex items-center justify-center font-display font-semibold tracking-tight shrink-0`}
    >
      {initials}
    </div>
  );
}
