import {
  users,
  contests,
  problems,
  testCases,
  submissions,
  contestParticipants,
  type User,
  type UpsertUser,
  type Contest,
  type InsertContest,
  type Problem,
  type InsertProblem,
  type TestCase,
  type InsertTestCase,
  type Submission,
  type InsertSubmission,
  type ContestParticipant,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, asc } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Contest operations
  createContest(contest: InsertContest): Promise<Contest>;
  getContest(id: number): Promise<Contest | undefined>;
  getActiveContests(): Promise<Contest[]>;
  updateContestParticipantCount(contestId: number): Promise<void>;
  
  // Problem operations
  createProblem(problem: InsertProblem): Promise<Problem>;
  getProblem(id: number): Promise<Problem | undefined>;
  getContestProblems(contestId: number): Promise<Problem[]>;
  updateProblemSolvedCount(problemId: number): Promise<void>;
  
  // Test case operations
  createTestCase(testCase: InsertTestCase): Promise<TestCase>;
  getTestCases(problemId: number): Promise<TestCase[]>;
  getPublicTestCases(problemId: number): Promise<TestCase[]>;
  
  // Submission operations
  createSubmission(submission: InsertSubmission): Promise<Submission>;
  getSubmission(id: number): Promise<Submission | undefined>;
  getUserSubmissions(userId: string, limit?: number): Promise<Submission[]>;
  updateSubmissionResult(
    id: number, 
    result: {
      status: string;
      executionTime?: number;
      memoryUsage?: number;
      testsPassed?: number;
      totalTests?: number;
      errorMessage?: string;
    }
  ): Promise<void>;
  
  // Contest participant operations
  joinContest(contestId: number, userId: string): Promise<ContestParticipant>;
  getContestParticipant(contestId: number, userId: string): Promise<ContestParticipant | undefined>;
  updateContestScore(contestId: number, userId: string, score: number, problemsSolved: number): Promise<void>;
  getContestLeaderboard(contestId: number, limit?: number): Promise<(ContestParticipant & { user: User })[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations (required for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Contest operations
  async createContest(contest: InsertContest): Promise<Contest> {
    const [newContest] = await db.insert(contests).values(contest).returning();
    return newContest;
  }

  async getContest(id: number): Promise<Contest | undefined> {
    const [contest] = await db.select().from(contests).where(eq(contests.id, id));
    return contest;
  }

  async getActiveContests(): Promise<Contest[]> {
    return await db
      .select()
      .from(contests)
      .where(eq(contests.status, 'active'))
      .orderBy(desc(contests.createdAt));
  }

  async updateContestParticipantCount(contestId: number): Promise<void> {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(contestParticipants)
      .where(eq(contestParticipants.contestId, contestId));

    await db
      .update(contests)
      .set({ participantCount: count })
      .where(eq(contests.id, contestId));
  }

  // Problem operations
  async createProblem(problem: InsertProblem): Promise<Problem> {
    const [newProblem] = await db.insert(problems).values(problem).returning();
    return newProblem;
  }

  async getProblem(id: number): Promise<Problem | undefined> {
    const [problem] = await db.select().from(problems).where(eq(problems.id, id));
    return problem;
  }

  async getContestProblems(contestId: number): Promise<Problem[]> {
    return await db
      .select()
      .from(problems)
      .where(eq(problems.contestId, contestId))
      .orderBy(asc(problems.id));
  }

  async updateProblemSolvedCount(problemId: number): Promise<void> {
    const [{ count }] = await db
      .select({ count: sql<number>`count(distinct user_id)` })
      .from(submissions)
      .where(and(
        eq(submissions.problemId, problemId),
        eq(submissions.status, 'accepted')
      ));

    await db
      .update(problems)
      .set({ solvedCount: count })
      .where(eq(problems.id, problemId));
  }

  // Test case operations
  async createTestCase(testCase: InsertTestCase): Promise<TestCase> {
    const [newTestCase] = await db.insert(testCases).values(testCase).returning();
    return newTestCase;
  }

  async getTestCases(problemId: number): Promise<TestCase[]> {
    return await db
      .select()
      .from(testCases)
      .where(eq(testCases.problemId, problemId))
      .orderBy(asc(testCases.id));
  }

  async getPublicTestCases(problemId: number): Promise<TestCase[]> {
    return await db
      .select()
      .from(testCases)
      .where(and(
        eq(testCases.problemId, problemId),
        eq(testCases.isPublic, true)
      ))
      .orderBy(asc(testCases.id));
  }

  // Submission operations
  async createSubmission(submission: InsertSubmission): Promise<Submission> {
    const [newSubmission] = await db.insert(submissions).values(submission).returning();
    return newSubmission;
  }

  async getSubmission(id: number): Promise<Submission | undefined> {
    const [submission] = await db.select().from(submissions).where(eq(submissions.id, id));
    return submission;
  }

  async getUserSubmissions(userId: string, limit: number = 10): Promise<Submission[]> {
    return await db
      .select()
      .from(submissions)
      .where(eq(submissions.userId, userId))
      .orderBy(desc(submissions.createdAt))
      .limit(limit);
  }

  async updateSubmissionResult(
    id: number, 
    result: {
      status: string;
      executionTime?: number;
      memoryUsage?: number;
      testsPassed?: number;
      totalTests?: number;
      errorMessage?: string;
    }
  ): Promise<void> {
    await db
      .update(submissions)
      .set({
        ...result,
        status: result.status as 'pending' | 'accepted' | 'wrong_answer' | 'time_limit_exceeded' | 'memory_limit_exceeded' | 'runtime_error' | 'compilation_error'
      })
      .where(eq(submissions.id, id));
  }

  // Contest participant operations
  async joinContest(contestId: number, userId: string): Promise<ContestParticipant> {
    const [participant] = await db
      .insert(contestParticipants)
      .values({ contestId, userId })
      .onConflictDoNothing()
      .returning();
    
    if (participant) {
      await this.updateContestParticipantCount(contestId);
    }
    
    return participant || await this.getContestParticipant(contestId, userId) as ContestParticipant;
  }

  async getContestParticipant(contestId: number, userId: string): Promise<ContestParticipant | undefined> {
    const [participant] = await db
      .select()
      .from(contestParticipants)
      .where(and(
        eq(contestParticipants.contestId, contestId),
        eq(contestParticipants.userId, userId)
      ));
    return participant;
  }

  async updateContestScore(contestId: number, userId: string, score: number, problemsSolved: number): Promise<void> {
    await db
      .update(contestParticipants)
      .set({ 
        score, 
        problemsSolved,
        lastSubmissionTime: new Date()
      })
      .where(and(
        eq(contestParticipants.contestId, contestId),
        eq(contestParticipants.userId, userId)
      ));

    // Update ranks
    await this.updateContestRanks(contestId);
  }

  private async updateContestRanks(contestId: number): Promise<void> {
    await db.execute(sql`
      UPDATE contest_participants 
      SET rank = ranked.new_rank 
      FROM (
        SELECT 
          id,
          ROW_NUMBER() OVER (ORDER BY score DESC, last_submission_time ASC) as new_rank
        FROM contest_participants 
        WHERE contest_id = ${contestId}
      ) AS ranked 
      WHERE contest_participants.id = ranked.id
    `);
  }

  async getContestLeaderboard(contestId: number, limit: number = 50): Promise<(ContestParticipant & { user: User })[]> {
    return await db
      .select({
        id: contestParticipants.id,
        contestId: contestParticipants.contestId,
        userId: contestParticipants.userId,
        score: contestParticipants.score,
        rank: contestParticipants.rank,
        problemsSolved: contestParticipants.problemsSolved,
        lastSubmissionTime: contestParticipants.lastSubmissionTime,
        joinedAt: contestParticipants.joinedAt,
        user: users,
      })
      .from(contestParticipants)
      .innerJoin(users, eq(contestParticipants.userId, users.id))
      .where(eq(contestParticipants.contestId, contestId))
      .orderBy(asc(contestParticipants.rank))
      .limit(limit);
  }
}

export const storage = new DatabaseStorage();
