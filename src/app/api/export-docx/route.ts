import { NextResponse } from 'next/server';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';

interface ExportPagePayload {
  title: string;
  content: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      title?: string;
      includePageHeaders?: boolean;
      pages?: ExportPagePayload[];
    };

    const pages = Array.isArray(body.pages) ? body.pages : [];
    const includePageHeaders = Boolean(body.includePageHeaders);
    const nonEmptyPages = pages.filter((p) => p.content.trim().length > 0);

    const children: Paragraph[] = [];

    nonEmptyPages.forEach((page, pageIndex) => {
      if (includePageHeaders && nonEmptyPages.length > 1) {
        children.push(
          new Paragraph({
            text: page.title,
            heading: HeadingLevel.HEADING_2,
            spacing: {
              before: pageIndex === 0 ? 0 : 320,
              after: 160,
            },
          })
        );
      }

      const paragraphs = page.content
        .replace(/\r\n/g, '\n')
        .split(/\n\s*\n+/)
        .map((p) => p.trim())
        .filter(Boolean);

      paragraphs.forEach((para) => {
        const lines = para.split('\n');
        const runs: TextRun[] = [];
        lines.forEach((line, idx) => {
          if (idx > 0) {
            runs.push(new TextRun({ break: 1 }));
          }
          runs.push(
            new TextRun({
              text: line,
              size: 24, // 12pt
            })
          );
        });

        children.push(
          new Paragraph({
            children: runs,
            spacing: { after: 200, line: 320 },
          })
        );
      });
    });

    if (children.length === 0) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: 'No translation content to export.' })],
        })
      );
    }

    const doc = new Document({
      sections: [{ children }],
    });

    const buffer = await Packer.toBuffer(doc);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition':
          'attachment; filename="gujarati-reviewed-translation.docx"',
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to export .docx file.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
