import React from 'react';

interface CharcoalStudRowProps {
  count?: number;
  align?: 'start' | 'center' | 'between';
  className?: string;
}

export const CharcoalStudRow: React.FC<CharcoalStudRowProps> = ({
  count = 6,
  align = 'start',
  className = '',
}) => {
  const justify =
    align === 'center'
      ? 'justify-center'
      : align === 'between'
        ? 'justify-between'
        : 'justify-start';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex items-end gap-3 px-3 -mt-[6px] mb-[1px] ${justify} ${className}`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <span
          key={idx}
          className="block w-[16px] h-[5px] rounded-t-[2px] border border-b-0 border-[#434650] bg-gradient-to-b from-[#363840] to-[#23252a] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
        />
      ))}
    </div>
  );
};
