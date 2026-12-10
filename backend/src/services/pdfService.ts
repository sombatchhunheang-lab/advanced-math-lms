import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';

export type PdfResourceType = 'worksheet_pdf' | 'handout_pdf' | 'exam_pdf' | 'formula_pdf' | 'report_pdf';

export interface PdfGenerateOptions {
  resourceType: PdfResourceType;
  titleEn: string;
  titleKm: string;
  schoolName: string;
  teacherName: string;
  gradeLevel?: number;
  language: 'en' | 'km' | 'bilingual';
  includeAnswerKey?: boolean;
  sections: Array<{
    heading: string;
    items: string[];
  }>;
  answerKeyItems?: string[];
}

export async function generatePdfDocument(opts: PdfGenerateOptions): Promise<{
  filePath: string;
  fileName: string;
  fileSizeBytes: number;
}> {
  const outDir = path.join(env.generatedDir, 'pdfs');
  fs.mkdirSync(outDir, { recursive: true });
  const fileName = `${opts.resourceType}-${uuidv4().slice(0, 8)}.pdf`;
  const filePath = path.join(outDir, fileName);

  const khmerFontPath = path.join(env.assetsDir, 'fonts', 'KhmerOSbattambang.ttf');
  const hasKhmerFont = fs.existsSync(khmerFontPath);

  await new Promise<void>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 48,
      info: {
        Title: opts.titleEn,
        Author: opts.teacherName,
        Creator: 'Advanced Mathematics Teaching System (Grade 4-7)',
      },
    });

    const stream = fs.createWriteStream(filePath);
    stream.on('finish', () => resolve());
    stream.on('error', (err) => reject(err));
    doc.pipe(stream);

    if (hasKhmerFont) {
      doc.registerFont('KhmerFont', khmerFontPath);
    }

    const useFont = (text: string, bold = false) => {
      const hasKhmerChars = /[\u1780-\u17FF]/.test(text);
      if (hasKhmerChars && hasKhmerFont) {
        doc.font('KhmerFont');
      } else {
        doc.font(bold ? 'Helvetica-Bold' : 'Helvetica');
      }
    };

    // Header Banner
    doc.rect(48, 40, 499, 58).fill('#1E3A8A');
    doc.fillColor('#F59E0B').font('Helvetica-Bold').fontSize(10).text(opts.schoolName.toUpperCase(), 62, 48);
    doc.fillColor('#FFFFFF').fontSize(15);
    useFont(opts.titleEn, true);
    doc.text(opts.titleEn, 62, 63, { width: 470 });
    if (opts.titleKm && opts.language !== 'en') {
      doc.fontSize(11);
      useFont(opts.titleKm);
      doc.text(opts.titleKm, 62, 81, { width: 470 });
    }

    doc.fillColor('#0F172A');
    let y = 112;

    // Printable Worksheet / Exam Student Info Box
    if (opts.resourceType === 'worksheet_pdf' || opts.resourceType === 'exam_pdf') {
      doc.rect(48, y, 499, 44).stroke('#CBD5E1');
      doc.font('Helvetica').fontSize(10).fillColor('#334155');
      doc.text(`Grade: ${opts.gradeLevel ?? '4-7'}`, 58, y + 8);
      doc.text(`Teacher: ${opts.teacherName}`, 180, y + 8);
      doc.text('Score: _____ / 100', 420, y + 8);
      doc.text('Student Name: ____________________________   Date: ______________', 58, y + 25);
      y += 58;
    } else {
      doc.font('Helvetica').fontSize(10).fillColor('#475569').text(`Grade: ${opts.gradeLevel ?? '4–7'}   |   Prepared by: ${opts.teacherName}`, 48, y);
      y += 20;
    }

    doc.y = y;

    // Content Sections
    for (const sec of opts.sections) {
      if (doc.y > 720) doc.addPage();
      doc.moveDown(0.5);
      doc.fillColor('#1E3A8A').fontSize(12);
      useFont(sec.heading, true);
      doc.text(sec.heading, { width: 499 });
      doc.moveTo(48, doc.y + 2).lineTo(547, doc.y + 2).strokeColor('#CBD5E1').stroke();
      doc.moveDown(0.4);

      for (const item of sec.items) {
        if (doc.y > 750) doc.addPage();
        doc.fillColor('#0F172A').fontSize(10.5);
        useFont(item);
        doc.text(item, { width: 495, indent: 8 });
        doc.moveDown(0.25);
        if (opts.resourceType === 'worksheet_pdf' && sec.heading.toLowerCase().includes('exercise')) {
          doc.moveDown(0.7);
        }
      }
    }

    // Separate Teacher Answer Key Page if requested
    if (opts.includeAnswerKey && opts.answerKeyItems && opts.answerKeyItems.length > 0) {
      doc.addPage();
      doc.fillColor('#065F46').font('Helvetica-Bold').fontSize(14).text('Answer Key & Solutions (Teacher Copy)', 48, 50);
      doc.moveDown(0.6);
      for (const ans of opts.answerKeyItems) {
        if (doc.y > 750) doc.addPage();
        doc.fillColor('#0F172A').fontSize(10.5);
        useFont(ans);
        doc.text(ans, { width: 495 });
        doc.moveDown(0.3);
      }
    }

    doc.end();
  });

  const stat = fs.statSync(filePath);
  return { filePath, fileName, fileSizeBytes: stat.size };
}
