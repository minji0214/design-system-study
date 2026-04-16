import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { type ComponentPropsWithoutRef } from 'react'
import { cn } from '@hk/utils'

const buttonVariants = cva(
  'inline-flex cursor-pointer items-center justify-center rounded font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-[--color-gray-900] text-[--color-white] hover:bg-[--color-gray-700]',
        secondary: 'border border-[--color-gray-900] text-[--color-gray-900] hover:bg-[--color-gray-100]',
        ghost: 'text-[--color-gray-700] hover:bg-[--color-gray-100]',
      },
      size: {
        sm: 'h-8 px-3 text-sm',
        md: 'h-10 px-4 text-base',
        lg: 'h-12 px-6 text-lg',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

export interface ButtonProps
  extends ComponentPropsWithoutRef<'button'>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = ({
  variant,
  size,
  className,
  asChild = false,
  type = 'button',
  ...props
}: ButtonProps) => {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      data-variant={variant ?? 'primary'}
      className={cn(buttonVariants({ variant, size }), className)}
      type={asChild ? undefined : type}
      {...props}
    />
  )
}
