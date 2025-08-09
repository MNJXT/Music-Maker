
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { Check } from "lucide-react";
import { useLocation } from "wouter";

export default function UpgradePage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  const handleUpgrade = async () => {
    try {
      const response = await fetch("/api/me/upgrade", {
        method: "POST",
        credentials: "include",
      });
      
      if (response.ok) {
        // setUser({ ...user!, isPremium: true });
        navigate("/");
      }
    } catch (error) {
      console.error("Failed to upgrade:", error);
    }
  };

  return (
    <div className="container mx-auto py-10 px-4">
      <h1 className="text-3xl font-bold mb-8 text-center">Upgrade to Premium</h1>
      
      <div className="max-w-md mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl text-center">Premium Plan</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Check className="text-spotify-green" />
                <span>Ad-free music listening</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="text-spotify-green" />
                <span>High quality audio</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="text-spotify-green" />
                <span>Download to listen offline</span>
              </div>
              <div className="text-2xl font-bold text-center mt-6">
                $9.99/month
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button 
              onClick={handleUpgrade} 
              className="w-full bg-spotify-green hover:bg-spotify-green/90"
            >
              Get Premium
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
