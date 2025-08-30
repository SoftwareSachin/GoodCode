interface Judge0Submission {
  source_code: string;
  language_id: number;
  stdin?: string;
  expected_output?: string;
  cpu_time_limit?: number;
  memory_limit?: number;
}

interface Judge0Result {
  stdout?: string;
  stderr?: string;
  compile_output?: string;
  message?: string;
  status: {
    id: number;
    description: string;
  };
  time?: string;
  memory?: number;
  token: string;
}

// Language mappings for Judge0
export const JUDGE0_LANGUAGES = {
  'javascript': 63, // Node.js
  'python': 71,     // Python 3
  'cpp': 54,        // C++ (GCC 9.2.0)
  'java': 62,       // Java (OpenJDK 13.0.1)
  'c': 50,          // C (GCC 9.2.0)
  'csharp': 51,     // C# (Mono 6.6.0.161)
  'go': 60,         // Go (1.13.5)
  'rust': 73,       // Rust (1.40.0)
} as const;

// Status mappings
export const JUDGE0_STATUS = {
  1: 'pending',           // In Queue
  2: 'pending',           // Processing
  3: 'accepted',          // Accepted
  4: 'wrong_answer',      // Wrong Answer
  5: 'time_limit_exceeded', // Time Limit Exceeded
  6: 'compilation_error',  // Compilation Error
  7: 'runtime_error',     // Runtime Error (SIGSEGV)
  8: 'runtime_error',     // Runtime Error (SIGXFSZ)
  9: 'runtime_error',     // Runtime Error (SIGFPE)
  10: 'runtime_error',    // Runtime Error (SIGABRT)
  11: 'runtime_error',    // Runtime Error (NZEC)
  12: 'runtime_error',    // Runtime Error (Other)
  13: 'internal_error',   // Internal Error
  14: 'exec_format_error', // Exec Format Error
} as const;

export class Judge0Service {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.JUDGE0_API_KEY || process.env.RAPIDAPI_KEY || '';
    this.baseUrl = 'https://judge0-ce.p.rapidapi.com';
    
    if (!this.apiKey) {
      console.warn('Judge0 API key not found. Code execution will not work.');
    }
  }

  async submitCode(
    sourceCode: string,
    languageId: number,
    stdin?: string,
    timeLimit?: number,
    memoryLimit?: number
  ): Promise<string> {
    if (!this.apiKey) {
      throw new Error('Judge0 API key not configured');
    }

    const submission: Judge0Submission = {
      source_code: Buffer.from(sourceCode).toString('base64'),
      language_id: languageId,
      stdin: stdin ? Buffer.from(stdin).toString('base64') : undefined,
      cpu_time_limit: timeLimit || 2,
      memory_limit: (memoryLimit || 256) * 1024, // Convert MB to KB
    };

    const response = await fetch(`${this.baseUrl}/submissions?base64_encoded=true&wait=false`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com',
        'X-RapidAPI-Key': this.apiKey,
      },
      body: JSON.stringify(submission),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Judge0 submission failed: ${response.status} ${error}`);
    }

    const result = await response.json();
    return result.token;
  }

  async getSubmissionResult(token: string): Promise<Judge0Result> {
    if (!this.apiKey) {
      throw new Error('Judge0 API key not configured');
    }

    const response = await fetch(`${this.baseUrl}/submissions/${token}?base64_encoded=true`, {
      headers: {
        'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com',
        'X-RapidAPI-Key': this.apiKey,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Judge0 result fetch failed: ${response.status} ${error}`);
    }

    const result = await response.json();
    
    // Decode base64 encoded fields
    if (result.stdout) {
      result.stdout = Buffer.from(result.stdout, 'base64').toString('utf-8');
    }
    if (result.stderr) {
      result.stderr = Buffer.from(result.stderr, 'base64').toString('utf-8');
    }
    if (result.compile_output) {
      result.compile_output = Buffer.from(result.compile_output, 'base64').toString('utf-8');
    }
    if (result.message) {
      result.message = Buffer.from(result.message, 'base64').toString('utf-8');
    }

    return result;
  }

  async waitForResult(token: string, maxAttempts: number = 30): Promise<Judge0Result> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const result = await this.getSubmissionResult(token);
      
      // Check if processing is complete
      if (result.status.id !== 1 && result.status.id !== 2) {
        return result;
      }
      
      // Wait 1 second before next attempt
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    throw new Error('Judge0 submission timeout');
  }

  mapLanguageToId(language: string): number {
    const normalizedLang = language.toLowerCase();
    const languageId = JUDGE0_LANGUAGES[normalizedLang as keyof typeof JUDGE0_LANGUAGES];
    
    if (!languageId) {
      throw new Error(`Unsupported language: ${language}`);
    }
    
    return languageId;
  }

  mapStatusToString(statusId: number): string {
    return JUDGE0_STATUS[statusId as keyof typeof JUDGE0_STATUS] || 'unknown';
  }

  async executeTestCases(
    sourceCode: string,
    language: string,
    testCases: Array<{ input: string; expectedOutput: string }>,
    timeLimit?: number,
    memoryLimit?: number
  ): Promise<{
    status: string;
    testsPassed: number;
    totalTests: number;
    executionTime: number;
    memoryUsage: number;
    errorMessage?: string;
  }> {
    const languageId = this.mapLanguageToId(language);
    let testsPassed = 0;
    let totalTime = 0;
    let maxMemory = 0;
    let errorMessage = '';

    for (const testCase of testCases) {
      try {
        const token = await this.submitCode(
          sourceCode,
          languageId,
          testCase.input,
          timeLimit,
          memoryLimit
        );

        const result = await this.waitForResult(token);
        const status = this.mapStatusToString(result.status.id);

        // Update timing and memory stats
        const execTime = parseFloat(result.time || '0');
        const memory = result.memory || 0;
        totalTime += execTime;
        maxMemory = Math.max(maxMemory, memory);

        if (status === 'accepted') {
          // Check if output matches expected
          const actualOutput = (result.stdout || '').trim();
          const expectedOutput = testCase.expectedOutput.trim();
          
          if (actualOutput === expectedOutput) {
            testsPassed++;
          } else {
            errorMessage = `Expected: ${expectedOutput}, Got: ${actualOutput}`;
            break;
          }
        } else {
          // Compilation or runtime error
          errorMessage = result.stderr || result.compile_output || result.message || `Status: ${result.status.description}`;
          break;
        }
      } catch (error) {
        errorMessage = error instanceof Error ? error.message : 'Unknown error';
        break;
      }
    }

    let finalStatus = 'wrong_answer';
    if (testsPassed === testCases.length) {
      finalStatus = 'accepted';
    } else if (errorMessage.includes('Time Limit')) {
      finalStatus = 'time_limit_exceeded';
    } else if (errorMessage.includes('Memory')) {
      finalStatus = 'memory_limit_exceeded';
    } else if (errorMessage.includes('compilation') || errorMessage.includes('Compilation')) {
      finalStatus = 'compilation_error';
    } else if (errorMessage.includes('runtime') || errorMessage.includes('Runtime')) {
      finalStatus = 'runtime_error';
    }

    return {
      status: finalStatus,
      testsPassed,
      totalTests: testCases.length,
      executionTime: totalTime / testCases.length, // Average execution time
      memoryUsage: maxMemory / 1024, // Convert KB to MB
      errorMessage: errorMessage || undefined,
    };
  }
}

export const judge0Service = new Judge0Service();
