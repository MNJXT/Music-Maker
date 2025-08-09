import { Link, useLocation } from "wouter";
import { Home, Search, Library, User } from "lucide-react";

export function MobileNavbar() {
  const [location] = useLocation();
  
  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 bg-black text-white z-50 h-16">
      <div className="grid grid-cols-4 h-full">
        <Link href="/" className={`flex flex-col items-center justify-center ${location === '/' ? 'text-white' : 'text-gray-400'}`}>
          <Home size={20} />
          <span className="text-xs mt-1">Home</span>
        </Link>
        <Link href="/search" className={`flex flex-col items-center justify-center ${location === '/search' ? 'text-white' : 'text-gray-400'}`}>
          <Search size={20} />
          <span className="text-xs mt-1">Search</span>
        </Link>
        <Link href="/library" className={`flex flex-col items-center justify-center ${location === '/library' ? 'text-white' : 'text-gray-400'}`}>
          <Library size={20} />
          <span className="text-xs mt-1">Library</span>
        </Link>
        <Link href="/profile" className={`flex flex-col items-center justify-center ${location === '/profile' ? 'text-white' : 'text-gray-400'}`}>
          <User size={20} />
          <span className="text-xs mt-1">Profile</span>
        </Link>
      </div>
    </div>
  );
}
