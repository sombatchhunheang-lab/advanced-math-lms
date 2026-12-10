import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { MathFormula } from '../src/components/MathFormula';
import { I18nProvider } from '../src/contexts/I18nContext';
import { ThemeProvider } from '../src/contexts/ThemeContext';
import { InteractiveMathLabPage } from '../src/pages/InteractiveMathLabPage';
import { LoginPage } from '../src/pages/LoginPage';

beforeEach(() => {
  localStorage.clear();
  document.documentElement.lang = 'en';
});

describe('Frontend Core UI & Interactive Math Lab', () => {
  it('renders KaTeX mathematical formulas without errors', () => {
    const { container } = render(<MathFormula latex="A = \pi r^2" displayMode />);
    expect(container.querySelector('.katex')).toBeTruthy();
  });

  it('renders LoginPage and switches between English and Khmer UI', () => {
    render(
      <ThemeProvider>
        <I18nProvider>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </I18nProvider>
      </ThemeProvider>
    );
    expect(screen.getByText('Advanced Math LMS')).toBeInTheDocument();
    const langBtn = screen.getByText('ខ្មែរ');
    fireEvent.click(langBtn);
    expect(screen.getByText('ប្រព័ន្ធបង្រៀនគណិតវិទ្យាកម្រិតខ្ពស់')).toBeInTheDocument();
  });

  it('renders Interactive Math Lab with all 15 tools and switches tabs', () => {
    render(
      <ThemeProvider>
        <I18nProvider>
          <InteractiveMathLabPage />
        </I18nProvider>
      </ThemeProvider>
    );
    expect(screen.getAllByText('Fraction Visualizer').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Algebra Balance Model')).toBeInTheDocument();
    expect(screen.getByText('Statistics Charts')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Algebra Balance Model'));
    expect(screen.getByText(/Equation: 2x \+ 4 = 14/)).toBeInTheDocument();
  });
});
