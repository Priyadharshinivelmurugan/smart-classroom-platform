import React from 'react';

export const LectioLogo = ({ light = false, size = 'md', showTagline = false, label = 'Smart Classroom Platform' }) => {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 38 : 32;
  const textSize =
    label.length > 12
      ? size === 'sm'
        ? 'text-[13px] leading-tight'
        : size === 'lg'
        ? 'text-xl leading-tight'
        : 'text-[16px] leading-tight'
      : size === 'sm'
      ? 'text-lg'
      : size === 'lg'
      ? 'text-2xl'
      : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          width="36"
          height="36"
          rx="9"
          fill={light ? '#FFFFFF' : '#0F1B33'}
        />
        <path
          d="M11 10.5H15.2V22.3H25V25.5H11V10.5Z"
          fill={light ? '#0F1B33' : '#FFFFFF'}
        />
        <rect x="20.2" y="10.5" width="4.8" height="4.8" rx="1.2" fill="#6D61D6" />
        <rect x="20.2" y="16.8" width="4.8" height="3.2" rx="1" fill="#A59BE8" />
      </svg>
      <div className="leading-tight min-w-0">
        <span
          className={`block font-display font-bold tracking-tight ${textSize} ${
            light ? 'text-white' : 'text-navy-900'
          }`}
        >
          {label}
        </span>
        {showTagline && (
          <span
            className={`block text-[10px] font-medium tracking-wider uppercase mt-0.5 ${
              light ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Classroom OS
          </span>
        )}
      </div>
    </div>
  );
};
