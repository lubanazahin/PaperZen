export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};

export type StudyRoadmapDay = {
  day: number;
  pageRange: string;
  topics: string[];
  completed: boolean;
};

export type UploadedPdf = {
  name: string;
  sizeLabel: string;
  sizeBytes: number;
  type: string;
  pages: number;
  downloadUrl?: string;
};

export type StudyPlan = {
  id: string;
  file: UploadedPdf;
  targetDays: number;
  pagesPerDay: number;
  notifications: string[];
  generatedAt: string;
  currentDay: number;
  progress: number;
  notes: {
    title: string;
    keyConcepts: string[];
    summary: string;
  };
  quiz: QuizQuestion[];
  roadmap: StudyRoadmapDay[];
};

export const SAMPLE_PDF: UploadedPdf = {
  name: "Machine_Learning_Notes.pdf",
  sizeLabel: "2.4 MB",
  sizeBytes: 2.4 * 1024 * 1024,
  type: "PDF",
  pages: 126,
};

const roadmapTopics = [
  ["Supervised learning", "Linear regression", "Cost functions"],
  ["Gradient descent", "Learning rates", "Feature scaling"],
  ["Logistic regression", "Decision boundaries", "Sigmoid function"],
  ["Neural networks", "Backpropagation", "Activation functions"],
  ["Model evaluation", "Cross-validation", "Bias vs. variance"],
  ["Regularization", "L1 & L2 penalties", "Dropout"],
  ["Ensemble methods", "Random forests", "Model deployment"],
];

export function buildMockRoadmap(targetDays: number): StudyRoadmapDay[] {
  return Array.from({ length: Math.min(targetDays, 14) }, (_, index) => {
    const day = index + 1;
    const start = index * 9 + 1;
    const end = Math.min(start + 8, SAMPLE_PDF.pages);
    return {
      day,
      pageRange: `Pages ${start}–${end}`,
      topics: roadmapTopics[index % roadmapTopics.length],
      completed: day <= 3,
    };
  });
}

export const MOCK_STUDY_PLAN: StudyPlan = {
  id: "plan_demo_001",
  file: SAMPLE_PDF,
  targetDays: 7,
  pagesPerDay: 18,
  notifications: ["09:00 AM", "08:30 PM"],
  generatedAt: new Date().toISOString(),
  currentDay: 4,
  progress: 57,
  notes: {
    title: "Neural Networks & Backpropagation",
    keyConcepts: [
      "A neural network learns by adjusting weights to minimize a loss function.",
      "Backpropagation applies the chain rule to send error gradients backward through each layer.",
      "Activation functions such as ReLU introduce non-linearity, letting the model learn complex patterns.",
      "Learning rate controls how large each weight update is during gradient descent.",
      "Regularization (L1, L2, dropout) reduces overfitting and improves generalization.",
    ],
    summary:
      "Today focuses on how feed-forward networks transform inputs into predictions and how backpropagation updates each layer. Pay close attention to gradient flow, activation choices, and the trade-off between model capacity and overfitting. Finish with the practice quiz to lock in the core intuition.",
  },
  quiz: [
    {
      id: "q1",
      question: "What is the primary purpose of backpropagation?",
      options: [
        "To initialize the weights of a neural network",
        "To compute gradients and update weights efficiently",
        "To increase the number of hidden layers",
        "To normalize the input features",
      ],
      answerIndex: 1,
      explanation:
        "Backpropagation uses the chain rule to compute the gradient of the loss with respect to every weight, enabling efficient gradient-descent updates.",
    },
    {
      id: "q2",
      question: "Which activation function is most commonly used in hidden layers?",
      options: ["Softmax", "ReLU", "Linear", "Sigmoid only"],
      answerIndex: 1,
      explanation:
        "ReLU is popular in hidden layers because it is simple, sparse, and helps mitigate the vanishing gradient problem.",
    },
    {
      id: "q3",
      question: "What does a large learning rate typically cause?",
      options: [
        "Slower but more stable convergence",
        "Faster convergence with no side effects",
        "Overshooting the minimum or divergence",
        "Automatic regularization",
      ],
      answerIndex: 2,
      explanation:
        "A large learning rate can make the optimizer step over the minimum, causing unstable training or divergence.",
    },
    {
      id: "q4",
      question: "How does dropout help a neural network?",
      options: [
        "It removes noisy training examples",
        "It randomly disables neurons to reduce overfitting",
        "It increases the learning rate over time",
        "It replaces backpropagation with a shortcut",
      ],
      answerIndex: 1,
      explanation:
        "Dropout randomly deactivates neurons during training, forcing the network to learn redundant representations and reducing overfitting.",
    },
  ],
  roadmap: buildMockRoadmap(7),
};

export const STUDY_TOPICS = [
  "Exam Prep",
  "Research Papers",
  "7-Day Sprint",
  "14-Day Deep Dive",
  "Daily Reminders",
];
