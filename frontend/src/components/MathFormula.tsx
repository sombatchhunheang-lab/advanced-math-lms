import React from 'react';
import katex from 'katex';

interface MathFormulaProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export const MathFormula: React.FC<MathFormulaProps> = ({ latex, displayMode = false, className = '' }) => {
  try {
    const html = katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: false,
    });
    return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
  } catch {
    return <code className={className}>{latex}</code>;
  }
};

/**
 * Renders prose containing inline $...$ or display $$...$$ LaTeX blocks.
 */
export const MathText: React.FC<{ text: string; className?: string }> = ({ text, className = '' }) => {
  const segments = text.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$)/g);
  return (
    <span className={className}>
      {segments.map((seg, i) => {
        if (seg.startsWith('$$') && seg.endsWith('$$')) {
          return (
            <span key={i} className="my-2 block overflow-x-auto">
              <MathFormula latex={seg.slice(2, -2).trim()} displayMode />
            </span>
          );
        }
        if (seg.startsWith('$') && seg.endsWith('$')) {
          return <MathFormula key={i} latex={seg.slice(1, -1).trim()} />;
        }
        return (
          <React.Fragment key={i}>
            {seg.split('\n').map((line, idx, arr) => (
              <React.Fragment key={idx}>
                {line}
                {idx < arr.length - 1 && <br />}
              </React.Fragment>
            ))}
          </React.Fragment>
        );
      })}
    </span>
  );
};
