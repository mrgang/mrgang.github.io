import Decimal from 'decimal.js';

export interface CalculatorField {
  key: string;
  label: string;
  min?: number;
  max?: number;
  step?: number | string;
  placeholder?: string;
}

const field = (key: string, label: string, extra: Partial<CalculatorField> = {}): CalculatorField => ({
  key,
  label,
  ...extra,
});

const common: Record<string, CalculatorField[]> = {
  'compound-interest': [
    field('principal', '本金 / 金额'),
    field('rate', '年利率 (%)'),
    field('years', '期限 (年)'),
  ],
  investment: [
    field('monthly', '每月投入'),
    field('rate', '年化收益假设 (%)'),
    field('years', '投资年限'),
  ],
  'education-fund': [
    field('monthly', '每月投入'),
    field('rate', '年化收益假设 (%)'),
    field('years', '储蓄年限'),
  ],
  deposit: [
    field('principal', '存款本金'),
    field('rate', '年利率 (%)'),
    field('years', '存款年限'),
  ],
  'loan-payment': [
    field('principal', '贷款金额'),
    field('rate', '年利率 (%)'),
    field('months', '还款期数 (月)', { min: 1, step: 1 }),
  ],
  'home-affordability': [
    field('monthlyIncome', '家庭月收入'),
    field('existingDebtPayment', '现有月负债'),
    field('paymentRatio', '可用于月供比例 (%)', { max: 100 }),
    field('rate', '年利率 (%)'),
    field('months', '贷款期数 (月)', { min: 1, step: 1 }),
  ],
  'early-repayment': [
    field('principal', '剩余本金'),
    field('rate', '年利率 (%)'),
    field('months', '剩余期数 (月)', { min: 1, step: 1 }),
    field('paidMonths', '已还期数 (月)', { min: 0, step: 1 }),
    field('prepaymentAmount', '计划提前还款金额'),
  ],
  'car-loan': [
    field('principal', '贷款金额'),
    field('rate', '年利率 (%)'),
    field('months', '还款期数 (月)', { min: 1, step: 1 }),
  ],
  'car-purchase': [
    field('carPrice', '车辆价格'),
    field('downPayment', '首付款'),
    field('taxRate', '购置税估算比例 (%)'),
    field('insuranceCost', '保险费用'),
    field('otherCost', '其他费用'),
  ],
  'car-insurance': [
    field('compulsory', '交强险'),
    field('commercial', '商业险'),
    field('vehicleVesselTax', '车船税'),
    field('otherInsurance', '其他保险费用'),
  ],
  'credit-card-apr': [
    field('principal', '分期本金'),
    field('installments', '分期期数', { min: 1, step: 1 }),
    field('oneTimeFee', '一次性手续费'),
    field('monthlyFee', '每期手续费'),
  ],
  'fund-return': [
    field('principal', '投入金额'),
    field('price', '赎回到账金额'),
    field('oneTimeFee', '其他费用'),
  ],
  'stock-fee': [
    field('price', '成交金额'),
    field('commissionRate', '佣金比例 (%)'),
    field('stampRate', '印花税比例 (%)'),
    field('transferRate', '过户费比例 (%)'),
  ],
  'bond-yield': [
    field('faceValue', '债券面值'),
    field('couponRate', '票面年利率 (%)'),
    field('purchasePrice', '买入价格'),
    field('holdYears', '持有年限', { min: 0.01 }),
  ],
  'fx-convert': [
    field('principal', '原币金额'),
    field('exchangeRate', '汇率（目标币 / 原币）'),
  ],
  'gold-convert': [
    field('quantity', '克重 (克)'),
    field('purity', '纯度 (%)', { max: 100 }),
    field('unitPrice', '每克单价'),
  ],
  'income-tax': [
    field('monthlyIncome', '月收入'),
    field('deduction', '每月社保公积金等扣除'),
    field('extraDeduction', '每月专项附加扣除'),
  ],
  vat: [
    field('taxAmount', '含税金额'),
    field('taxRate', '税率 (%)'),
  ],
  'social-insurance': [
    field('salary', '缴费基数'),
    field('contributionRate', '个人缴费比例 (%)'),
    field('employerRate', '单位缴费比例 (%)'),
  ],
  pension: [
    field('currentPension', '当前月养老金估算值'),
    field('rate', '年增长假设 (%)'),
    field('yearsToRetire', '估算年数', { min: 0 }),
  ],
  'housing-fund': [
    field('principal', '贷款金额'),
    field('rate', '年利率 (%)'),
    field('months', '还款期数 (月)', { min: 1, step: 1 }),
  ],
  'mortgage-tax': [
    field('taxAmount', '计税金额'),
    field('taxRate', '适用税率 (%)'),
  ],
  'litigation-fee': [field('disputeAmount', '诉讼标的金额')],
  'overdue-interest': [
    field('principal', '欠款本金'),
    field('dailyRate', '日利率 (%)'),
    field('days', '逾期天数', { min: 0, step: 1 }),
  ],
  'liquidated-damages': [
    field('contractAmount', '合同金额'),
    field('damagesRate', '约定比例 (%)'),
  ],
  'worker-compensation': [
    field('salary', '本人工资月平均值'),
    field('disabilityLevel', '伤残等级 (1–10)', { min: 1, max: 10, step: 1 }),
  ],
  'law-fee': [
    field('disputeAmount', '争议金额'),
    field('arbitrationRate', '参考费率 (%)'),
  ],
  'currency-uppercase': [field('taxAmount', '人民币金额')],
};

export function getCalculatorFields(toolId: string): CalculatorField[] {
  return common[toolId] ?? [];
}

const dec = (value: string | boolean | undefined, label: string) => {
  if (value === undefined || value === '' || value === false) {
    throw new Error(`请填写“${label}”。`);
  }
  const parsed = new Decimal(String(value));
  if (!parsed.isFinite() || parsed.isNegative()) throw new Error(`“${label}”需要是有效的非负数字。`);
  return parsed;
};

const rounded = (value: Decimal) => value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);
const payment = (principal: Decimal, monthlyRate: Decimal, months: Decimal) => {
  if (months.lte(0)) throw new Error('期限必须大于 0。');
  if (monthlyRate.eq(0)) return principal.div(months);
  const factor = Decimal.pow(monthlyRate.plus(1), months);
  return principal.mul(monthlyRate).mul(factor).div(factor.minus(1));
};

function cumulativeIncomeTax(annualTaxableIncome: Decimal): Decimal {
  const brackets: Array<[number, number, number]> = [
    [0, 36000, 0.03],
    [36000, 144000, 0.1],
    [144000, 300000, 0.2],
    [300000, 420000, 0.25],
    [420000, 660000, 0.3],
    [660000, 960000, 0.35],
    [960000, Number.POSITIVE_INFINITY, 0.45],
  ];
  let tax = new Decimal(0);
  for (const [lower, upper, rate] of brackets) {
    if (annualTaxableIncome.lte(lower)) break;
    const taxableInBracket = Decimal.min(annualTaxableIncome, upper).minus(lower);
    tax = tax.plus(taxableInBracket.mul(rate));
  }
  return tax;
}

function litigationFee(amount: Decimal): Decimal {
  const tiers: Array<[number, number, number]> = [
    [0, 10000, 0],
    [10000, 100000, 0.025],
    [100000, 200000, 0.02],
    [200000, 500000, 0.015],
    [500000, 1000000, 0.01],
    [1000000, 2000000, 0.009],
    [2000000, 5000000, 0.008],
    [5000000, 10000000, 0.007],
    [10000000, 20000000, 0.006],
    [20000000, Number.POSITIVE_INFINITY, 0.005],
  ];
  let total = new Decimal(50);
  for (const [lower, upper, rate] of tiers) {
    if (amount.lte(lower) || rate === 0) continue;
    total = total.plus(Decimal.min(amount, upper).minus(lower).mul(rate));
  }
  return total;
}

function toChineseCurrency(value: Decimal): string {
  const amount = value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  if (amount.isNegative() || amount.gte(1000000000000)) {
    throw new Error('金额请填写 0 到 999,999,999,999.99 之间的数值。');
  }
  const digits = '零壹贰叁肆伍陆柒捌玖';
  const units = ['', '拾', '佰', '仟'];
  const sections = ['', '万', '亿'];
  const integer = amount.trunc().toFixed(0);
  const chunks: string[] = [];
  for (let i = 0; i < integer.length; i += 4) {
    chunks.unshift(integer.slice(Math.max(0, integer.length - i - 4), integer.length - i));
  }
  let result = '';
  chunks.forEach((chunk, index) => {
    const padded = chunk.padStart(4, '0');
    let section = '';
    let zeroPending = false;
    for (let i = 0; i < 4; i++) {
      const digit = Number(padded[i]);
      if (digit === 0) zeroPending = section.length > 0;
      else {
        if (zeroPending) section += '零';
        section += digits[digit] + units[3 - i];
        zeroPending = false;
      }
    }
    if (section) result += section + sections[chunks.length - index - 1];
  });
  const fraction = amount.mod(1).mul(100).toDecimalPlaces(0).toNumber();
  const jiao = Math.floor(fraction / 10);
  const fen = fraction % 10;
  const fractionText = fraction === 0
    ? '整'
    : jiao === 0
      ? `零${digits[fen]}分`
      : `${digits[jiao]}角${fen ? `${digits[fen]}分` : ''}`;
  return `${result || '零'}元${fractionText}`;
}

export function calculate(toolId: string, options: Record<string, string | boolean>): string {
  const annualRate = options.rate === undefined ? new Decimal(0) : dec(options.rate, '年利率').div(100);
  switch (toolId) {
    case 'compound-interest': {
      const principal = dec(options.principal, '本金');
      const years = dec(options.years, '期限');
      const total = principal.mul(Decimal.pow(annualRate.plus(1), years));
      return `本息合计：${rounded(total)}\n利息：${rounded(total.minus(principal))}`;
    }
    case 'investment': {
      const monthly = dec(options.monthly, '每月投入');
      const years = dec(options.years, '投资年限');
      const periods = years.mul(12);
      const invested = monthly.mul(periods);
      const monthlyRate = Decimal.pow(annualRate.plus(1), new Decimal(1).div(12)).minus(1);
      const total = monthlyRate.eq(0)
        ? invested
        : monthly.mul(Decimal.pow(monthlyRate.plus(1), periods).minus(1)).div(monthlyRate).mul(monthlyRate.plus(1));
      return `累计投入：${rounded(invested)}\n估算终值：${rounded(total)}\n估算收益：${rounded(total.minus(invested))}\n按每期月末投入与固定年化假设估算。`;
    }
    case 'education-fund': {
      const monthly = dec(options.monthly, '每月投入');
      const years = dec(options.years, '储蓄年限');
      const periods = years.mul(12);
      const invested = monthly.mul(periods);
      const monthlyRate = Decimal.pow(annualRate.plus(1), new Decimal(1).div(12)).minus(1);
      const total = monthlyRate.eq(0)
        ? invested
        : monthly.mul(Decimal.pow(monthlyRate.plus(1), periods).minus(1)).div(monthlyRate).mul(monthlyRate.plus(1));
      return `累计储蓄：${rounded(invested)}\n估算终值：${rounded(total)}\n按固定收益假设估算，不代表实际投资回报。`;
    }
    case 'deposit': {
      const principal = dec(options.principal, '存款本金');
      const interest = principal.mul(annualRate).mul(dec(options.years, '存款年限'));
      return `利息：${rounded(interest)}\n本息合计：${rounded(principal.plus(interest))}\n按单利估算。`;
    }
    case 'loan-payment':
    case 'car-loan':
    case 'housing-fund': {
      const principal = dec(options.principal, '贷款金额');
      const months = dec(options.months, '还款期数');
      const monthly = payment(principal, annualRate.div(12), months);
      return `估算月供：${rounded(monthly)}\n还款总额：${rounded(monthly.mul(months))}\n总利息：${rounded(monthly.mul(months).minus(principal))}\n按等额本息估算。`;
    }
    case 'home-affordability': {
      const income = dec(options.monthlyIncome, '家庭月收入');
      const debt = dec(options.existingDebtPayment, '现有月负债');
      const ratio = dec(options.paymentRatio, '月供比例');
      if (ratio.gt(100)) throw new Error('月供比例不能超过 100%。');
      const months = dec(options.months, '贷款期数');
      const affordablePayment = Decimal.max(income.mul(ratio).div(100).minus(debt), 0);
      const monthlyRate = annualRate.div(12);
      const factor = Decimal.pow(monthlyRate.plus(1), months);
      const capacity = monthlyRate.eq(0)
        ? affordablePayment.mul(months)
        : affordablePayment.mul(factor.minus(1)).div(monthlyRate.mul(factor));
      return `月供预算估算：${rounded(affordablePayment)}\n可承受贷款额估算：${rounded(capacity)}\n未计首付、收入认定、负债规则和银行审批。`;
    }
    case 'car-purchase': {
      const price = dec(options.carPrice, '车辆价格');
      const down = dec(options.downPayment, '首付款');
      const tax = price.mul(dec(options.taxRate, '购置税比例')).div(100);
      const insurance = dec(options.insuranceCost, '保险费用');
      const other = dec(options.otherCost, '其他费用');
      return `购置税估算：${rounded(tax)}\n首期总支出估算：${rounded(down.plus(tax).plus(insurance).plus(other))}\n剩余车款估算：${rounded(Decimal.max(price.minus(down), 0))}\n未计牌照、贷款费用和地方差异。`;
    }
    case 'car-insurance': {
      const total = dec(options.compulsory, '交强险')
        .plus(dec(options.commercial, '商业险'))
        .plus(dec(options.vehicleVesselTax, '车船税'))
        .plus(dec(options.otherInsurance, '其他保险费用'));
      return `年度费用合计：${rounded(total)}\n按用户输入金额汇总。`;
    }
    case 'early-repayment': {
      const principal = dec(options.principal, '剩余本金');
      const rate = annualRate.div(12);
      const months = dec(options.months, '剩余期数');
      const paidMonths = dec(options.paidMonths, '已还期数');
      const prepayment = dec(options.prepaymentAmount, '提前还款金额');
      if (paidMonths.gte(months)) throw new Error('已还期数必须少于剩余期数。');
      const currentPayment = payment(principal, rate, months);
      const balance = rate.eq(0)
        ? principal.mul(months.minus(paidMonths)).div(months)
        : principal.mul(Decimal.pow(rate.plus(1), months).minus(Decimal.pow(rate.plus(1), paidMonths)))
            .div(Decimal.pow(rate.plus(1), months).minus(1));
      const remaining = Decimal.max(balance.minus(prepayment), 0);
      const newPayment = payment(remaining, rate, months.minus(paidMonths));
      return `当前月供估算：${rounded(currentPayment)}\n提前还款后余额：${rounded(remaining)}\n保持剩余期限时的新月供：${rounded(newPayment)}\n未计银行违约金与实际结算规则。`;
    }
    case 'credit-card-apr': {
      const principal = dec(options.principal, '分期本金');
      const count = dec(options.installments, '分期期数');
      if (count.lte(0)) throw new Error('分期期数必须大于 0。');
      const total = principal.plus(dec(options.oneTimeFee, '一次性手续费'))
        .plus(dec(options.monthlyFee, '每期手续费').mul(count));
      return `估算总支付：${rounded(total)}\n费用合计：${rounded(total.minus(principal))}\n这是费用总额估算，不是监管口径的实际年化利率。`;
    }
    case 'fund-return': {
      const invested = dec(options.principal, '投入金额');
      const returned = dec(options.price, '赎回到账金额');
      const pnl = returned.minus(invested).minus(dec(options.oneTimeFee, '其他费用'));
      return `估算盈亏：${rounded(pnl)}\n收益率：${invested.eq(0) ? '无法计算' : `${rounded(pnl.div(invested).mul(100))}%`}`;
    }
    case 'stock-fee': {
      const amount = dec(options.price, '成交金额');
      const percent = dec(options.commissionRate, '佣金比例')
        .plus(dec(options.stampRate, '印花税比例'))
        .plus(dec(options.transferRate, '过户费比例'));
      return `估算交易费用：${rounded(amount.mul(percent).div(100))}\n费率请按实际市场和券商规则填写。`;
    }
    case 'bond-yield': {
      const faceValue = dec(options.faceValue, '债券面值');
      const purchase = dec(options.purchasePrice, '买入价格');
      const years = dec(options.holdYears, '持有年限');
      if (years.eq(0) || purchase.eq(0)) throw new Error('持有年限和买入价格必须大于 0。');
      const coupon = faceValue.mul(dec(options.couponRate, '票面利率')).div(100).mul(years);
      const gain = coupon.plus(faceValue.minus(purchase));
      return `估算持有收益：${rounded(gain)}\n简化年化收益率：${rounded(gain.div(years).div(purchase).mul(100))}%\n未考虑税费、再投资和现金流时点。`;
    }
    case 'fx-convert': {
      const amount = dec(options.principal, '原币金额');
      const rate = dec(options.exchangeRate, '汇率');
      return `换算结果：${rounded(amount.mul(rate))}\n按输入汇率计算，不含手续费。`;
    }
    case 'gold-convert': {
      const quantity = dec(options.quantity, '克重');
      const purity = dec(options.purity, '纯度');
      if (purity.gt(100)) throw new Error('纯度不能超过 100%。');
      return `估算金额：${rounded(quantity.mul(purity).div(100).mul(dec(options.unitPrice, '每克单价')))}\n不含加工费。`;
    }
    case 'income-tax': {
      const annualIncome = dec(options.monthlyIncome, '月收入').mul(12);
      const annualDeductions = dec(options.deduction, '每月扣除').plus(dec(options.extraDeduction, '专项附加扣除')).mul(12);
      const taxable = Decimal.max(annualIncome.minus(60000).minus(annualDeductions), 0);
      return `年度应纳税所得额简化估算：${rounded(taxable)}\n年度个税估算：${rounded(cumulativeIncomeTax(taxable))}\n未覆盖全部专项扣除、累计预扣和年度汇算规则。`;
    }
    case 'vat': {
      const gross = dec(options.taxAmount, '含税金额');
      const rate = dec(options.taxRate, '税率').div(100);
      if (rate.eq(0)) return `税额：0.00\n不含税金额：${rounded(gross)}`;
      const tax = gross.mul(rate).div(rate.plus(1));
      return `含税金额中的税额：${rounded(tax)}\n不含税金额：${rounded(gross.minus(tax))}`;
    }
    case 'social-insurance': {
      const salary = dec(options.salary, '缴费基数');
      const personal = salary.mul(dec(options.contributionRate, '个人比例')).div(100);
      const employer = salary.mul(dec(options.employerRate, '单位比例')).div(100);
      return `个人缴费估算：${rounded(personal)}\n单位缴费估算：${rounded(employer)}\n基数和比例因地区而异，请按当地政策填写。`;
    }
    case 'pension': {
      const current = dec(options.currentPension, '当前养老金估算值');
      const years = dec(options.yearsToRetire, '估算年数');
      return `按固定增长假设估算：${rounded(current.mul(Decimal.pow(annualRate.plus(1), years)))}\n这不是官方养老金核定结果。`;
    }
    case 'mortgage-tax': {
      const amount = dec(options.taxAmount, '计税金额');
      return `估算税额：${rounded(amount.mul(dec(options.taxRate, '适用税率')).div(100))}\n实际税率及优惠资格以当地规定为准。`;
    }
    case 'litigation-fee': {
      const amount = dec(options.disputeAmount, '诉讼标的金额');
      return `分段估算受理费：${rounded(litigationFee(amount))}\n不含其他费用，案件类型和减免情形会影响实际金额。`;
    }
    case 'law-fee': {
      const amount = dec(options.disputeAmount, '争议金额');
      const rate = dec(options.arbitrationRate, '参考费率');
      return `按输入比例估算：${rounded(amount.mul(rate).div(100))}\n仲裁收费标准取决于机构和案件类型，请以受理机构公示为准。`;
    }
    case 'overdue-interest': {
      const principal = dec(options.principal, '欠款本金');
      const dailyRate = dec(options.dailyRate, '日利率');
      const days = dec(options.days, '逾期天数');
      return `估算逾期利息：${rounded(principal.mul(dailyRate).div(100).mul(days))}`;
    }
    case 'liquidated-damages': {
      const amount = dec(options.contractAmount, '合同金额');
      const rate = dec(options.damagesRate, '约定比例');
      return `估算违约金：${rounded(amount.mul(rate).div(100))}\n是否适用及金额以合同约定和法律认定为准。`;
    }
    case 'worker-compensation': {
      const salary = dec(options.salary, '本人工资月平均值');
      const level = Number(dec(options.disabilityLevel, '伤残等级').toFixed(0));
      if (!Number.isInteger(level) || level < 1 || level > 10) throw new Error('伤残等级请输入 1 到 10 的整数。');
      const monthsByLevel = [0, 27, 25, 23, 21, 18, 16, 13, 11, 9, 7];
      return `一次性伤残补助金参考：${rounded(salary.mul(monthsByLevel[level]))}\n简化估算，不含地区待遇差异及其他项目。`;
    }
    case 'currency-uppercase':
      return toChineseCurrency(dec(options.taxAmount, '人民币金额'));
    default:
      throw new Error('这个计算器暂未配置计算规则。');
  }
}
