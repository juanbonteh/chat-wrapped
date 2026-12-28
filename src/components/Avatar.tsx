interface AvatarProps {
  initials: string;
  color: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  ring?: boolean;
}

const SIZE_MAP = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-20 h-20 text-2xl',
};

export function Avatar({ initials, color, size = 'md', className = '', ring = false }: AvatarProps) {
  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-extrabold text-[#08070d] select-none ${SIZE_MAP[size]} ${ring ? 'ring-2 ring-white/80' : ''} ${className}`}
      style={{
        background: `linear-gradient(135deg, ${color}, #ffffff)`,
        boxShadow: `0 6px 20px -6px ${color}aa`,
      }}
    >
      {initials}
    </div>
  );
}
