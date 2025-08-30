import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Play, Upload, Clock, MemoryStick, CheckCircle } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';

interface CodeEditorProps {
  problem: {
    id: number;
    title: string;
    description: string;
    difficulty: string;
    points: number;
    timeLimit: number;
    memoryLimit: number;
    tags?: string[];
  };
  contestId?: number;
  defaultLanguage?: string;
}

interface TestResult {
  status: string;
  stdout?: string;
  stderr?: string;
  compile_output?: string;
  time?: string;
  memory?: number;
}

interface SubmissionResult {
  submissionId: number;
}

const SUPPORTED_LANGUAGES = [
  { id: 'python', name: 'Python 3', extension: 'py' },
  { id: 'javascript', name: 'JavaScript (Node.js)', extension: 'js' },
  { id: 'cpp', name: 'C++', extension: 'cpp' },
  { id: 'java', name: 'Java', extension: 'java' },
  { id: 'c', name: 'C', extension: 'c' },
  { id: 'csharp', name: 'C#', extension: 'cs' },
  { id: 'go', name: 'Go', extension: 'go' },
  { id: 'rust', name: 'Rust', extension: 'rs' },
];

const DEFAULT_CODE_TEMPLATES = {
  python: `def solve():
    # TODO: Implement your solution here
    pass

# Read input
# Write your input parsing logic here

# Calculate and print result
result = solve()
print(result)`,
  
  javascript: `function solve() {
    // TODO: Implement your solution here
    return null;
}

// Read input from stdin
const input = require('fs').readFileSync(0, 'utf8').trim();
const lines = input.split('\\n');

// Calculate and print result
const result = solve();
console.log(result);`,
  
  cpp: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    // TODO: Implement your solution here
    
    return 0;
}`,
  
  java: `import java.util.*;
import java.io.*;

public class Solution {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        
        // TODO: Implement your solution here
        
        sc.close();
    }
}`,
};

export default function CodeEditor({ problem, contestId, defaultLanguage = 'python' }: CodeEditorProps) {
  const [selectedLanguage, setSelectedLanguage] = useState(defaultLanguage);
  const [code, setCode] = useState('');
  const [testInput, setTestInput] = useState('');
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Set default template when language changes
    const template = DEFAULT_CODE_TEMPLATES[selectedLanguage as keyof typeof DEFAULT_CODE_TEMPLATES] || '';
    setCode(template);
  }, [selectedLanguage]);

  const executeCodeMutation = useMutation({
    mutationFn: async ({ sourceCode, language, stdin }: { sourceCode: string; language: string; stdin?: string }) => {
      const response = await apiRequest('POST', '/api/execute', {
        sourceCode,
        language,
        stdin,
      });
      return await response.json();
    },
    onSuccess: (result) => {
      setTestResult(result);
      toast({
        title: "Code executed successfully",
        description: "Check the results below",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Execution failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const submitCodeMutation = useMutation({
    mutationFn: async ({ sourceCode, language }: { sourceCode: string; language: string }) => {
      const response = await apiRequest('POST', '/api/submit', {
        sourceCode,
        language,
        problemId: problem.id,
        contestId,
      });
      return await response.json();
    },
    onSuccess: (result: SubmissionResult) => {
      toast({
        title: "Solution submitted!",
        description: `Submission ID: ${result.submissionId}. Processing your solution...`,
      });
      setTestResult(null);
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Submission failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleRunCode = () => {
    if (!code.trim()) {
      toast({
        title: "No code to run",
        description: "Please write some code first",
        variant: "destructive",
      });
      return;
    }

    executeCodeMutation.mutate({
      sourceCode: code,
      language: selectedLanguage,
      stdin: testInput,
    });
  };

  const handleSubmitCode = () => {
    if (!code.trim()) {
      toast({
        title: "No code to submit",
        description: "Please write some code first",
        variant: "destructive",
      });
      return;
    }

    submitCodeMutation.mutate({
      sourceCode: code,
      language: selectedLanguage,
    });
  };

  const selectedLangInfo = SUPPORTED_LANGUAGES.find(lang => lang.id === selectedLanguage);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-semibold text-foreground">{problem.title}</h2>
            <div className="flex items-center space-x-2">
              <Badge variant={problem.difficulty === 'easy' ? 'default' : problem.difficulty === 'medium' ? 'secondary' : 'destructive'}>
                {problem.difficulty}
              </Badge>
              <Badge variant="outline">{problem.points} points</Badge>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Select value={selectedLanguage} onValueChange={setSelectedLanguage} data-testid="language-select">
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <SelectItem key={lang.id} value={lang.id}>
                    {lang.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button 
              onClick={handleRunCode} 
              disabled={executeCodeMutation.isPending}
              variant="outline"
              data-testid="button-run"
            >
              <Play className="w-4 h-4 mr-2" />
              {executeCodeMutation.isPending ? 'Running...' : 'Run Code'}
            </Button>
            <Button 
              onClick={handleSubmitCode} 
              disabled={submitCodeMutation.isPending}
              data-testid="button-submit"
            >
              <Upload className="w-4 h-4 mr-2" />
              {submitCodeMutation.isPending ? 'Submitting...' : 'Submit'}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col space-y-4">
        {/* Problem Statement */}
        <div className="bg-muted/30 rounded-lg p-4 max-h-48 overflow-y-auto">
          <h3 className="font-semibold mb-2">Problem Statement</h3>
          <p className="text-muted-foreground text-sm whitespace-pre-wrap">{problem.description}</p>
          
          <div className="flex items-center space-x-6 mt-4 text-sm">
            <div className="flex items-center space-x-1">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">Time:</span>
              <span className="text-foreground">{problem.timeLimit}s</span>
            </div>
            <div className="flex items-center space-x-1">
              <MemoryStick className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">Memory:</span>
              <span className="text-foreground">{problem.memoryLimit}MB</span>
            </div>
            {problem.tags && (
              <div className="flex items-center space-x-2">
                {problem.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Code Editor */}
          <div className="flex flex-col space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Solution.{selectedLangInfo?.extension}</span>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setCode(DEFAULT_CODE_TEMPLATES[selectedLanguage as keyof typeof DEFAULT_CODE_TEMPLATES] || '')}
                data-testid="button-reset"
              >
                Reset
              </Button>
            </div>
            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="flex-1 min-h-[300px] bg-[#0d1117] text-green-400 font-mono text-sm p-4 rounded-lg border border-border resize-none outline-none"
              placeholder="// Write your solution here..."
              data-testid="code-editor"
            />
          </div>

          {/* Test Input and Results */}
          <div className="flex flex-col space-y-2">
            <div className="flex-1 flex flex-col space-y-2">
              <span className="text-sm font-medium">Test Input</span>
              <textarea
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                className="min-h-[120px] bg-input border border-border rounded-lg p-3 text-foreground font-mono text-sm resize-none outline-none focus:ring-2 focus:ring-ring"
                placeholder="Enter test input here..."
                data-testid="test-input"
              />
            </div>

            {/* Test Results */}
            {testResult && (
              <div className="flex-1 bg-secondary/30 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-foreground">Test Results</h4>
                  <div className="flex items-center space-x-2 text-sm">
                    <div className={`w-2 h-2 rounded-full ${
                      testResult.status === 'Accepted' ? 'bg-green-400' : 'bg-red-400'
                    }`}></div>
                    <span className={testResult.status === 'Accepted' ? 'text-green-400' : 'text-red-400'}>
                      {testResult.status}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  {testResult.stdout && (
                    <div>
                      <span className="text-muted-foreground">Output:</span>
                      <pre className="bg-background p-2 rounded mt-1 text-foreground font-mono whitespace-pre-wrap">
                        {testResult.stdout}
                      </pre>
                    </div>
                  )}

                  {testResult.stderr && (
                    <div>
                      <span className="text-muted-foreground">Error:</span>
                      <pre className="bg-destructive/10 text-destructive p-2 rounded mt-1 font-mono whitespace-pre-wrap">
                        {testResult.stderr}
                      </pre>
                    </div>
                  )}

                  {testResult.compile_output && (
                    <div>
                      <span className="text-muted-foreground">Compilation:</span>
                      <pre className="bg-destructive/10 text-destructive p-2 rounded mt-1 font-mono whitespace-pre-wrap">
                        {testResult.compile_output}
                      </pre>
                    </div>
                  )}

                  {testResult.time && testResult.memory && (
                    <div className="flex items-center space-x-4 pt-2 border-t border-border">
                      <span className="text-muted-foreground">
                        Time: <span className="text-foreground">{testResult.time}s</span>
                      </span>
                      <span className="text-muted-foreground">
                        Memory: <span className="text-foreground">{Math.round((testResult.memory || 0) / 1024)}MB</span>
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
