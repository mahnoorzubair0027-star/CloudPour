import React, { useState } from 'react';
import { Coffee } from 'lucide-react';

export function CloudPourLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Pastel cloud silhouette */}
      <path
        d="M17 44C11.477 44 7 39.523 7 34C7 29.156 10.444 25.115 15.021 24.198C16.697 17.758 22.544 13 29.5 13C36.85 13 42.952 18.305 44.247 25.299C45.091 25.104 45.97 25 46.875 25C52.467 25 57 29.477 57 35C57 40.523 52.467 45 46.875 45H17V44Z"
        fill="#F8C8DC"
        stroke="#C88A70"
        strokeWidth="2"
      />
      {/* Unicorn horn crest in rose gold */}
      <path d="M29.5 6L33.5 16H25.5L29.5 6Z" fill="#FFDCCB" stroke="#C88A70" strokeWidth="1.6" strokeLinejoin="round" />
      {/* Cup silhouette inside cloud */}
      <path
        d="M23 28H39L37 40C36.7 41.6 35.3 42.8 33.7 42.8H28.3C26.7 42.8 25.3 41.6 25 40L23 28Z"
        fill="#FFF9FC"
        stroke="#2A1824"
        strokeWidth="1.8"
      />
      <path d="M39 30.5H41.5C43 30.5 44 31.6 44 33C44 34.4 43 35.5 41.5 35.5H38.2" stroke="#2A1824" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M26 32.5C29 34 33 31.5 36 33" stroke="#E11D74" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function PourBotMascot({
  speaking = false,
  className = 'w-24 h-24',
}: {
  speaking?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${speaking ? 'animate-cloud-float' : ''}`}
      aria-label="PourBot Cute Robot Barista Mascot"
    >
      {/* Cloud halo */}
      <ellipse cx="60" cy="106" rx="34" ry="6" fill="#F8C8DC" fillOpacity="0.6" />
      {/* Unicorn-antenna */}
      <path d="M60 11L65 25H55L60 11Z" fill="#FFDCCB" stroke="#C88A70" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="60" cy="10" r="3" fill="#E11D74" />
      {/* Headphones / Ears */}
      <rect x="18" y="45" width="10" height="22" rx="5" fill="#DCCBFA" stroke="#2A1824" strokeWidth="2" />
      <rect x="92" y="45" width="10" height="22" rx="5" fill="#DCCBFA" stroke="#2A1824" strokeWidth="2" />
      {/* Robot head */}
      <rect x="26" y="25" width="68" height="52" rx="20" fill="#FFF9FC" stroke="#2A1824" strokeWidth="2.4" />
      {/* Visor face */}
      <rect x="34" y="34" width="52" height="33" rx="12" fill="#2A1824" />
      {/* Eyes */}
      <circle cx="48" cy="49" r="4.5" fill="#F8C8DC" />
      <circle cx="72" cy="49" r="4.5" fill="#F8C8DC" />
      <circle cx="49.5" cy="47.5" r="1.5" fill="#FFF9FC" />
      <circle cx="73.5" cy="47.5" r="1.5" fill="#FFF9FC" />
      {/* Rosy cheeks */}
      <ellipse cx="42" cy="57" rx="4" ry="2" fill="#E11D74" fillOpacity="0.8" />
      <ellipse cx="78" cy="57" rx="4" ry="2" fill="#E11D74" fillOpacity="0.8" />
      {/* Smile */}
      <path
        d={speaking ? 'M54 57C56 61 64 61 66 57' : 'M55 57C57 59.5 63 59.5 65 57'}
        stroke="#FFF9FC"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Body & Apron */}
      <rect x="37" y="79" width="46" height="24" rx="11" fill="#F8C8DC" stroke="#2A1824" strokeWidth="2.2" />
      <path d="M51 85H69L67 99H53L51 85Z" fill="#FFF9FC" stroke="#C88A70" strokeWidth="1.6" />
      <path d="M57 90C58.5 88.5 61.5 88.5 63 90C63 92.5 60 94.5 60 94.5C60 94.5 57 92.5 57 90Z" fill="#E11D74" />
    </svg>
  );
}

export function DrinkImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F8C8DC]/40 via-[#FFF9FC] to-[#DCCBFA]/40 text-[#2A1824]/70 p-4 text-center">
        <Coffee className="w-8 h-8 text-[#E11D74] mb-2" />
        <span className="text-xs font-medium">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
