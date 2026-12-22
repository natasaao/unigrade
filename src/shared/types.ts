// Deljeni tipovi (DTO) koje koriste i frontend i backend

export type Role = "ADMIN" | "PROFESOR" | "STUDENT";
export type SubmissionStatus = "SUBMITTED" | "CHECKED" | "GRADED";
export type PlagiarismLevel = "LOW" | "MEDIUM" | "HIGH";

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
  indexNumber: string | null;
  mustChangePassword?: boolean;
  createdAt: string;
}

export interface CourseDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  semester: string | null;
  professor: { id: string; name: string };
  studentsCount: number;
  assignmentsCount: number;
  enrolled: boolean;
  createdAt: string;
}

export interface AssignmentDto {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  deadline: string;
  maxPoints: number;
  createdAt: string;
  submissionsCount: number;
  // Popunjeno samo za studenta
  mySubmission?: { id: string; status: SubmissionStatus } | null;
}

export interface AssignmentDetailDto extends AssignmentDto {
  course: { id: string; name: string; code: string; professorId: string };
}

export interface GradeDto {
  points: number;
  percent: number;
  mark: number;
  comment: string | null;
  gradedAt: string;
}

export interface SubmissionDto {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  maxPoints: number;
  courseId: string;
  courseName: string;
  student: { id: string; name: string; indexNumber: string | null };
  fileName: string;
  fileSize: number;
  mimeType: string;
  note: string | null;
  status: SubmissionStatus;
  submittedAt: string;
  // Student NE vidi rezultat provere plagijarizma
  plagiarismScore: number | null;
  grade: GradeDto | null;
}

export interface PlagiarismSourceDto {
  url: string;
  title: string;
  score: number;
  words: number;
}

export interface InternalMatchDto {
  submissionId: string;
  studentName: string;
  similarity: number;
}

export interface PlagiarismReportDto {
  id: string;
  submissionId: string;
  score: number;
  level: PlagiarismLevel;
  provider: string;
  wordCount: number;
  sources: PlagiarismSourceDto[];
  internalMatches: InternalMatchDto[];
  createdAt: string;
}

export interface EnrolledStudentDto {
  id: string;
  name: string;
  email: string;
  indexNumber: string | null;
  enrolledAt: string;
}

export interface StatCard {
  label: string;
  value: string | number;
}
