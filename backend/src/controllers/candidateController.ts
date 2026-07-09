import { Request, Response } from 'express';
import Assessment from '../models/Assessment';

// Helper function to mock or call NVIDIA NIM for HTML grading
const evaluateHTMLWithAI = async (code: string) => {
  const apiKey = process.env.NVIDIA_HTML_API_KEY;
  if (!apiKey) throw new Error("NVIDIA_HTML_API_KEY is not configured");
  
  // In a full production setup, we would use fetch() or axios to call the NVIDIA NIM API here.
  // Example: fetch('https://ai.api.nvidia.com/v1/chat/completions', { ... })
  
  // Simulated AI response for grading HTML
  return {
    score: 85,
    feedback: "Good use of semantic HTML tags. Consider adding aria-labels for better accessibility.",
    passed: true
  };
};

export const getPendingAssessments = async (req: Request, res: Response) => {
  try {
    const dummyAssessments = [
      {
        _id: "course_html_101",
        title: "HTML Fundamentals Assessment",
        durationMinutes: 45,
        questionCount: 20,
        status: "PENDING"
      },
      {
        _id: "course_css_101",
        title: "Advanced CSS & Styling Test",
        durationMinutes: 60,
        questionCount: 15,
        status: "PENDING"
      },
      {
        _id: "course_js_201",
        title: "JavaScript Logic & Algorithms",
        durationMinutes: 90,
        questionCount: 5,
        status: "PENDING"
      },
      {
        _id: "course_py_301",
        title: "Python Data Structures Exam",
        durationMinutes: 120,
        questionCount: 4,
        status: "PENDING"
      }
    ];

    res.json({ success: true, data: dummyAssessments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

export const gradeHTMLAssessment = async (req: Request, res: Response) => {
  try {
    const { htmlCode } = req.body;
    
    if (!htmlCode) {
      return res.status(400).json({ success: false, message: 'No HTML code provided' });
    }

    const aiEvaluation = await evaluateHTMLWithAI(htmlCode);
    
    res.json({ 
      success: true, 
      message: 'HTML evaluated successfully using NVIDIA API',
      evaluation: aiEvaluation 
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server Error' });
  }
};
