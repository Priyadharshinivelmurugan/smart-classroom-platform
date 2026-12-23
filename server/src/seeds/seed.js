import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import {
  Announcement,
  Class,
  ClassMember,
  Question,
  Quiz,
  User,
} from '../models/index.js';
import { ensureDefaultAchievements } from '../utils/gamification.js';

const seed = async () => {
  await connectDB();
  await ensureDefaultAchievements();

  // Teacher / Admin
  let teacher = await User.findOne({ email: 'faculty@lectio.edu' });
  if (!teacher) {
    teacher = await User.create({
      fullName: 'Dr. Elena Rostova',
      email: 'faculty@lectio.edu',
      password: 'Password@123',
      role: 'teacher',
      isApproved: true,
      isEmailVerified: true,
      institutionName: 'Northbridge Institute of Technology',
      designation: 'Associate Professor',
    });
  }

  // Sample students
  const studentSeed = [
    { fullName: 'Aarav Menon', studentId: 'CS24-001', email: 'aarav@student.lectio.edu', department: 'Computer Science', className: 'CS-2A', xp: 840, level: 3, streak: 5 },
    { fullName: 'Maya Lin', studentId: 'CS24-002', email: 'maya@student.lectio.edu', department: 'Computer Science', className: 'CS-2A', xp: 1120, level: 4, streak: 7 },
    { fullName: 'Daniel Okafor', studentId: 'CS24-003', email: 'daniel@student.lectio.edu', department: 'Computer Science', className: 'CS-2A', xp: 620, level: 2, streak: 3 },
  ];

  const students = [];
  for (const s of studentSeed) {
    let user = await User.findOne({ email: s.email });
    if (!user) {
      user = await User.create({
        ...s,
        password: 'Password@123',
        role: 'student',
        isApproved: true,
        isEmailVerified: true,
        weeklyXp: Math.round(s.xp * 0.4),
        monthlyXp: Math.round(s.xp * 0.8),
      });
    }
    students.push(user);
  }

  // Sample class
  let cls = await Class.findOne({ code: 'CS201A' });
  if (!cls) {
    cls = await Class.create({
      name: 'Data Structures & Algorithms',
      code: 'CS201A',
      subject: 'Computer Science',
      department: 'Computer Science',
      semester: 'Semester 3',
      description: 'Core algorithms, complexity analysis, trees, graphs, and dynamic programming.',
      teacher: teacher._id,
    });
  }

  for (const st of students) {
    await ClassMember.updateOne(
      { classId: cls._id, studentId: st._id },
      { $setOnInsert: { status: 'active' } },
      { upsert: true }
    );
  }

  // Sample questions in bank
  const existingQ = await Question.countDocuments({ createdBy: teacher._id });
  let questions = [];
  if (existingQ === 0) {
    questions = await Question.insertMany([
      {
        createdBy: teacher._id,
        type: 'mcq',
        text: 'What is the worst-case time complexity of searching an element in a balanced Binary Search Tree (AVL)?',
        options: [
          { id: 'a', text: 'O(1)' },
          { id: 'b', text: 'O(log n)' },
          { id: 'c', text: 'O(n)' },
          { id: 'd', text: 'O(n log n)' },
        ],
        correctAnswers: ['b'],
        explanation: 'An AVL tree maintains a strict height balance of at most 1, guaranteeing height O(log n) and search time O(log n).',
        hint: 'Consider the guaranteed height of a self-balancing binary tree.',
        topic: 'Trees',
        subject: 'Computer Science',
        difficulty: 'easy',
        marks: 10,
        timeLimit: 25,
      },
      {
        createdBy: teacher._id,
        type: 'true_false',
        text: 'Dijkstra’s shortest path algorithm always produces correct results when a graph contains negative edge weights.',
        options: [
          { id: 'true', text: 'True' },
          { id: 'false', text: 'False' },
        ],
        correctAnswers: ['false'],
        explanation: 'Dijkstra assumes greedy finalized distances never decrease. Negative edges break that invariant; use Bellman-Ford instead.',
        hint: 'Think about whether a greedy step stays optimal if a later edge reduces path cost.',
        topic: 'Graphs',
        subject: 'Computer Science',
        difficulty: 'medium',
        marks: 10,
        timeLimit: 20,
      },
      {
        createdBy: teacher._id,
        type: 'multi_select',
        text: 'Which of the following sorting algorithms are stable by default?',
        options: [
          { id: 'a', text: 'Merge Sort' },
          { id: 'b', text: 'Insertion Sort' },
          { id: 'c', text: 'Heap Sort' },
          { id: 'd', text: 'Quick Sort (Lomuto partition)' },
        ],
        correctAnswers: ['a', 'b'],
        explanation: 'Merge Sort and Insertion Sort preserve the relative order of equal keys. Heap Sort and standard Lomuto Quick Sort do not.',
        hint: 'Select two algorithms that avoid long-distance element swaps.',
        topic: 'Sorting',
        subject: 'Computer Science',
        difficulty: 'medium',
        marks: 15,
        timeLimit: 35,
      },
      {
        createdBy: teacher._id,
        type: 'short_answer',
        text: 'Which data structure follows the First-In, First-Out (FIFO) principle?',
        options: [],
        correctAnswers: ['queue', 'a queue'],
        explanation: 'A queue inserts elements at the rear (enqueue) and removes them from the front (dequeue), enforcing FIFO ordering.',
        hint: 'Think of people waiting in line.',
        topic: 'Linear Structures',
        subject: 'Computer Science',
        difficulty: 'easy',
        marks: 10,
        timeLimit: 25,
      },
    ]);
  } else {
    questions = await Question.find({ createdBy: teacher._id }).limit(4);
  }

  // Sample published live quiz & daily challenge
  const existingQuiz = await Quiz.findOne({ teacher: teacher._id });
  if (!existingQuiz && questions.length) {
    const qRefs = questions.map((q, idx) => ({
      question: q._id,
      order: idx,
      marks: q.marks,
      timeLimit: q.timeLimit,
    }));
    const quiz = new Quiz({
      title: 'DSA Foundations Check-In',
      description: 'Quick interactive diagnostic on trees, graphs, sorting stability, and linear structures.',
      subject: 'Computer Science',
      teacher: teacher._id,
      classId: cls._id,
      mode: 'live_battle',
      status: 'published',
      reviewMode: 'instant',
      answerSettings: {
        showAnswersImmediately: true,
        showAnswersAfterQuiz: true,
        showExplanations: true,
        allowLaterReview: true,
      },
      questions: qRefs,
    });
    quiz.recalculateTotalMarks();
    await quiz.save();

    const daily = new Quiz({
      title: 'Daily Algorithms Sprint',
      description: 'Short daily practice quiz to keep your learning streak alive.',
      subject: 'Computer Science',
      teacher: teacher._id,
      classId: cls._id,
      mode: 'daily_challenge',
      status: 'published',
      dailyDate: new Date().toISOString().slice(0, 10),
      reviewMode: 'instant',
      answerSettings: {
        showAnswersImmediately: true,
        showAnswersAfterQuiz: true,
        showExplanations: true,
        allowLaterReview: true,
      },
      questions: qRefs.slice(0, 3),
    });
    daily.recalculateTotalMarks();
    await daily.save();
  }

  const existingAnn = await Announcement.countDocuments({ author: teacher._id });
  if (existingAnn === 0) {
    await Announcement.create({
      title: 'Welcome to CS201A on Lectio',
      body: 'Please complete the DSA Foundations Check-In practice or join our live session in Friday’s lecture using the Game PIN displayed in class.',
      author: teacher._id,
      classIds: [cls._id],
      priority: 'important',
    });
  }

  console.log('\n[Seed Complete]');
  console.log('Teacher Login: faculty@lectio.edu / Password@123');
  console.log('Student Login: aarav@student.lectio.edu (or CS24-001) / Password@123');
  console.log('Class Join Code: CS201A\n');

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
