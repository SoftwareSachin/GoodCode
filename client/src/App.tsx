import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import ContestPage from "@/pages/ContestPage";
import ProblemPage from "@/pages/ProblemPage";
import AdminPanel from "@/pages/AdminPanel";
import CreateContest from "@/pages/CreateContest";
import BrowseContests from "@/pages/BrowseContests";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {isLoading || !isAuthenticated ? (
        <>
          <Route path="/" component={Landing} />
          <Route path="/contest/:id" component={Landing} />
          <Route path="/problem/:id" component={Landing} />
          <Route path="/admin" component={Landing} />
          <Route path="/create-contest" component={Landing} />
          <Route path="/contests" component={Landing} />
        </>
      ) : (
        <>
          <Route path="/" component={Dashboard} />
          <Route path="/contest/:id" component={ContestPage} />
          <Route path="/problem/:id" component={ProblemPage} />
          <Route path="/admin" component={AdminPanel} />
          <Route path="/create-contest" component={CreateContest} />
          <Route path="/contests" component={BrowseContests} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
