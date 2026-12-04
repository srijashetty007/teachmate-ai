import { jsPDF } from 'jspdf';
import type {
  AssessmentContent,
  DifferentiationContent,
  DifferentiationTier,
  LessonContent,
  WorksheetContent,
} from '../types';

class PdfWriter {
  private doc: jsPDF;
  private y: number;
  private pageWidth: number;
  private pageHeight: number;
  private margin = 18;

  constructor(title: string, subtitle: string) {
    this.doc = new jsPDF({ unit: 'mm', format: 'a4' });
    this.pageWidth = this.doc.internal.pageSize.getWidth();
    this.pageHeight = this.doc.internal.pageSize.getHeight();
    this.y = 20;

    // Header banner
    this.doc.setFillColor(17, 32, 61); // Navy
    this.doc.rect(0, 0, this.pageWidth, 28, 'F');
    this.doc.setTextColor(255, 255, 255);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(10);
    this.doc.text('TEACHMATE AI  •  CLASSROOM-READY MATERIAL', this.margin, 10);

    this.doc.setFontSize(15);
    const titleLines = this.doc.splitTextToSize(title, this.pageWidth - this.margin * 2);
    this.doc.text(titleLines[0] || title, this.margin, 19);

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(221, 214, 254); // Soft lavender
    this.doc.text(subtitle, this.margin, 25);

    this.y = 38;
    this.doc.setTextColor(15, 23, 42);
  }

  private ensureSpace(needed = 14) {
    if (this.y + needed > this.pageHeight - 16) {
      this.doc.addPage();
      this.y = 18;
    }
  }

  addSectionHeading(heading: string) {
    this.ensureSpace(14);
    this.y += 2;
    this.doc.setFillColor(237, 233, 254); // Lavender 100
    this.doc.rect(this.margin, this.y - 4.5, this.pageWidth - this.margin * 2, 7.5, 'F');
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(11);
    this.doc.setTextColor(24, 44, 80);
    this.doc.text(heading, this.margin + 2.5, this.y + 0.8);
    this.y += 8;
    this.doc.setTextColor(30, 41, 59);
  }

  addParagraph(text: string, fontSize = 10, bold = false) {
    this.doc.setFont('helvetica', bold ? 'bold' : 'normal');
    this.doc.setFontSize(fontSize);
    const lines = this.doc.splitTextToSize(text || '', this.pageWidth - this.margin * 2);
    for (const line of lines) {
      this.ensureSpace(7);
      this.doc.text(line, this.margin, this.y);
      this.y += 5.2;
    }
    this.y += 2;
  }

  addBulletList(items: string[]) {
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(10);
    for (const item of items) {
      const lines = this.doc.splitTextToSize(`•  ${item}`, this.pageWidth - this.margin * 2 - 3);
      for (const line of lines) {
        this.ensureSpace(6);
        this.doc.text(line, this.margin + 2, this.y);
        this.y += 5.2;
      }
    }
    this.y += 2;
  }

  addPageBreak() {
    this.doc.addPage();
    this.y = 18;
  }

  save(filename: string) {
    const pageCount = this.doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      this.doc.setPage(i);
      this.doc.setFontSize(8.5);
      this.doc.setTextColor(100, 116, 139);
      this.doc.text(
        `Generated with TeachMate AI  |  Page ${i} of ${pageCount}`,
        this.margin,
        this.pageHeight - 8
      );
    }
    this.doc.save(filename);
  }
}

function safeFileName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'teachmate-material';
}

export function exportLessonPlanPdf(meta: {
  subject: string;
  grade_level: string;
  duration: string;
  teaching_style: string;
  content: LessonContent;
}) {
  const { content } = meta;
  const pdf = new PdfWriter(
    content.lesson_title,
    `${meta.subject}  •  ${meta.grade_level}  •  ${meta.duration}  •  ${meta.teaching_style}`
  );

  pdf.addSectionHeading('Learning Objectives');
  pdf.addBulletList(content.learning_objectives);

  pdf.addSectionHeading('Introduction & Hook');
  pdf.addParagraph(content.introduction);

  pdf.addSectionHeading('Core Teaching Explanation');
  pdf.addParagraph(content.teaching_explanation);

  pdf.addSectionHeading('Step-by-Step Teaching Activities');
  content.step_by_step_activities.forEach((s) => {
    pdf.addParagraph(`Step ${s.step}: ${s.title} (${s.duration})`, 10.5, true);
    pdf.addParagraph(s.description);
  });

  pdf.addSectionHeading('Required Teaching Materials');
  pdf.addBulletList(content.required_materials);

  pdf.addSectionHeading('Classroom Activities');
  pdf.addBulletList(content.classroom_activities);

  pdf.addSectionHeading('Formative Assessment Questions');
  pdf.addBulletList(content.assessment_questions);

  pdf.addSectionHeading('Homework');
  pdf.addParagraph(content.homework);

  pdf.addSectionHeading('Expected Learning Outcomes');
  pdf.addBulletList(content.expected_learning_outcomes);

  pdf.save(`${safeFileName(content.lesson_title)}.pdf`);
}

export function exportWorksheetPdf(meta: {
  subject: string;
  grade_level: string;
  difficulty_level: string;
  content: WorksheetContent;
  includeAnswerKey?: boolean;
}) {
  const { content } = meta;
  const pdf = new PdfWriter(
    content.title,
    `${meta.subject}  •  ${meta.grade_level}  •  ${meta.difficulty_level}  •  ${content.questions.length} Questions`
  );

  pdf.addParagraph('Name: ______________________________     Date: _________________', 10, true);
  pdf.addSectionHeading('Instructions');
  pdf.addParagraph(content.instructions);

  pdf.addSectionHeading('Questions');
  content.questions.forEach((q, idx) => {
    pdf.addParagraph(`${idx + 1}. [${q.type.replace(/_/g, ' ').toUpperCase()}] ${q.question}`, 10.5, true);
    if (q.options && q.options.length > 0) {
      pdf.addBulletList(q.options);
    } else {
      pdf.addParagraph('Answer: ______________________________________________________________', 9.5);
    }
  });

  if (meta.includeAnswerKey !== false) {
    pdf.addPageBreak();
    pdf.addSectionHeading('Teacher Answer Key');
    content.questions.forEach((q, idx) => {
      pdf.addParagraph(`${idx + 1}. ${q.answer}`, 10, true);
      if (q.explanation) {
        pdf.addParagraph(`Note: ${q.explanation}`, 9.5);
      }
    });
  }

  pdf.save(`${safeFileName(content.title)}.pdf`);
}

export function exportAssessmentPdf(meta: {
  subject: string;
  grade_level: string;
  assessment_type: string;
  total_marks: number;
  content: AssessmentContent;
}) {
  const { content } = meta;
  const pdf = new PdfWriter(
    content.title,
    `${meta.subject}  •  ${meta.grade_level}  •  ${meta.assessment_type}  •  Total Marks: ${meta.total_marks}  •  ${content.duration_minutes} mins`
  );

  pdf.addParagraph('Student Name: __________________________   Roll No: ________   Score: ____ / ' + meta.total_marks, 10, true);
  pdf.addSectionHeading('Examination Instructions');
  pdf.addParagraph(content.instructions);

  pdf.addSectionHeading('Questions');
  content.questions.forEach((q, idx) => {
    pdf.addParagraph(
      `Q${idx + 1}. (${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}) ${q.question}`,
      10.5,
      true
    );
    if (q.options && q.options.length > 0) {
      pdf.addBulletList(q.options);
    } else {
      pdf.addParagraph('____________________________________________________________________', 9.5);
      if (q.marks >= 4) {
        pdf.addParagraph('____________________________________________________________________', 9.5);
      }
    }
  });

  pdf.addPageBreak();
  pdf.addSectionHeading('Marking Scheme & Answer Key');
  content.questions.forEach((q, idx) => {
    pdf.addParagraph(`Q${idx + 1} (${q.marks} marks): ${q.answer}`, 10, true);
    if (q.rubric) {
      pdf.addParagraph(`Rubric: ${q.rubric}`, 9.5);
    }
  });

  pdf.save(`${safeFileName(content.title)}.pdf`);
}

export function exportDifferentiationPdf(meta: {
  subject: string;
  grade_level: string;
  topic: string;
  content: DifferentiationContent;
  singleTier?: DifferentiationTier;
}) {
  const { content, singleTier } = meta;
  const pdf = new PdfWriter(
    singleTier ? `${content.title} — ${singleTier.level_name}` : content.title,
    `${meta.subject}  •  ${meta.grade_level}  •  Topic: ${meta.topic}`
  );

  const tiers = singleTier
    ? [singleTier]
    : [content.beginner, content.intermediate, content.advanced];

  tiers.forEach((tier, idx) => {
    if (idx > 0) pdf.addPageBreak();
    pdf.addSectionHeading(tier.level_name);
    pdf.addParagraph(tier.summary, 10, true);
    pdf.addParagraph(tier.explanation);
    pdf.addParagraph('Classroom Activities:', 10, true);
    pdf.addBulletList(tier.activities);
    pdf.addParagraph('Tiered Questions & Answers:', 10, true);
    tier.questions.forEach((q, qIdx) => {
      pdf.addParagraph(`${qIdx + 1}. ${q.question}`, 10, true);
      if (q.hint) pdf.addParagraph(`Hint: ${q.hint}`, 9.5);
      pdf.addParagraph(`Suggested Answer: ${q.answer}`, 9.5);
    });
    pdf.addParagraph('Teacher Support / Extension Notes:', 10, true);
    pdf.addBulletList(tier.support_notes);
  });

  pdf.save(`${safeFileName(content.title)}.pdf`);
}

export function exportFeedbackPdf(meta: {
  student_name: string;
  subject: string;
  performance_level: string;
  feedback_text: string;
}) {
  const pdf = new PdfWriter(
    `Student Progress Feedback: ${meta.student_name}`,
    `${meta.subject}  •  Performance Level: ${meta.performance_level}`
  );
  pdf.addSectionHeading('Personalized Constructive Feedback');
  pdf.addParagraph(meta.feedback_text);
  pdf.save(`${safeFileName(`feedback-${meta.student_name}-${meta.subject}`)}.pdf`);
}
