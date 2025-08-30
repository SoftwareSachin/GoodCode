import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { judge0Service } from "./services/judge0";
import { initializeWebSocket, getWebSocketService } from "./services/websocket";
import { insertContestSchema, insertProblemSchema, insertTestCaseSchema, insertSubmissionSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Contest routes
  app.get('/api/contests', async (req, res) => {
    try {
      const contests = await storage.getActiveContests();
      res.json(contests);
    } catch (error) {
      console.error("Error fetching contests:", error);
      res.status(500).json({ message: "Failed to fetch contests" });
    }
  });

  app.get('/api/contests/:id', async (req, res) => {
    try {
      const contestId = parseInt(req.params.id);
      const contest = await storage.getContest(contestId);
      
      if (!contest) {
        return res.status(404).json({ message: "Contest not found" });
      }
      
      res.json(contest);
    } catch (error) {
      console.error("Error fetching contest:", error);
      res.status(500).json({ message: "Failed to fetch contest" });
    }
  });

  app.post('/api/contests', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contestData = insertContestSchema.parse({
        ...req.body,
        createdBy: userId,
      });
      
      const contest = await storage.createContest(contestData);
      res.status(201).json(contest);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid contest data", errors: error.errors });
      }
      console.error("Error creating contest:", error);
      res.status(500).json({ message: "Failed to create contest" });
    }
  });

  app.post('/api/contests/:id/join', isAuthenticated, async (req: any, res) => {
    try {
      const contestId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      const participant = await storage.joinContest(contestId, userId);
      res.json(participant);
    } catch (error) {
      console.error("Error joining contest:", error);
      res.status(500).json({ message: "Failed to join contest" });
    }
  });

  app.get('/api/contests/:id/leaderboard', async (req, res) => {
    try {
      const contestId = parseInt(req.params.id);
      const limit = parseInt(req.query.limit as string) || 50;
      
      const leaderboard = await storage.getContestLeaderboard(contestId, limit);
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  // Problem routes
  app.get('/api/contests/:id/problems', async (req, res) => {
    try {
      const contestId = parseInt(req.params.id);
      const problems = await storage.getContestProblems(contestId);
      res.json(problems);
    } catch (error) {
      console.error("Error fetching problems:", error);
      res.status(500).json({ message: "Failed to fetch problems" });
    }
  });

  app.get('/api/problems/:id', async (req, res) => {
    try {
      const problemId = parseInt(req.params.id);
      const problem = await storage.getProblem(problemId);
      
      if (!problem) {
        return res.status(404).json({ message: "Problem not found" });
      }
      
      res.json(problem);
    } catch (error) {
      console.error("Error fetching problem:", error);
      res.status(500).json({ message: "Failed to fetch problem" });
    }
  });

  app.post('/api/problems', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const problemData = insertProblemSchema.parse({
        ...req.body,
        createdBy: userId,
      });
      
      const problem = await storage.createProblem(problemData);
      res.status(201).json(problem);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid problem data", errors: error.errors });
      }
      console.error("Error creating problem:", error);
      res.status(500).json({ message: "Failed to create problem" });
    }
  });

  app.get('/api/problems/:id/testcases', async (req, res) => {
    try {
      const problemId = parseInt(req.params.id);
      const showAll = req.query.all === 'true';
      
      const testCases = showAll 
        ? await storage.getTestCases(problemId)
        : await storage.getPublicTestCases(problemId);
      
      res.json(testCases);
    } catch (error) {
      console.error("Error fetching test cases:", error);
      res.status(500).json({ message: "Failed to fetch test cases" });
    }
  });

  app.post('/api/problems/:id/testcases', isAuthenticated, async (req: any, res) => {
    try {
      const problemId = parseInt(req.params.id);
      const testCaseData = insertTestCaseSchema.parse({
        ...req.body,
        problemId,
      });
      
      const testCase = await storage.createTestCase(testCaseData);
      res.status(201).json(testCase);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid test case data", errors: error.errors });
      }
      console.error("Error creating test case:", error);
      res.status(500).json({ message: "Failed to create test case" });
    }
  });

  // Submission routes
  app.post('/api/submit', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const submissionData = insertSubmissionSchema.parse({
        ...req.body,
        userId,
      });
      
      // Create submission record
      const submission = await storage.createSubmission(submissionData);
      
      // Execute code asynchronously
      executeSubmissionAsync(submission.id);
      
      res.status(201).json({ submissionId: submission.id });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid submission data", errors: error.errors });
      }
      console.error("Error creating submission:", error);
      res.status(500).json({ message: "Failed to create submission" });
    }
  });

  app.get('/api/submissions/:id', isAuthenticated, async (req: any, res) => {
    try {
      const submissionId = parseInt(req.params.id);
      const submission = await storage.getSubmission(submissionId);
      
      if (!submission) {
        return res.status(404).json({ message: "Submission not found" });
      }
      
      // Check if user owns this submission or is admin
      const userId = req.user.claims.sub;
      if (submission.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      res.json(submission);
    } catch (error) {
      console.error("Error fetching submission:", error);
      res.status(500).json({ message: "Failed to fetch submission" });
    }
  });

  app.get('/api/users/:id/submissions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.params.id;
      const requesterId = req.user.claims.sub;
      
      // Users can only see their own submissions
      if (userId !== requesterId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const limit = parseInt(req.query.limit as string) || 10;
      const submissions = await storage.getUserSubmissions(userId, limit);
      res.json(submissions);
    } catch (error) {
      console.error("Error fetching user submissions:", error);
      res.status(500).json({ message: "Failed to fetch submissions" });
    }
  });

  // Code execution route for testing
  app.post('/api/execute', isAuthenticated, async (req, res) => {
    try {
      const { sourceCode, language, stdin } = req.body;
      
      if (!sourceCode || !language) {
        return res.status(400).json({ message: "Source code and language are required" });
      }
      
      const languageId = judge0Service.mapLanguageToId(language);
      const token = await judge0Service.submitCode(sourceCode, languageId, stdin);
      const result = await judge0Service.waitForResult(token);
      
      res.json({
        stdout: result.stdout,
        stderr: result.stderr,
        compile_output: result.compile_output,
        status: result.status.description,
        time: result.time,
        memory: result.memory,
      });
    } catch (error) {
      console.error("Error executing code:", error);
      res.status(500).json({ message: "Failed to execute code" });
    }
  });

  // Judge0 languages endpoint
  app.get('/api/languages', async (req, res) => {
    try {
      const languages = Object.entries(judge0Service.constructor.prototype.constructor.JUDGE0_LANGUAGES || {})
        .map(([name, id]) => ({ name, id }));
      res.json(languages);
    } catch (error) {
      console.error("Error fetching languages:", error);
      res.status(500).json({ message: "Failed to fetch languages" });
    }
  });

  const httpServer = createServer(app);
  
  // Initialize WebSocket service
  const wsService = initializeWebSocket(httpServer);

  // Async function to execute submissions
  async function executeSubmissionAsync(submissionId: number) {
    try {
      const submission = await storage.getSubmission(submissionId);
      if (!submission) return;

      const problem = await storage.getProblem(submission.problemId!);
      if (!problem) return;

      const testCases = await storage.getTestCases(submission.problemId!);
      if (testCases.length === 0) return;

      // Execute code against all test cases
      const result = await judge0Service.executeTestCases(
        submission.sourceCode,
        submission.language,
        testCases.map(tc => ({ input: tc.input, expectedOutput: tc.expectedOutput })),
        problem.timeLimit,
        problem.memoryLimit
      );

      // Update submission with results
      await storage.updateSubmissionResult(submissionId, result);

      // If submission was accepted, update problem solved count and contest score
      if (result.status === 'accepted') {
        await storage.updateProblemSolvedCount(submission.problemId!);

        if (submission.contestId) {
          // Calculate new score (simple scoring: problem points)
          const participant = await storage.getContestParticipant(submission.contestId, submission.userId!);
          if (participant) {
            const newScore = (participant.score || 0) + problem.points;
            const newProblemsCount = (participant.problemsSolved || 0) + 1;
            await storage.updateContestScore(submission.contestId, submission.userId!, newScore, newProblemsCount);
            
            // Broadcast contest update
            wsService.sendContestUpdate(submission.contestId);
          }
        }
      }

      // Broadcast submission update
      if (submission.contestId) {
        wsService.sendSubmissionUpdate(submission.contestId, submissionId, result.status);
      }

    } catch (error) {
      console.error("Error executing submission:", error);
      
      // Update submission with error
      await storage.updateSubmissionResult(submissionId, {
        status: 'internal_error',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        testsPassed: 0,
        totalTests: 1,
      });
    }
  }

  return httpServer;
}
