import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/utils'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger'
  loading?: boolean
  icon?: ReactNode
}

const variants = {
  primary: 'border-ink bg-ink text-white hover:bg-[#30383B]',
  secondary: 'border-[#7C888A] bg-sheet text-ink hover:border-ink hover:bg-ground',
  danger: 'border-stop bg-stop text-white hover:bg-[#8F1815]',
}

export function Button({ variant = 'primary', loading, icon, className, children, type = 'button', onClick, ...props }: ButtonProps) {
  return (
    <button
      type={type}
      // not `disabled` while saving: that would throw away keyboard focus
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={loading ? (e) => e.preventDefault() : onClick}
      className={cn(
        'press inline-flex min-h-11 select-none items-center justify-center gap-2 whitespace-nowrap rounded border px-4 text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60',
        variants[variant],
        className
      )}
      {...props}
    >
      {loading ? <span className="h-4 w-4 motion-safe:animate-spin rounded-full border-2 border-current border-t-transparent" /> : icon}
      {children}
    </button>
  )
}
