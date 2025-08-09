import { forwardRef } from "react";
import { Button, ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface SpotifyButtonProps extends ButtonProps {}

const ButtonSpotify = forwardRef<HTMLButtonElement, SpotifyButtonProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <Button
        ref={ref}
        className={cn(
          "bg-spotify-green hover:bg-spotify-green/90 text-black font-semibold rounded-full",
          className
        )}
        {...props}
      >
        {children}
      </Button>
    );
  }
);

ButtonSpotify.displayName = "ButtonSpotify";

export { ButtonSpotify };
