import { cva } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold cursor-pointer transition-[color,background-color,border-color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-navy",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-border bg-white text-navy hover:border-royal/40 hover:bg-accent/60",
        secondary: "bg-secondary text-secondary-foreground hover:bg-accent",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline active:scale-100",
        navy: "bg-navy text-navy-foreground hover:bg-navy-soft",
        bright: "bg-bright text-navy-foreground hover:bg-royal",
        "outline-light":
          "border border-navy-foreground/35 text-navy-foreground hover:bg-navy-foreground hover:text-navy",
      },
      size: {
        default: "h-11 min-h-11 px-4",
        sm: "h-10 min-h-10 rounded-md px-3.5 text-xs",
        lg: "h-11 min-h-11 rounded-md px-6 text-sm",
        icon: "h-11 w-11 min-h-11 min-w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);
