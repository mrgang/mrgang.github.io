import {
  Braces,
  Calculator,
  Clock3,
  Code2,
  FileImage,
  FileJson2,
  Fingerprint,
  Image,
  Languages,
  Link2,
  Palette,
  QrCode,
  Regex,
  ShieldCheck,
  Table2,
  Type,
  WandSparkles,
} from 'lucide-vue-next';

export type ToolKind =
  | 'json'
  | 'text'
  | 'converter'
  | 'generator'
  | 'image'
  | 'calculator'
  | 'reference'
  | 'markdown'
  | 'qr'
  | 'regex'
  | 'date'
  | 'color';

export interface ToolDefinition {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  category: string;
  kind: ToolKind;
  keywords: string[];
  icon: typeof Braces;
  localOnly?: boolean;
}

export const categories = [
  { id: 'dev', name: '开发工具', description: '整理、转换和检查常见开发数据。' },
  { id: 'media', name: '文件与图像', description: '在本地处理图片和文件，不用上传。' },
  { id: 'reference', name: '速查与文本', description: '随手可用的文本处理和开发参考。' },
  { id: 'finance', name: '财务计算', description: '按输入参数计算，不替代专业建议。' },
  { id: 'life', name: '生活与法律', description: '常用生活、税费和费用估算。' },
];

const definition = (
  id: string,
  name: string,
  description: string,
  categoryId: string,
  kind: ToolKind,
  icon: typeof Braces,
  keywords: string[] = [],
): ToolDefinition => ({
  id,
  name,
  description,
  categoryId,
  category: categories.find((category) => category.id === categoryId)?.name ?? '',
  kind,
  icon,
  keywords,
  localOnly: true,
});

export const tools: ToolDefinition[] = [
  definition('json-format', 'JSON 工作台', '校验、格式化、压缩并浏览 JSON 树。', 'dev', 'json', FileJson2, ['json 格式化 json viewer json editor json sort']),
  definition('json-field-picker', 'JSON 字段选择', '勾选对象、数组与多级结构中的字段，生成筛选后的 JSON。', 'dev', 'json', Braces, ['json select fields filter projection']),
  definition('json-to-yaml', 'JSON / YAML 转换', '在 JSON 和 YAML 之间转换结构化数据。', 'dev', 'converter', Braces, ['yaml json']),
  definition('json-to-typescript', 'JSON 转 TypeScript', '从 JSON 样例生成 TypeScript 类型声明。', 'dev', 'converter', Code2, ['typescript interface']),
  definition('sql-to-json', 'SQL 转 JSON', '将常见 INSERT 语句解析为 JSON 记录。', 'dev', 'converter', Braces, ['insert sql']),
  definition('sql-to-layui', 'SQL 转表格列配置', '从 CREATE TABLE 语句生成 Layui 表格列配置。', 'dev', 'converter', Table2, ['layui sql']),
  definition('ascii-code', '文本 / ASCII 编码', '在文本和 Unicode 码点表示之间转换。', 'dev', 'converter', Type, ['ascii native codepoint']),
  definition('ipv4-mapped-ipv6', 'IPv4 转映射 IPv6', '将 IPv4 地址写成 IPv4-mapped IPv6 地址。', 'dev', 'converter', Link2, ['ipv4 ipv6']),
  definition('text-diff', '文本对比', '并排比较两段文本，快速定位不同。', 'dev', 'text', Table2, ['diff compare']),
  definition('url-codec', 'URL 编码解码', '编码或解码 URL 组件。', 'dev', 'converter', Link2, ['url encode decode']),
  definition('base64', 'Base64 转换', '在文本和 Base64 之间转换。', 'dev', 'converter', Braces, ['base64 encode decode']),
  definition('html-escape', 'HTML 转义', '转义或还原 HTML 特殊字符。', 'dev', 'converter', Code2, ['html escape']),
  definition('jwt-decode', 'JWT 解码', '在本地查看 JWT header 和 payload，不验证签名。', 'dev', 'text', ShieldCheck, ['jwt token']),
  definition('hash', '文本 Hash', '计算 SHA-1、SHA-256、SHA-384 或 SHA-512。', 'dev', 'generator', Fingerprint, ['sha checksum']),
  definition('uuid', 'UUID 生成器', '生成随机 UUID v4。', 'dev', 'generator', Fingerprint, ['guid']),
  definition('number-base', '进制转换', '在二、八、十、十六进制之间转换整数。', 'dev', 'converter', Calculator, ['hex binary radix']),
  definition('timestamp', '时间戳转换', '转换 Unix 秒/毫秒时间戳与本地日期。', 'dev', 'date', Clock3, ['unix date']),
  definition('cron', 'Cron 说明器', '解析常见五段式 Cron 表达式并解释字段。', 'dev', 'text', Clock3, ['crontab schedule']),
  definition('regex', '正则测试器', '用浏览器原生正则匹配文本并显示捕获组。', 'dev', 'regex', Regex, ['regexp']),
  definition('markdown', 'Markdown 预览', '编写 Markdown 并即时预览安全 HTML。', 'dev', 'markdown', Type, ['md preview']),
  definition('qr', '二维码生成器', '将文本或网址生成可下载的二维码。', 'dev', 'qr', QrCode, ['qrcode']),
  definition('color', '颜色转换器', '在 HEX、RGB、HSL 格式间转换颜色。', 'dev', 'color', Palette, ['rgb hex hsl']),
  definition('html-format', 'HTML / JS 格式化', '整理 HTML 或 JavaScript 的缩进。', 'dev', 'text', Code2, ['javascript beautify']),
  definition('css-format', 'CSS 格式化', '整理 CSS 规则和缩进。', 'dev', 'text', Code2, ['css minify']),
  definition('xml-format', 'XML 格式化', '校验并格式化 XML。', 'dev', 'text', Code2, ['xml formatter']),
  definition('sql-format', 'SQL 格式化', '格式化常见 SQL 查询语句。', 'dev', 'text', Code2, ['sql']),
  definition('unicode', 'Unicode 转换', '在 Unicode 转义和可读文本间转换。', 'dev', 'converter', Languages, ['unicode']),
  definition('hex-string', '十六进制字符串', '在十六进制字节和文本间转换。', 'dev', 'converter', Braces, ['hex bytes']),
  definition('lorem', 'Lorem Ipsum', '生成指定段落数的占位文本。', 'dev', 'generator', WandSparkles, ['placeholder']),
  definition('password', '密码生成器', '在本地生成可配置长度的随机密码。', 'dev', 'generator', ShieldCheck, ['random secret']),
  definition('image-editor', '图片编辑器', '本地裁剪、旋转、调整色彩与尺寸，并导出常用图片格式。', 'media', 'image', Image, ['crop rotate filter image editor']),
  definition('image-compress', '图片压缩', '在浏览器中压缩 JPEG、PNG 或 WebP 图片。', 'media', 'image', Image, ['image resize webp']),
  definition('image-resize', '图片缩放', '在浏览器中调整图片尺寸并下载结果。', 'media', 'image', Image, ['image dimension resize']),
  definition('image-convert', '图片格式转换', '在浏览器中转换 PNG、JPEG 和 WebP 图片。', 'media', 'image', Image, ['image format']),
  definition('image-exif', '图片信息查看', '查看图片尺寸、格式和可读 EXIF 元信息。', 'media', 'image', FileImage, ['exif metadata']),
  definition('image-base64', '图片 / Base64', '在图片文件和 Data URL 之间转换。', 'media', 'image', FileImage, ['data uri']),
  definition('json-schema', 'JSON Schema 检查', '根据 JSON 样例生成基础 JSON Schema。', 'reference', 'json', Braces, ['schema']),
  definition('jsonpath', 'JSONPath 查询', '按简单 JSONPath 表达式从 JSON 中提取值。', 'reference', 'json', Braces, ['query']),
  definition('http-reference', 'HTTP 状态码速查', '查询常见 HTTP 状态码及含义。', 'reference', 'reference', Table2, ['http status']),
  definition('http-headers', 'HTTP 请求头速查', '查询常见 HTTP 请求与响应头字段。', 'reference', 'reference', Table2, ['http header']),
  definition('http-methods', 'HTTP 方法速查', '查询常见 HTTP 方法及其语义。', 'reference', 'reference', Table2, ['http method']),
  definition('android-manifest', 'Android Manifest 速查', '查看常见 Android Manifest 元素用途。', 'reference', 'reference', Table2, ['android manifest']),
  definition('port-reference', '常用端口速查', '查询常见网络服务端口和用途。', 'reference', 'reference', Table2, ['tcp udp']),
  definition('public-dns', '公共 DNS 速查', '查看常见公共 DNS 服务地址。', 'reference', 'reference', Table2, ['dns ipv6']),
  definition('country-code', '国家与区号速查', '查询常见国家代码和国际电话区号。', 'reference', 'reference', Table2, ['country calling code']),
  definition('text-case', '文本大小写', '转换大写、小写、标题式及驼峰命名。', 'reference', 'text', Type, ['case camel']),
  definition('text-info', '文本分析', '统计字符、单词、行数和 UTF-8 字节数。', 'reference', 'text', Type, ['count length']),
  definition('simplified-traditional', '简繁体转换', '使用内置常见字映射转换简体与繁体。', 'reference', 'converter', Languages, ['chinese']),
  definition('currency-uppercase', '人民币大写', '将人民币金额转换为中文大写金额。', 'life', 'calculator', Calculator, ['rmb chinese money']),
  definition('compound-interest', '复利计算器', '估算单笔本金按固定利率增长的结果。', 'finance', 'calculator', Calculator, ['compound interest']),
  definition('investment', '定投计算器', '估算定期投入在固定收益假设下的终值。', 'finance', 'calculator', Calculator, ['dca fund']),
  definition('education-fund', '教育储蓄估算', '按目标金额、周期和固定收益假设估算定投。', 'finance', 'calculator', Calculator, ['education savings']),
  definition('deposit', '存款利息计算器', '计算本金、年利率和期限对应的利息。', 'finance', 'calculator', Calculator, ['deposit interest']),
  definition('loan-payment', '贷款月供计算器', '计算等额本息月供、总利息和还款总额。', 'finance', 'calculator', Calculator, ['mortgage loan']),
  definition('home-affordability', '购房能力估算', '按收入、月供比例和利率估算可承受贷款额。', 'finance', 'calculator', Calculator, ['home affordability']),
  definition('early-repayment', '提前还款比较', '比较缩短期限与降低月供的估算差异。', 'finance', 'calculator', Calculator, ['loan prepayment']),
  definition('car-loan', '车贷计算器', '根据贷款额、利率和期限估算车贷月供。', 'finance', 'calculator', Calculator, ['auto loan']),
  definition('car-purchase', '购车总成本估算', '汇总车价、首付、保险及用户输入的其他费用。', 'finance', 'calculator', Calculator, ['car purchase']),
  definition('car-insurance', '车险费用估算', '汇总交强险、商业险和其他用户输入费用。', 'finance', 'calculator', Calculator, ['car insurance']),
  definition('credit-card-apr', '分期实际年化', '按期数和手续费估算分期资金成本。', 'finance', 'calculator', Calculator, ['credit card installment']),
  definition('fund-return', '基金收益计算器', '根据买入、卖出和费用估算投资盈亏。', 'finance', 'calculator', Calculator, ['fund']),
  definition('stock-fee', '股票交易费用', '按佣金、印花税和过户费估算交易成本。', 'finance', 'calculator', Calculator, ['stock commission']),
  definition('bond-yield', '债券收益率估算', '按买入价、面值、票息和持有期估算收益率。', 'finance', 'calculator', Calculator, ['bond']),
  definition('fx-convert', '外汇换算', '用用户输入的汇率换算金额，不查询实时汇率。', 'finance', 'calculator', Calculator, ['currency exchange']),
  definition('gold-convert', '黄金价格换算', '按克重、纯度和用户输入单价估算价格。', 'finance', 'calculator', Calculator, ['gold']),
  definition('income-tax', '个人所得税估算', '按用户填写的收入和扣除项进行简化估算。', 'finance', 'calculator', Calculator, ['tax china']),
  definition('vat', '增值税计算器', '按税率和含税状态换算税额及金额。', 'finance', 'calculator', Calculator, ['vat']),
  definition('social-insurance', '五险一金估算', '按用户输入比例估算个人与单位缴费。', 'finance', 'calculator', Calculator, ['social insurance']),
  definition('pension', '养老金估算', '按输入参数估算未来养老金，不代表官方核定结果。', 'finance', 'calculator', Calculator, ['retirement']),
  definition('housing-fund', '公积金贷款估算', '估算公积金贷款月供及总利息。', 'finance', 'calculator', Calculator, ['provident fund']),
  definition('mortgage-tax', '房产契税估算', '按用户输入的计税金额和税率估算契税。', 'finance', 'calculator', Calculator, ['property tax']),
  definition('litigation-fee', '诉讼费用估算', '按分段费率估算财产案件受理费用。', 'life', 'calculator', Calculator, ['court fee']),
  definition('overdue-interest', '逾期利息计算', '按本金、日利率和逾期天数估算利息。', 'life', 'calculator', Calculator, ['late interest']),
  definition('liquidated-damages', '违约金计算器', '按约定比例或金额进行简单估算。', 'life', 'calculator', Calculator, ['damages']),
  definition('worker-compensation', '工伤待遇估算', '按用户填写的工资和伤残等级提供粗略估算。', 'life', 'calculator', Calculator, ['work injury']),
  definition('law-fee', '仲裁费用估算', '根据争议金额估算仲裁费用参考值。', 'life', 'calculator', Calculator, ['arbitration']),
  definition('calendar', '公历 / 农历日期', '显示公历日期与本地时区信息。', 'life', 'date', Clock3, ['calendar lunar']),
  definition('lottie-viewer', 'Lottie 查看器', '预览本地 JSON 动画文件。', 'media', 'image', WandSparkles, ['animation']),
];

export function getToolById(id: string | undefined) {
  return tools.find((tool) => tool.id === id);
}
