import { describe, expect, it } from 'vitest';
import { calculateFormula, evaluateSafeArithmetic } from '../src/services/mathEngine.js';

describe('Deterministic Math Engine & Formula Library Calculations', () => {
  it('evaluates arithmetic and BODMAS safely', () => {
    expect(evaluateSafeArithmetic('4 + 3 * (10 - 6)')).toBe(16);
    expect(evaluateSafeArithmetic('2^3 + 12 / 4')).toBe(11);
    expect(() => evaluateSafeArithmetic('10 / 0')).toThrow();
    expect(() => evaluateSafeArithmetic('process.exit()')).toThrow();
  });

  it('computes fractions and simplifies via GCD', () => {
    expect(calculateFormula('fraction_add', { a: 1, b: 3, c: 1, d: 6 }).result).toBe('1/2');
    expect(calculateFormula('fraction_sub', { a: 5, b: 6, c: 1, d: 3 }).result).toBe('1/2');
    expect(calculateFormula('fraction_mul', { a: 2, b: 3, c: 3, d: 4 }).result).toBe('1/2');
    expect(calculateFormula('fraction_div', { a: 3, b: 4, c: 1, d: 2 }).result).toBe('3/2');
    expect(() => calculateFormula('fraction_div', { a: 1, b: 2, c: 0, d: 5 })).toThrow();
  });

  it('computes percentages and percentage change', () => {
    expect(calculateFormula('percentage_basic', { part: 18, whole: 25 }).numericValue).toBe(72);
    expect(calculateFormula('percentage_change', { original: 200, newVal: 250 }).numericValue).toBe(25);
    expect(calculateFormula('percentage_of_number', { rate: 15, number: 80 }).numericValue).toBe(12);
  });

  it('computes geometry areas, perimeters, circle, and volumes', () => {
    expect(calculateFormula('rectangle_area', { length: 15, width: 8 }).numericValue).toBe(120);
    expect(calculateFormula('rectangle_perimeter', { length: 12, width: 5 }).numericValue).toBe(34);
    expect(calculateFormula('square_area', { side: 9 }).numericValue).toBe(81);
    expect(calculateFormula('triangle_area', { base: 10, height: 6 }).numericValue).toBe(30);
    expect(calculateFormula('circle_area', { radius: 7 }).numericValue).toBeCloseTo(153.938, 2);
    expect(calculateFormula('circle_circumference', { radius: 10 }).numericValue).toBeCloseTo(62.8319, 2);
    expect(calculateFormula('cuboid_volume', { length: 4, width: 3, height: 2 }).numericValue).toBe(24);
    expect(calculateFormula('cube_volume', { side: 5 }).numericValue).toBe(125);
    expect(() => calculateFormula('circle_area', { radius: -3 })).toThrow();
  });

  it('computes statistics (mean, median, mode, range)', () => {
    expect(calculateFormula('stats_mean', { values: '8, 10, 6, 12' }).numericValue).toBe(9);
    expect(calculateFormula('stats_median', { values: '12, 5, 9, 15, 7' }).numericValue).toBe(9);
    expect(calculateFormula('stats_mode', { values: '36, 37, 37, 38, 37' }).result).toBe('37');
    expect(calculateFormula('stats_range', { values: '24, 29, 33, 27' }).numericValue).toBe(9);
  });

  it('computes algebra and financial mathematics', () => {
    expect(calculateFormula('linear_equation', { a: 2, b: 5, c: 15 }).numericValue).toBe(5);
    expect(calculateFormula('algebra_substitution', { a: 4, b: -3, x: 5 }).numericValue).toBe(17);
    expect(calculateFormula('algebra_inequality', { a: -2, b: 0, c: 8 }).result).toBe('x < -4');
    expect(calculateFormula('fin_profit', { sellingPrice: 5000, costPrice: 4000 }).numericValue).toBe(1000);
    expect(calculateFormula('fin_discount', { markedPrice: 25, discountRate: 20 }).numericValue).toBe(20);
    expect(calculateFormula('fin_simple_interest', { principal: 1000, rate: 5, time: 3 }).numericValue).toBe(150);
  });
});
