import React from 'react';
import { jsPDF } from 'jspdf';

export interface StyledSpan {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
}

export interface ParsedLine {
  type: 'bullet' | 'number' | 'normal';
  prefix?: string;
  spans: StyledSpan[];
}

/**
 * Tokenize a single string into styled spans (bold, italic, underline, strike)
 */
export function parseStyledSpans(rawText: string): StyledSpan[] {
  if (!rawText) return [];

  // Patterns to match tags:
  // **bold**, *italic*, <b>bold</b>, <i>italic</i>, <u>underline</u>, <s>strike</s>, ~~strike~~
  const regex = /(\*\*\*([^*]+)\*\*\*)|(\*\*([^*]+)\*\*)|(\*([^*]+)\*)|(<b>(.*?)<\/b>)|(<strong>(.*?)<\/strong>)|(<i>(.*?)<\/i>)|(<em>(.*?)<\/em>)|(<u>(.*?)<\/u>)|(__([^_]+)__)|(<s>(.*?)<\/s>)|(~~(.*?)~~)/gi;

  const result: StyledSpan[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(rawText)) !== null) {
    const matchIndex = match.index;
    if (matchIndex > lastIndex) {
      result.push({
        text: rawText.substring(lastIndex, matchIndex),
      });
    }

    const fullMatch = match[0];
    let text = '';
    let bold = false;
    let italic = false;
    let underline = false;
    let strike = false;

    if (match[1]) {
      // ***bold italic***
      text = match[2];
      bold = true;
      italic = true;
    } else if (match[3]) {
      // **bold**
      text = match[4];
      bold = true;
    } else if (match[5]) {
      // *italic*
      text = match[6];
      italic = true;
    } else if (match[7]) {
      // <b>...</b>
      text = match[8];
      bold = true;
    } else if (match[9]) {
      // <strong>...</strong>
      text = match[10];
      bold = true;
    } else if (match[11]) {
      // <i>...</i>
      text = match[12];
      italic = true;
    } else if (match[13]) {
      // <em>...</em>
      text = match[14];
      italic = true;
    } else if (match[15]) {
      // <u>...</u>
      text = match[16];
      underline = true;
    } else if (match[17]) {
      // __underline__
      text = match[18];
      underline = true;
    } else if (match[19]) {
      // <s>...</s>
      text = match[20];
      strike = true;
    } else if (match[21]) {
      // ~~strike~~
      text = match[22];
      strike = true;
    }

    if (text) {
      result.push({
        text,
        bold,
        italic,
        underline,
        strike,
      });
    }

    lastIndex = matchIndex + fullMatch.length;
  }

  if (lastIndex < rawText.length) {
    result.push({
      text: rawText.substring(lastIndex),
    });
  }

  return result;
}

/**
 * Parse multi-line raw string into structured lines with bullet/number detection
 */
export function parseRichLines(rawText: string): ParsedLine[] {
  if (!rawText) return [];

  const lines = rawText.split('\n');
  const result: ParsedLine[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      result.push({ type: 'normal', spans: [{ text: '' }] });
      continue;
    }

    // Check Number prefix (e.g. "1. ", "12. ", "1) ")
    const numMatch = trimmed.match(/^(\d+[\.\)])\s*(.*)$/);
    if (numMatch) {
      const prefix = numMatch[1];
      const content = numMatch[2];
      result.push({
        type: 'number',
        prefix,
        spans: parseStyledSpans(content),
      });
      continue;
    }

    // Check Bullet prefix (e.g. "• ", "- ", "* ")
    const bulletMatch = trimmed.match(/^([•\-\*\+])\s*(.*)$/);
    if (bulletMatch) {
      const content = bulletMatch[2];
      result.push({
        type: 'bullet',
        prefix: '•',
        spans: parseStyledSpans(content),
      });
      continue;
    }

    // Normal line
    result.push({
      type: 'normal',
      spans: parseStyledSpans(trimmed),
    });
  }

  return result;
}

/**
 * React Component for Rendering Rich Text with interactive styling
 */
export const RichTextRenderer: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => {
  const parsedLines = parseRichLines(text);

  return (
    <div className={`space-y-1.5 ${className}`}>
      {parsedLines.map((line, lineIdx) => {
        if (line.spans.length === 1 && !line.spans[0].text && line.type === 'normal') {
          return <div key={lineIdx} className="h-2" />;
        }

        return (
          <div key={lineIdx} className="flex items-start gap-2 leading-relaxed">
            {line.type === 'number' && line.prefix && (
              <span className="font-bold text-amber-900 bg-amber-200/80 px-1.5 py-0.5 rounded text-[11px] font-mono shrink-0 shadow-xs">
                {line.prefix}
              </span>
            )}
            {line.type === 'bullet' && (
              <span className="text-amber-700 font-black text-sm shrink-0 leading-none mt-0.5">
                •
              </span>
            )}
            <div className="flex-1">
              {line.spans.map((span, spanIdx) => {
                let spanClasses = '';
                if (span.bold) spanClasses += ' font-bold';
                if (span.italic) spanClasses += ' italic';
                if (span.underline) spanClasses += ' underline underline-offset-2';
                if (span.strike) spanClasses += ' line-through opacity-70';

                return (
                  <span key={spanIdx} className={spanClasses}>
                    {span.text}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface RenderWord {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  width: number;
}

/**
 * Split spans into words with calculated widths in jsPDF
 */
function prepareWordsForLine(
  doc: jsPDF,
  spans: StyledSpan[],
  fontSize: number
): RenderWord[] {
  const words: RenderWord[] = [];
  doc.setFontSize(fontSize);

  for (const span of spans) {
    const fontStyle = span.bold && span.italic ? 'bolditalic' : span.bold ? 'bold' : span.italic ? 'italic' : 'normal';
    doc.setFont('helvetica', fontStyle);

    // Split span text into whitespace-separated words
    const rawWords = span.text.split(/(\s+)/);
    for (const w of rawWords) {
      if (!w) continue;
      const width = doc.getTextWidth(w);
      words.push({
        text: w,
        bold: span.bold,
        italic: span.italic,
        underline: span.underline,
        strike: span.strike,
        width,
      });
    }
  }

  return words;
}

/**
 * Measure total height required for rich text block in jsPDF
 */
export function measureRichTextBlockHeight(
  doc: jsPDF,
  rawText: string,
  maxWidth: number,
  fontSize: number = 8.5,
  lineHeight: number = 4.8
): number {
  const parsedLines = parseRichLines(rawText);
  let totalLines = 0;

  for (const parsedLine of parsedLines) {
    if (parsedLine.spans.length === 1 && !parsedLine.spans[0].text && parsedLine.type === 'normal') {
      totalLines += 0.5;
      continue;
    }

    const prefixWidth = parsedLine.type !== 'normal' ? 6 : 0;
    const availableWidth = maxWidth - prefixWidth;

    const words = prepareWordsForLine(doc, parsedLine.spans, fontSize);
    if (words.length === 0) {
      totalLines += 1;
      continue;
    }

    let currentLineWidth = 0;
    let linesInThisPara = 1;

    for (const word of words) {
      if (currentLineWidth + word.width > availableWidth && currentLineWidth > 0) {
        linesInThisPara += 1;
        currentLineWidth = word.width;
      } else {
        currentLineWidth += word.width;
      }
    }

    totalLines += linesInThisPara;
  }

  return Math.max(15, (totalLines * lineHeight) + 6);
}

/**
 * Render Rich Text Block to jsPDF with Bold, Italic, Underline, Bullets, and Numbering
 */
export function renderRichTextBlock(
  doc: jsPDF,
  rawText: string,
  startX: number,
  startY: number,
  maxWidth: number,
  fontSize: number = 8.5,
  lineHeight: number = 4.8
): number {
  const parsedLines = parseRichLines(rawText);
  let curY = startY;

  doc.setFontSize(fontSize);
  doc.setTextColor(30, 41, 59);

  for (const parsedLine of parsedLines) {
    // Empty line
    if (parsedLine.spans.length === 1 && !parsedLine.spans[0].text && parsedLine.type === 'normal') {
      curY += lineHeight * 0.6;
      continue;
    }

    let prefixIndent = 0;

    // Render prefix if bullet or number
    if (parsedLine.type === 'number' && parsedLine.prefix) {
      prefixIndent = 6;
      doc.setFont('helvetica', 'bold');
      doc.text(parsedLine.prefix, startX, curY);
    } else if (parsedLine.type === 'bullet') {
      prefixIndent = 5;
      doc.setFont('helvetica', 'bold');
      doc.text('•', startX + 0.5, curY);
    }

    const availableWidth = maxWidth - prefixIndent;
    const contentStartX = startX + prefixIndent;

    const words = prepareWordsForLine(doc, parsedLine.spans, fontSize);
    if (words.length === 0) {
      curY += lineHeight;
      continue;
    }

    // Render words line by line
    let curX = contentStartX;

    for (let i = 0; i < words.length; i++) {
      const word = words[i];

      // Check if word causes wrap
      if (curX + word.width > startX + maxWidth && curX > contentStartX) {
        curY += lineHeight;
        curX = contentStartX; // hanging indent on next lines
      }

      // Set Font Style
      const fontStyle = word.bold && word.italic ? 'bolditalic' : word.bold ? 'bold' : word.italic ? 'italic' : 'normal';
      doc.setFont('helvetica', fontStyle);

      // Print word
      doc.text(word.text, curX, curY);

      // Underline effect
      if (word.underline && word.text.trim().length > 0) {
        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.25);
        doc.line(curX, curY + 0.6, curX + word.width, curY + 0.6);
      }

      // Strikethrough effect
      if (word.strike && word.text.trim().length > 0) {
        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.25);
        doc.line(curX, curY - 1.0, curX + word.width, curY - 1.0);
      }

      curX += word.width;
    }

    curY += lineHeight;
  }

  return curY;
}
