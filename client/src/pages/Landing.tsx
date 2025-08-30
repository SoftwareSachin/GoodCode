import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Code, Trophy, Users, Clock, Zap, Shield, Globe } from 'lucide-react';

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <header className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-primary to-accent rounded-lg flex items-center justify-center">
                <Code className="w-5 h-5 text-background" />
              </div>
              <span className="text-xl font-bold text-foreground">CodeArena</span>
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                onClick={() => window.location.href = '/api/login'}
                className="bg-primary text-primary-foreground hover:opacity-90"
                data-testid="button-signin"
              >
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <div className="space-y-8">
            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground">
                Compete in Live Coding
                <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent block">
                  Contests
                </span>
              </h1>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                Join thousands of developers in real-time coding challenges. Test your skills, climb the leaderboard, 
                and become a coding champion with our LeetCode-style platform powered by Judge0.
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                onClick={() => window.location.href = '/api/login'}
                className="bg-primary text-primary-foreground hover:opacity-90"
                data-testid="button-start-competing"
              >
                <Trophy className="w-5 h-5 mr-2" />
                Start Competing
              </Button>
              <Button size="lg" variant="outline">
                <Users className="w-5 h-5 mr-2" />
                Join Community
              </Button>
            </div>

            <div className="flex flex-wrap justify-center gap-8 pt-8">
              <div className="flex items-center space-x-2 text-muted-foreground">
                <Globe className="w-5 h-5 text-primary" />
                <span>60+ Programming Languages</span>
              </div>
              <div className="flex items-center space-x-2 text-muted-foreground">
                <Zap className="w-5 h-5 text-accent" />
                <span>Real-time Execution</span>
              </div>
              <div className="flex items-center space-x-2 text-muted-foreground">
                <Shield className="w-5 h-5 text-green-400" />
                <span>Secure Sandboxed Environment</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Why Choose CodeArena?
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Experience the future of competitive programming with our advanced platform
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="border-border">
              <CardHeader>
                <div className="w-12 h-12 bg-primary/20 rounded-lg flex items-center justify-center mb-4">
                  <Code className="w-6 h-6 text-primary" />
                </div>
                <CardTitle>Live Code Execution</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Powered by Judge0 API with support for 60+ programming languages. 
                  Run and test your code in real-time with instant feedback.
                </p>
              </CardContent>
            </Card>

            <Card className="border-border">
              <CardHeader>
                <div className="w-12 h-12 bg-accent/20 rounded-lg flex items-center justify-center mb-4">
                  <Trophy className="w-6 h-6 text-accent" />
                </div>
                <CardTitle>Real-time Contests</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Participate in live coding contests with dynamic leaderboards, 
                  timer countdowns, and instant scoring updates.
                </p>
              </CardContent>
            </Card>

            <Card className="border-border">
              <CardHeader>
                <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center mb-4">
                  <Users className="w-6 h-6 text-green-400" />
                </div>
                <CardTitle>Live Leaderboards</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Watch your rank change in real-time as you solve problems. 
                  Compete with developers from around the world.
                </p>
              </CardContent>
            </Card>

            <Card className="border-border">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-blue-400" />
                </div>
                <CardTitle>Secure Environment</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  All code execution happens in secure, isolated containers 
                  with time and memory limits for fair competition.
                </p>
              </CardContent>
            </Card>

            <Card className="border-border">
              <CardHeader>
                <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center mb-4">
                  <Zap className="w-6 h-6 text-purple-400" />
                </div>
                <CardTitle>Monaco Editor</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Professional code editor with syntax highlighting, 
                  auto-completion, and familiar VS Code experience.
                </p>
              </CardContent>
            </Card>

            <Card className="border-border">
              <CardHeader>
                <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center mb-4">
                  <Clock className="w-6 h-6 text-orange-400" />
                </div>
                <CardTitle>Problem Creation</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Create and share your own coding problems with test cases, 
                  time limits, and difficulty ratings.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div className="space-y-2">
              <div className="text-4xl font-bold text-primary">60+</div>
              <div className="text-muted-foreground">Programming Languages</div>
            </div>
            <div className="space-y-2">
              <div className="text-4xl font-bold text-accent">24/7</div>
              <div className="text-muted-foreground">Live Contests</div>
            </div>
            <div className="space-y-2">
              <div className="text-4xl font-bold text-green-400">∞</div>
              <div className="text-muted-foreground">Practice Problems</div>
            </div>
            <div className="space-y-2">
              <div className="text-4xl font-bold text-blue-400">&lt;2s</div>
              <div className="text-muted-foreground">Average Execution Time</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-primary/10 to-accent/10">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
            Ready to Start Competing?
          </h2>
          <p className="text-xl text-muted-foreground mb-8">
            Join the community of competitive programmers and test your skills today.
          </p>
          <Button 
            size="lg"
            onClick={() => window.location.href = '/api/login'}
            className="bg-primary text-primary-foreground hover:opacity-90"
            data-testid="button-join-now"
          >
            <Trophy className="w-5 h-5 mr-2" />
            Join Now - It's Free!
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <div className="w-6 h-6 bg-gradient-to-r from-primary to-accent rounded flex items-center justify-center">
              <Code className="w-4 h-4 text-background" />
            </div>
            <span className="text-lg font-bold text-foreground">CodeArena</span>
          </div>
          <p className="text-muted-foreground">
            Empowering developers worldwide through competitive programming
          </p>
          <div className="mt-6 flex justify-center space-x-6 text-sm text-muted-foreground">
            <span>Powered by Judge0</span>
            <span>•</span>
            <span>Built with React & Express</span>
            <span>•</span>
            <span>Real-time WebSocket Updates</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
