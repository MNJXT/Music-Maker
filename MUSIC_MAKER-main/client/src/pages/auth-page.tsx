import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SpotifyLogo } from "@/assets/logo";
import { ButtonSpotify } from "@/components/ui/button-spotify";

const loginSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
});

const registerSchema = z.object({
  firstName: z.string().min(1, { message: "First name is required" }),
  lastName: z.string().min(1, { message: "Last name is required" }),
  email: z.string().email({ message: "Please enter a valid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  confirmPassword: z.string(),
  dob: z.string().optional(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type LoginFormValues = z.infer<typeof loginSchema>;
type RegisterFormValues = z.infer<typeof registerSchema>;

export default function AuthPage() {
  const [activeTab, setActiveTab] = useState("login");
  const [, navigate] = useLocation();
  
  // Use try-catch to handle the case where AuthProvider might not be mounted yet
  let authContext;
  try {
    authContext = useAuth();
  } catch (error) {
    // If we're not within an AuthProvider, render login form without context
    // The actual authentication will happen once the form is submitted
    return (
      <div className="min-h-screen bg-gradient-to-b from-spotify-black to-spotify-dark flex justify-center items-center p-4">
        <div className="w-full max-w-md mx-auto text-center text-white">
          <SpotifyLogo className="h-14 mx-auto mb-8" />
          <h2 className="text-2xl font-bold mb-4">Loading authentication...</h2>
          <p>Please wait while we set up your login.</p>
        </div>
      </div>
    );
  }
  
  const { user, loginMutation, registerMutation } = authContext;

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate("/");
    }
  }, [user, navigate]);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
      dob: "",
    },
  });

  function onLoginSubmit(data: LoginFormValues) {
    console.log('Login attempt with:', data);
    loginMutation.mutate(data);
  }

  function onRegisterSubmit(data: RegisterFormValues) {
    registerMutation.mutate(data);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-spotify-black to-spotify-dark flex justify-center items-center p-4">
      <div className="w-full max-w-6xl mx-auto flex flex-col md:flex-row gap-10">
        <div className="w-full md:w-1/2 flex flex-col justify-center">
          <div className="mb-8 flex justify-center md:justify-start">
            <SpotifyLogo className="h-14 text-white" />
          </div>
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full max-w-md mx-auto md:mx-0">
            <TabsList className="grid grid-cols-2 mb-6 ">
              <TabsTrigger value="login">Log In</TabsTrigger>
              <TabsTrigger value="register">Sign Up</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
              <Card className="border-none bg-[#121212] text-white">
                <CardHeader>
                  <CardTitle className="text-xl">Welcome back</CardTitle>
                  <CardDescription className="text-gray-400">
                    Login to continue to Spotify
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...loginForm}>
                    <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                      <FormField
                        control={loginForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                placeholder="your.email@example.com"
                                className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={loginForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Password</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="password"
                                placeholder="Password"
                                className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <ButtonSpotify 
                        type="submit" 
                        className="w-full mt-6 bg-[#1DB954] text-black hover:opacity-90"
                        size="lg"
                        disabled={loginMutation.isPending}
                      >
                        {loginMutation.isPending ? "Logging in..." : "Log In"}
                      </ButtonSpotify>

                    </form>
                  </Form>
                </CardContent>
                <CardFooter className="flex justify-center border-t border-[#282828] pt-6">
                  <p className="text-gray-400 text-sm">
                    Don't have an account?{" "}
                    <button
                      className="text-white hover:underline"
                      onClick={() => setActiveTab("register")}
                    >
                      Sign up
                    </button>
                  </p>
                </CardFooter>
              </Card>
            </TabsContent>
            
            <TabsContent value="register">
              <Card className="border-none bg-[#121212] text-white">
                <CardHeader>
                  <CardTitle className="text-xl">Create account</CardTitle>
                  <CardDescription className="text-gray-400">
                    Sign up for free to start listening
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...registerForm}>
                    <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={registerForm.control}
                          name="firstName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>First name</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  placeholder="First name"
                                  className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={registerForm.control}
                          name="lastName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Last name</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  placeholder="Last name"
                                  className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={registerForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                placeholder="your.email@example.com"
                                className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Password</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="password"
                                placeholder="Password"
                                className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="confirmPassword"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Confirm password</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="password"
                                placeholder="Confirm password"
                                className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="dob"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Date of birth</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="date"
                                className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <ButtonSpotify 
                        type="submit" 
                        className="w-full mt-6 bg-[#1DB954] text-black hover:opacity-90"
                        size="lg"
                        disabled={registerMutation.isPending}
                      >
                        {registerMutation.isPending ? "Signing up..." : "Sign Up"}
                      </ButtonSpotify>
                    </form>
                  </Form>
                </CardContent>
                <CardFooter className="flex justify-center border-t border-[#282828] pt-6">
                  <p className="text-gray-400 text-sm">
                    Already have an account?{" "}
                    <button
                      className="text-white hover:underline"
                      onClick={() => setActiveTab("login")}
                    >
                      Log in
                    </button>
                  </p>
                </CardFooter>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
        
        <div className="w-full md:w-1/2 hidden md:flex flex-col justify-center text-white">
          <div className="bg-spotify-dark p-10 rounded-lg">
            <h1 className="text-5xl font-bold mb-6">Listen without limits</h1>
            <p className="text-xl mb-8">
              Stream music, create playlists, and discover new artists
            </p>
            <ul className="space-y-4 mb-8">
              <li className="flex items-center gap-3">
                <div className="bg-spotify-green rounded-full p-1">
                  <svg className="h-5 w-5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span>Ad-free music listening</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="bg-spotify-green rounded-full p-1">
                  <svg className="h-5 w-5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span>Download to listen offline</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="bg-spotify-green rounded-full p-1">
                  <svg className="h-5 w-5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span>Unlimited skips</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="bg-spotify-green rounded-full p-1">
                  <svg className="h-5 w-5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span>High quality audio</span>
              </li>
            </ul>
            <div className="bg-[#282828] p-6 rounded-lg border border-[#333333]">
              <p className="text-lg font-semibold mb-2">Ready to start listening?</p>
              <p className="text-gray-400 mb-4">
                Sign up for free or upgrade to Premium for the best experience.
              </p>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
