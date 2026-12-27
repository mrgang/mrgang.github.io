import { describe, expect, it } from 'vitest';
import { calculate, getCalculatorFields } from './calculators';
import { tools } from '../data/tools';

describe('calculator coverage', () => {
  it('provides fields for every calculator listed in the directory', () => {
    const calculators = tools.filter((tool) => tool.kind === 'calculator');
    expect(calculators.length).toBeGreaterThan(15);
    for (const tool of calculators) {
      expect(getCalculatorFields(tool.id), tool.id).not.toHaveLength(0);
    }
  });

  it('calculates compound interest and zero-interest loan payments', () => {
    expect(calculate('compound-interest', { principal: '1000', rate: '10', years: '2' }))
      .toContain('本息合计：1210.00');
    expect(calculate('loan-payment', { principal: '12000', rate: '0', months: '12' }))
      .toContain('估算月供：1000.00');
  });

  it('uses the supplied conversion rate instead of treating it as an annual percent', () => {
    expect(calculate('fx-convert', { principal: '100', exchangeRate: '7.2' }))
      .toContain('换算结果：720.00');
  });

  it('applies cumulative annual income tax brackets', () => {
    expect(calculate('income-tax', {
      monthlyIncome: '10000',
      deduction: '0',
      extraDeduction: '0',
    })).toContain('年度个税估算：3480.00');
  });

  it('uses progressive litigation-fee tiers and distinguishes arbitration estimates', () => {
    expect(calculate('litigation-fee', { disputeAmount: '100000' }))
      .toContain('分段估算受理费：2300.00');
    expect(calculate('law-fee', { disputeAmount: '100000', arbitrationRate: '1.5' }))
      .toContain('按输入比例估算：1500.00');
  });

  it('estimates affordable loan principal using the annuity formula', () => {
    const result = calculate('home-affordability', {
      monthlyIncome: '20000',
      existingDebtPayment: '1000',
      paymentRatio: '40',
      rate: '0',
      months: '120',
    });
    expect(result).toContain('月供预算估算：7000.00');
    expect(result).toContain('可承受贷款额估算：840000.00');
  });

  it('formats currency in uppercase Chinese, including a zero jiao place', () => {
    expect(calculate('currency-uppercase', { taxAmount: '100.05' })).toBe('壹佰元零伍分');
    expect(calculate('currency-uppercase', { taxAmount: '100' })).toBe('壹佰元整');
  });
});
