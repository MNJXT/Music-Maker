import { ChevronLeft, ChevronRight, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useLocation } from 'wouter';

interface TopBarProps {
  showBackButton?: boolean;
}

export function TopBar({ showBackButton = false }: TopBarProps) {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  const handleProfileClick = () => {
    navigate('/profile');
  };

  return (
    <div className="bg-transparent px-8 py-4 flex items-center justify-between sticky top-0 z-10 backdrop-blur-md bg-black bg-opacity-20">
      {showBackButton && (
        <div className="flex gap-2">
          <button className="bg-black bg-opacity-70 rounded-full h-8 w-8 flex items-center justify-center">
            <ChevronLeft className="text-white" size={20} />
          </button>
          <button className="bg-black bg-opacity-70 rounded-full h-8 w-8 flex items-center justify-center">
            <ChevronRight className="text-white" size={20} />
          </button>
        </div>
      )}

      <div className="flex items-center gap-2 ml-auto">
        {user?.isPremium ? (
          <Button 
            variant="default" 
            className="bg-white text-black hover:bg-gray-200 rounded-full py-1.5 px-4 text-sm font-semibold"
          >
            Premium
          </Button>
        ) : (
          <Button 
            variant="default" 
            className="bg-white text-black hover:bg-gray-200 rounded-full py-1.5 px-4 text-sm font-semibold"
            onClick={() => navigate('/upgrade')}
          >
            Upgrade
          </Button>
        )}

        <div className="relative">
          <Button
            variant="ghost"
            onClick={handleProfileClick}
            className="bg-black rounded-full flex items-center justify-center h-8 w-8 p-0"
          >
            <User className="text-white" size={16} />
          </Button>
          <div className="absolute -top-1 -right-1 h-3 w-3 bg-spotify-green rounded-full border-2 border-black" />
        </div>
      </div>
    </div>
  );
}
