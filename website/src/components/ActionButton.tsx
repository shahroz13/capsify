import React from 'react';

interface ActionButtonProps {
  href?: string;
  children: React.ReactNode;
  className?: string;
  external?: boolean;
  comingSoonLabel?: string;
}

export const ActionButton: React.FC<ActionButtonProps> = ({
  href,
  children,
  className = '',
  external = false,
  comingSoonLabel = 'Coming soon',
}) => {
  const trimmed = href?.trim() || '';
  if (!trimmed) {
    return (
      <button
        type="button"
        disabled
        aria-disabled="true"
        className={`cursor-not-allowed opacity-60 ${className}`}
      >
        {comingSoonLabel}
      </button>
    );
  }

  return (
    <a
      href={trimmed}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className={className}
    >
      {children}
    </a>
  );
};
