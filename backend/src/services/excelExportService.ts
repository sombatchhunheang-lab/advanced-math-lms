import ExcelJS from 'exceljs';

export interface AnalyticsExportData {
  schoolName: string;
  generatedBy: string;
  summary: Array<{ metric: string; value: string | number }>;
  gradeComparison: Array<{ grade: string; students: number; completedLessons: number; averageExamScore: number }>;
  weakTopics: Array<{ topic: string; gradeLevel: number; accuracyPercent: number; attempts: number }>;
  examResults: Array<{ studentName: string; examTitle: string; gradeLevel: number; percentage: number; status: string }>;
}

export async function generateAnalyticsWorkbook(data: AnalyticsExportData): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = data.generatedBy;
  wb.created = new Date();

  const summarySheet = wb.addWorksheet('Summary KPIs');
  summarySheet.columns = [
    { header: 'Metric', key: 'metric', width: 38 },
    { header: 'Value', key: 'value', width: 25 },
  ];
  summarySheet.addRow({ metric: 'School', value: data.schoolName });
  summarySheet.addRow({ metric: 'Generated At', value: new Date().toISOString() });
  for (const row of data.summary) {
    summarySheet.addRow(row);
  }
  summarySheet.getRow(1).font = { bold: true };

  const gradeSheet = wb.addWorksheet('Grade Comparison');
  gradeSheet.columns = [
    { header: 'Grade', key: 'grade', width: 18 },
    { header: 'Students', key: 'students', width: 15 },
    { header: 'Completed Lessons', key: 'completedLessons', width: 20 },
    { header: 'Avg Exam Score (%)', key: 'averageExamScore', width: 20 },
  ];
  gradeSheet.addRows(data.gradeComparison);
  gradeSheet.getRow(1).font = { bold: true };

  const weakSheet = wb.addWorksheet('Weak Topic Detection');
  weakSheet.columns = [
    { header: 'Topic', key: 'topic', width: 32 },
    { header: 'Grade', key: 'gradeLevel', width: 12 },
    { header: 'Accuracy (%)', key: 'accuracyPercent', width: 16 },
    { header: 'Attempts', key: 'attempts', width: 14 },
  ];
  weakSheet.addRows(data.weakTopics);
  weakSheet.getRow(1).font = { bold: true };

  const examSheet = wb.addWorksheet('Exam Results');
  examSheet.columns = [
    { header: 'Student', key: 'studentName', width: 28 },
    { header: 'Examination', key: 'examTitle', width: 35 },
    { header: 'Grade', key: 'gradeLevel', width: 10 },
    { header: 'Score (%)', key: 'percentage', width: 14 },
    { header: 'Status', key: 'status', width: 15 },
  ];
  examSheet.addRows(data.examResults);
  examSheet.getRow(1).font = { bold: true };

  const arrayBuf = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuf);
}
