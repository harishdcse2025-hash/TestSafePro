import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...\n');

  // Create password hash
  const password = await bcrypt.hash('password123', 10);

  // ─── Admin / Examiner ───
  const admin = await prisma.user.upsert({
    where: { email: 'admin@testsafe.pro' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@testsafe.pro',
      password,
      role: 'ADMIN',
    },
  });

  // ─── Student Candidates (with college roll numbers) ───
  const student1 = await prisma.user.upsert({
    where: { email: 'student@testsafe.pro' },
    update: { rollNumber: 'CS2021001' },
    create: {
      name: 'John Doe',
      email: 'student@testsafe.pro',
      rollNumber: 'CS2021001',
      password,
      role: 'CANDIDATE',
    },
  });

  const student2 = await prisma.user.upsert({
    where: { email: 'student2@testsafe.pro' },
    update: { rollNumber: 'CS2021002' },
    create: {
      name: 'Jane Smith',
      email: 'student2@testsafe.pro',
      rollNumber: 'CS2021002',
      password,
      role: 'CANDIDATE',
    },
  });

  const student3 = await prisma.user.upsert({
    where: { email: 'student3@testsafe.pro' },
    update: { rollNumber: 'CS2021003' },
    create: {
      name: 'Rahul Kumar',
      email: 'student3@testsafe.pro',
      rollNumber: 'CS2021003',
      password,
      role: 'CANDIDATE',
    },
  });

  // ─── Create Exam with Questions ───
  const exam = await prisma.exam.create({
    data: {
      title: 'Cybersecurity Fundamentals 101',
      totalDuration: 60,
      maxViolationsAllowed: 3,
      isPublished: true,
      questions: {
        create: [
          {
            questionText: 'Which of the following is a symmetric encryption algorithm?',
            choiceA: 'RSA',
            choiceB: 'AES',
            choiceC: 'ECC',
            choiceD: 'Diffie-Hellman',
            correctChoice: 'B',
          },
          {
            questionText: 'What does XSS stand for?',
            choiceA: 'Extreme Secure Sockets',
            choiceB: 'Cross-Site Scripting',
            choiceC: 'XML Style Sheets',
            choiceD: 'Cross-Server Security',
            correctChoice: 'B',
          },
          {
            questionText: 'Which protocol is used for secure web browsing?',
            choiceA: 'HTTP',
            choiceB: 'FTP',
            choiceC: 'HTTPS',
            choiceD: 'SMTP',
            correctChoice: 'C',
          },
          {
            questionText: 'What is a firewall primarily used for?',
            choiceA: 'Data encryption',
            choiceB: 'Network traffic filtering',
            choiceC: 'Password management',
            choiceD: 'File compression',
            correctChoice: 'B',
          },
          {
            questionText: 'Which attack involves overwhelming a server with traffic?',
            choiceA: 'Phishing',
            choiceB: 'SQL Injection',
            choiceC: 'DDoS',
            choiceD: 'Man-in-the-Middle',
            correctChoice: 'C',
          },
        ],
      },
    },
  });

  // ─── Assign the exam to a roll number range (CS2021001 – CS2021060) ───
  // This is how colleges assign exams: by roll number range.
  // Any registered student whose rollNumber falls within this range
  // will see the exam automatically on their candidate dashboard.
  const assignment = await prisma.examAssignment.create({
    data: {
      examId: exam.id,
      rollNumberStart: 'CS2021001',
      rollNumberEnd: 'CS2021060',
      label: 'Section A — Batch 2021',
    },
  });

  console.log('✅ Seeding complete!');
  console.log('========================================');
  console.log('');
  console.log('  📌 TEST ACCOUNTS:');
  console.log('');
  console.log('  🔑 Admin/Proctor Login:');
  console.log('     Email:    admin@testsafe.pro');
  console.log('     Password: password123');
  console.log('');
  console.log('  🎓 Student Logins:');
  console.log('     ┌──────────────────────────┬──────────────┐');
  console.log('     │ Email                    │ Roll Number  │');
  console.log('     ├──────────────────────────┼──────────────┤');
  console.log('     │ student@testsafe.pro     │ CS2021001    │');
  console.log('     │ student2@testsafe.pro    │ CS2021002    │');
  console.log('     │ student3@testsafe.pro    │ CS2021003    │');
  console.log('     └──────────────────────────┴──────────────┘');
  console.log('     Password for all: password123');
  console.log('');
  console.log('  📋 Exam: "Cybersecurity Fundamentals 101"');
  console.log(`     Assigned to roll numbers: CS2021001 → CS2021060`);
  console.log('');
  console.log('  🚀 HOW TO TEST THE STUDENT FLOW:');
  console.log('     1. Open http://localhost:3000/join');
  console.log('     2. Enter roll number CS2021001');
  console.log('     3. Click "Sign In to Start Exam"');
  console.log('     4. Login with student@testsafe.pro / password123');
  console.log('     5. Dashboard shows exam → click Start');
  console.log('');
  console.log('========================================');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
