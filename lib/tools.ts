import type { ToolSeoContent } from './seo';

export type MarketToolGroupId = 'pulse' | 'screen' | 'portfolio' | 'research';

export interface MarketToolGroup {
  readonly id: MarketToolGroupId;
  readonly title: string;
  readonly description: string;
  readonly defaultOpen: boolean;
}

export interface MarketToolDef {
  readonly slug: string;
  readonly name: string;
  readonly shortName: string;
  readonly group: MarketToolGroupId;
  readonly tagline: string;
  readonly description: string;
  readonly keywords: readonly string[];
  readonly icon:
    | 'gauge'
    | 'activity'
    | 'calendar'
    | 'filter'
    | 'eye'
    | 'scale'
    | 'percent'
    | 'layers'
    | 'trending-down'
    | 'pie-chart'
    | 'coins'
    | 'file-text'
    | 'book-open'
    | 'flask';
  readonly hasAi?: boolean;
  readonly seo: ToolSeoContent;
}

export const MARKET_GROUPS: readonly MarketToolGroup[] = [
  {
    id: 'pulse',
    title: 'Market pulse',
    description: 'India fear/greed mood, valuation timing verdict, and upcoming IPO grey market premiums.',
    defaultOpen: true,
  },
  {
    id: 'screen',
    title: 'Screen & compare',
    description:
      'Filter 2,000+ NSE stocks, score a value watchlist, and compare real charges across 30 Indian brokers.',
    defaultOpen: true,
  },
  {
    id: 'portfolio',
    title: 'Portfolio tools',
    description:
      'Calculate XIRR from CAS/CSV, check mutual fund overlap, expense ratio drag, allocation drift and dividend yield.',
    defaultOpen: true,
  },
  {
    id: 'research',
    title: 'Research & glossary',
    description:
      'Curated fund factsheet summaries, client-side factsheet AI helper, and an Indian market ratio glossary.',
    defaultOpen: false,
  },
];

export const MARKET_TOOLS: readonly MarketToolDef[] = [
  {
    slug: 'mmi',
    name: 'Market Mood Index (MMI)',
    shortName: 'Market Mood (MMI)',
    group: 'pulse',
    tagline: 'India 0–100 fear and greed gauge with historical trend and contrarian zone bands.',
    description:
      'Track India Market Mood Index (MMI) fear and greed zones (<30 Extreme Fear, 30–50 Fear, 50–70 Greed, >70 Extreme Greed) with Nifty 50, India VIX, FII positioning and 116-day history.',
    keywords: ['market mood index', 'india fear greed index', 'tickertape mmi', 'nifty sentiment'],
    icon: 'gauge',
    seo: {
      howToTitle: 'How to read the India Market Mood Index',
      steps: [
        {
          title: 'Check the current MMI score and zone',
          text: 'Scores below 30 indicate Extreme Fear, 30 to 50 indicate Fear, 50 to 70 indicate Greed, and above 70 indicate Extreme Greed.',
        },
        {
          title: 'Compare against prior windows',
          text: 'Review yesterday, last week, last month, and last year readings to see whether sentiment is rising or cooling.',
        },
        {
          title: 'Inspect the multi-month trend chart',
          text: 'Use the interactive history chart to spot sustained extremes instead of reacting to single-day noise.',
        },
      ],
      faqs: [
        {
          question: 'What is the Market Mood Index (MMI) in India?',
          answer:
            'MMI is a 0 to 100 sentiment gauge for Indian equities derived from FII positioning, volatility, momentum, market breadth, and gold demand.',
        },
        {
          question: 'Does Extreme Greed mean I should sell all my SIPs?',
          answer:
            'No. MMI is a contrarian sentiment indicator best used for pacing lump-sum deployment, not for stopping disciplined SIPs. This tool is for education, not investment advice.',
        },
      ],
    },
  },
  {
    slug: 'nifty-signal',
    name: 'Nifty Valuation Signal',
    shortName: 'Nifty Signal',
    group: 'pulse',
    tagline: 'Composite Nifty 50 PE, Nifty 500 PE, Buffett indicator and MMI timing score.',
    description:
      'Evaluate Indian equity valuations using Nifty 50 PE, Nifty 500 PE, Buffett Indicator (Market Cap to GDP), Midcap/Smallcap PE and MMI with customizable weights and lowest-PE Nifty 500 stocks.',
    keywords: [
      'nifty 50 pe',
      'buffett indicator india',
      'nifty valuation signal',
      'is it good time to invest',
    ],
    icon: 'activity',
    seo: {
      howToTitle: 'How to use the Nifty Valuation Signal',
      steps: [
        {
          title: 'Read the composite verdict',
          text: 'Scores 70+ map to Strong Buy, 55–69 to Accumulate, 40–54 to Hold / SIP-Only, and below 40 to Caution.',
        },
        {
          title: 'Inspect each indicator',
          text: 'Compare Nifty 50 PE, Nifty 500 PE, Midcap/Smallcap PE against their 5-year medians alongside the Buffett Indicator and MMI.',
        },
        {
          title: 'Test your own factor weights',
          text: 'Adjust the valuation and sentiment sliders to recompute the composite score in your browser.',
        },
      ],
      faqs: [
        {
          question: 'How is the Nifty Signal composite score calculated?',
          answer:
            'By default it weights Nifty 50 PE (38%), Buffett Indicator (24%), Market Mood Index (19%), Nifty 500 PE (14%) and news sentiment (5%), renormalized across the indicators that have a score.',
        },
        {
          question: 'Are missing indicators guessed or fabricated?',
          answer: 'Never. Any unavailable source is shown as n/a and excluded from the weighted average.',
        },
      ],
    },
  },
  {
    slug: 'ipo',
    name: 'India IPO GMP Calendar',
    shortName: 'IPO GMP Calendar',
    group: 'pulse',
    tagline: 'Track Mainboard and SME IPO grey market premiums, price bands and listing estimates.',
    description:
      'Filter open, upcoming, and closed Indian Mainboard and SME IPOs by GMP percentage, status, and board type, plus estimate potential listing gains per lot entirely in your browser.',
    keywords: ['india ipo gmp', 'ipo grey market premium', 'mainboard ipo calendar', 'sme ipo gmp'],
    icon: 'calendar',
    seo: {
      howToTitle: 'How to evaluate Indian IPOs with the GMP calendar',
      steps: [
        {
          title: 'Filter by status and board',
          text: 'Narrow the table to Open or Upcoming issues and switch between Mainboard and SME (NSE Emerge / BSE SME) IPOs.',
        },
        {
          title: 'Set a minimum GMP threshold',
          text: 'Use the GMP % filter (for example 5% or 15%) to highlight issues showing stronger grey-market demand.',
        },
        {
          title: 'Estimate lot capital and listing gain',
          text: 'Enter price band upper price, lot size, and GMP in the quick estimator to see required capital and indicative listing gain.',
        },
      ],
      faqs: [
        {
          question: 'Is grey market premium (GMP) guaranteed at listing?',
          answer:
            'No. GMP is an unofficial, unregulated pre-listing quote and can swing sharply before listing day. Always read the RHP and financials.',
        },
        {
          question: 'What is the difference between Mainboard and SME IPOs?',
          answer:
            'Mainboard IPOs list on NSE/BSE with smaller retail lot sizes (~₹15,000), while SME IPOs list on NSE Emerge or BSE SME with larger minimum lots (typically ₹1 lakh+) and lower liquidity.',
        },
      ],
    },
  },
  {
    slug: 'screener',
    name: 'Indian Stock Screener',
    shortName: 'Stock Screener',
    group: 'screen',
    tagline: 'Client-side screener over 2,000+ NSE stocks with presets, filters and factor weights.',
    description:
      'Filter, sort, and re-weight over 2,000 Indian NSE stocks by P/E, P/B, EV/EBITDA, ROE, ROCE, Debt/Equity, promoter holding, MTF eligibility, Magic Formula rank and Graham score.',
    keywords: ['indian stock screener', 'nse stock screener', 'value stocks india', 'magic formula india'],
    icon: 'filter',
    seo: {
      howToTitle: 'How to screen Indian stocks in your browser',
      steps: [
        {
          title: 'Pick a one-click preset or start from all stocks',
          text: 'Choose Deep Value, Quality Value, Magic Formula, Graham Defensive, MTF Eligible, or Nifty 500 only.',
        },
        {
          title: 'Refine numeric and sector filters',
          text: 'Filter by sector, max P/E, min ROE, max Debt/Equity, min market cap, or search by ticker and company name.',
        },
        {
          title: 'Sort or re-weight factors',
          text: 'Adjust Value, Quality, Growth, and Momentum sliders to compute your own custom rank instantly with zero server calls.',
        },
      ],
      faqs: [
        {
          question: 'Does the stock screener send my filters or watchlist to a server?',
          answer:
            'No. The snapshot dataset downloads once as static JSON and all filtering, sorting, and custom scoring run locally in your browser.',
        },
        {
          question: 'What is the Value Score in this screener?',
          answer:
            'It is an equal-weight percentile composite of five valuation yields: Earnings Yield (E/P), Book Yield (B/P), Sales Yield (S/P), EBITDA/EV, and FCF Yield.',
        },
      ],
    },
  },
  {
    slug: 'watchlist',
    name: 'Value Watchlist Scorer',
    shortName: 'Value Watchlist',
    group: 'screen',
    tagline: 'Nifty500 Value 50 (4-factor) and BSE Enhanced Value (3-factor) cross-sectional z-score ranker.',
    description:
      'Rank Indian value stocks cheapest-first using cross-sectional z-scores of E/P, B/P, S/P and Dividend Yield, seeded with 15 liquid PSU/value stocks and editable custom entries.',
    keywords: [
      'nifty500 value 50 formula',
      'stock value score calculator',
      'psu value watchlist',
      'screener watchlist',
    ],
    icon: 'eye',
    seo: {
      howToTitle: 'How to rank a value stock watchlist',
      steps: [
        {
          title: 'Review the seeded 15-stock watchlist',
          text: 'Compare P/E, P/B, Dividend Yield, ROCE, ROE and composite Value Score across 15 liquid Indian value stocks.',
        },
        {
          title: 'Toggle 4-factor vs 3-factor scoring',
          text: 'Switch between Nifty500 Value 50 (includes Dividend Yield) and BSE Enhanced Value (excludes Dividend Yield to reduce tax-drag bias).',
        },
        {
          title: 'Add or edit tickers live',
          text: 'Add your own NSE ticker fundamentals to recompute cross-sectional z-scores and ranks instantly in your browser.',
        },
      ],
      faqs: [
        {
          question: 'How is the Nifty500 Value 50 score computed?',
          answer:
            'Each stock yield (1/PE, 1/PB, Sales/Price, Dividend Yield) is converted to a population z-score across the watchlist, averaged, and transformed via (1 + z) for z > 0 or 1 / (1 - z) otherwise.',
        },
        {
          question: 'Where is my custom watchlist saved?',
          answer: 'Custom additions stay in your browser localStorage and never leave your device.',
        },
      ],
    },
  },
  {
    slug: 'brokers',
    name: 'Indian Stock Broker Compare',
    shortName: 'Broker Compare',
    group: 'screen',
    tagline: 'Compare real charges across 30 Indian stock brokers: AMC, delivery, F&O, MTF and DP-sell fees.',
    description:
      'Compare 30 Indian discount and full-service stock brokers across 12 verified charge fields including demat AMC, delivery/intraday/F&O brokerage, MTF interest rates, pledge and DP-sell fees.',
    keywords: [
      'indian stock broker comparison',
      'lowest brokerage india',
      'mtf interest rate comparison',
      'zero amc demat',
    ],
    icon: 'scale',
    seo: {
      howToTitle: 'How to compare Indian stock broker charges',
      steps: [
        {
          title: 'Filter by broker type and fee flags',
          text: 'Toggle ₹0 AMC, ₹0 Delivery, Discount vs Full-Service, or Verified-official entries.',
        },
        {
          title: 'Sort by lowest MTF interest rate',
          text: 'Compare true MTF funding rates and check whether low teaser rates apply only to small slabs.',
        },
        {
          title: 'Run the trade cost estimator',
          text: 'Enter your monthly delivery, intraday, and F&O orders to see how flat-fee brokers compare against zero-delivery plans once DP-sell charges are included.',
        },
      ],
      faqs: [
        {
          question: 'Why are STT, stamp duty and GST not ranked per broker?',
          answer:
            'Statutory charges (STT/CTT, stamp duty, SEBI turnover fee, exchange transaction charges, and 18% GST) are set by regulators and exchanges, so they are identical across brokers.',
        },
        {
          question: 'What is the DP-sell charge?',
          answer:
            'Depository Participant (CDSL/NSDL) charges (~₹10 to ₹20 + GST per scrip per day) apply whenever you sell delivery shares from your demat account, even with ₹0 delivery brokerage.',
        },
      ],
    },
  },
  {
    slug: 'xirr',
    name: 'XIRR Calculator (CAS / CSV)',
    shortName: 'XIRR Calculator',
    group: 'portfolio',
    tagline: 'Compute true annualised XIRR from irregular SIPs, lump sums, redemptions or pasted CSV rows.',
    description:
      'Calculate exact XIRR (Extended Internal Rate of Return) for Indian mutual fund SIPs, lump sums and partial withdrawals. Paste CSV or CAS transaction rows or edit cashflows directly in your browser.',
    keywords: [
      'xirr calculator india',
      'mutual fund xirr from csv',
      'cas xirr calculator',
      'sip xirr calculator',
    ],
    icon: 'percent',
    seo: {
      howToTitle: 'How to calculate XIRR from cashflows or CSV',
      steps: [
        {
          title: 'Enter or paste your transactions',
          text: 'Use negative amounts for investments (outflows) and positive amounts for redemptions plus your current portfolio value (inflows).',
        },
        {
          title: 'Import CSV or CAS rows in one click',
          text: 'Paste date,amount lines (YYYY-MM-DD or DD-MM-YYYY) or upload a local CSV file; parsing happens 100% on your device.',
        },
        {
          title: 'Read XIRR, absolute return and net gain',
          text: 'Compare your annualised XIRR against simple absolute return and weighted average holding period.',
        },
      ],
      faqs: [
        {
          question: 'What sign convention does XIRR use?',
          answer:
            'Money leaving your bank account (investments/SIPs) is negative; money coming back (dividends, redemptions, and current portfolio value as of today) is positive.',
        },
        {
          question: 'Why does XIRR differ from CAGR?',
          answer:
            'CAGR works only for a single lump-sum investment. XIRR accounts for the exact date of every SIP installment, top-up, and partial withdrawal.',
        },
      ],
    },
  },
  {
    slug: 'mf-overlap',
    name: 'Mutual Fund Overlap Calculator',
    shortName: 'MF Overlap',
    group: 'portfolio',
    tagline: 'Check stock portfolio overlap between two Indian mutual funds or custom holdings lists.',
    description:
      'Measure exact weight overlap percentage, common stock holdings, and hidden concentration between popular Indian equity mutual funds or your own pasted holdings.',
    keywords: ['mutual fund overlap calculator india', 'mf portfolio overlap', 'common stocks mutual funds'],
    icon: 'layers',
    seo: {
      howToTitle: 'How to check mutual fund portfolio overlap',
      steps: [
        {
          title: 'Paste the holdings of two funds',
          text: 'Copy the Stock,Weight% rows from each fund factsheet (one stock per line) into Fund A and Fund B. A labelled sample is provided to try the tool.',
        },
        {
          title: 'Review the weight overlap percentage',
          text: 'Weight overlap sums min(weight in Fund A, weight in Fund B) across every shared stock.',
        },
        {
          title: 'Inspect the shared stocks table',
          text: 'See which stocks drive overlap and read the concentration verdict before adding another similar fund.',
        },
      ],
      faqs: [
        {
          question: 'How is mutual fund overlap percentage calculated?',
          answer:
            'For every stock held by both funds, we take the smaller of the two portfolio weights and sum those minimums. Identical portfolios score 100%; completely disjoint portfolios score 0%.',
        },
        {
          question: 'How much overlap is too much?',
          answer:
            'As a general rule of thumb, overlap above 35–40% between two active funds means you may be paying extra expense ratio for largely similar holdings.',
        },
      ],
    },
  },
  {
    slug: 'expense-ratio',
    name: 'Expense Ratio Drag Calculator',
    shortName: 'Expense Ratio Drag',
    group: 'portfolio',
    tagline: 'See how a 1% Regular vs Direct mutual fund TER gap compounds over 5 to 30 years.',
    description:
      'Compare Direct vs Regular mutual fund Total Expense Ratio (TER) drag on SIPs and lump sums over time with year-by-year compounding charts and total fee loss in rupees.',
    keywords: [
      'expense ratio calculator india',
      'direct vs regular mutual fund calculator',
      'ter drag calculator',
    ],
    icon: 'trending-down',
    seo: {
      howToTitle: 'How to calculate mutual fund expense ratio drag',
      steps: [
        {
          title: 'Enter lump sum, monthly SIP, horizon and gross return',
          text: 'Input your starting corpus, monthly SIP, investment years, and expected pre-fee annual return.',
        },
        {
          title: 'Set Direct and Regular TER percentages',
          text: 'Compare typical Direct TER (0.1%–0.7%) against Regular TER (1.2%–2.2%) or any two funds.',
        },
        {
          title: 'Inspect the rupee wealth lost to fees',
          text: 'Review the final corpus difference, percentage wealth lost, and the multi-year growth chart.',
        },
      ],
      faqs: [
        {
          question: 'Is expense ratio deducted once or every year?',
          answer:
            'Total Expense Ratio (TER) is accrued daily from the fund NAV and compounds every year on your entire portfolio value, not just on profits.',
        },
        {
          question: 'Why does a 1% TER difference cost more than 1% of final wealth?',
          answer:
            'Because fees paid in early years also lose all the future compounding those rupees would have earned over the remaining horizon.',
        },
      ],
    },
  },
  {
    slug: 'rebalance',
    name: 'Asset Allocation Drift & Rebalance',
    shortName: 'Rebalance & Drift',
    group: 'portfolio',
    tagline:
      'Measure portfolio drift and compute buy-only or full rebalance trades with a plain-words summary.',
    description:
      'Track Indian portfolio asset allocation drift across Equity, Debt, Gold, International Equity and REITs, and generate exact buy/sell or fresh-cash rebalance trades.',
    keywords: [
      'portfolio rebalance calculator india',
      'asset allocation drift',
      'buy only rebalance',
      'max sharpe india',
    ],
    icon: 'pie-chart',
    seo: {
      howToTitle: 'How to rebalance your portfolio and fix allocation drift',
      steps: [
        {
          title: 'Enter current holdings and target weights',
          text: 'Fill in rupee values and target percentages for each asset class so targets total 100%.',
        },
        {
          title: 'Choose Full Rebalance or Fresh-Cash (Buy-Only)',
          text: 'Add an optional new investment amount to rebalance with zero capital-gains selling where possible.',
        },
        {
          title: 'Review drift alerts and concentration summary',
          text: 'Check which sleeves breached your drift band (default 5%) and read the deterministic portfolio summary.',
        },
      ],
      faqs: [
        {
          question: 'What is buy-only rebalancing?',
          answer:
            'Instead of selling overweight assets (which can trigger Indian STCG/LTCG capital gains tax and exit loads), you direct fresh SIP or lump-sum cash toward underweight sleeves first.',
        },
        {
          question: 'How often should I rebalance?',
          answer:
            'Common approaches are once a year or whenever any major asset class drifts more than 5 percentage points from its target weight.',
        },
      ],
    },
  },
  {
    slug: 'dividend-yield',
    name: 'Dividend Yield & Income Calculator',
    shortName: 'Dividend Yield',
    group: 'portfolio',
    tagline: 'Calculate dividend yield, yield-on-cost, Indian tax-slab impact and DRIP reinvestment.',
    description:
      'Compute stock or portfolio dividend yield, yield-on-cost, annual and monthly cash income, Indian income-tax slab and TDS (>₹10,000) impact, and multi-year dividend growth projections.',
    keywords: [
      'dividend yield calculator india',
      'dividend tax calculator india',
      'yield on cost calculator',
    ],
    icon: 'coins',
    seo: {
      howToTitle: 'How to calculate post-tax dividend yield in India',
      steps: [
        {
          title: 'Enter share price, buy price, shares and annual DPS',
          text: 'Provide current price, your average purchase price, share count, and annual dividend per share (DPS).',
        },
        {
          title: 'Select your marginal income tax slab',
          text: 'In India dividends are taxed at your slab rate (plus surcharge/cess) and companies deduct 10% TDS above ₹10,000 per financial year per company.',
        },
        {
          title: 'Project multi-year dividend income',
          text: 'Set expected dividend growth rate and horizon to estimate future annual income with and without reinvestment.',
        },
      ],
      faqs: [
        {
          question: 'How are stock dividends taxed in India?',
          answer:
            'Dividends are added to your income under Income from Other Sources and taxed at your applicable income tax slab rate. Resident shareholders face 10% TDS if dividends from a single company exceed ₹10,000 in a financial year (Budget 2025 limit; formerly ₹5,000).',
        },
        {
          question: 'What is Yield on Cost (YoC)?',
          answer:
            'Yield on Cost equals annual dividend per share divided by your original purchase price. It rises over time when a company grows its dividend.',
        },
      ],
    },
  },
  {
    slug: 'portfolio-lab',
    name: 'Portfolio Allocation Lab',
    shortName: 'Allocation Lab',
    group: 'portfolio',
    tagline:
      'Max Sharpe, min variance, risk parity and risk-profile mixes over 23 assets, with Monte Carlo projections.',
    description:
      'Build a long-only mix of Indian and global funds with max Sharpe, min variance, risk parity, max return or a questionnaire-based risk profile, see a 12% return floor, sleeve caps and a seeded Monte Carlo wealth projection.',
    keywords: [
      'portfolio optimizer india',
      'max sharpe portfolio calculator',
      'risk profile questionnaire india',
      'monte carlo sip projection',
    ],
    icon: 'flask',
    seo: {
      howToTitle: 'How to build a portfolio mix in the Allocation Lab',
      steps: [
        {
          title: 'Pick an objective',
          text: 'Choose max Sharpe, min variance, inverse-volatility risk parity, max return, or a starting mix for your risk profile.',
        },
        {
          title: 'Set the return floor and sleeve caps',
          text: 'Assets below a 12% forward-return floor are left out unless you include them, and sleeve caps stop any one asset taking over the mix.',
        },
        {
          title: 'Read the projection',
          text: 'Enter a lump sum, monthly SIP and horizon to see bear, base and bull paths plus a 1,000-path Monte Carlo band.',
        },
      ],
      faqs: [
        {
          question: 'Are the expected returns guaranteed?',
          answer:
            'No. They are conservative forward planning assumptions, not track records or promises. This tool is for education, not investment advice.',
        },
        {
          question: 'How is the max Sharpe mix found?',
          answer:
            'The lab scores 4,000 deterministic long-only sample portfolios in your browser and keeps the one with the best excess return per unit of volatility.',
        },
      ],
    },
  },
  {
    slug: 'factsheet',
    name: 'Fund Factsheet Summary',
    shortName: 'Fund Factsheet',
    group: 'research',
    tagline:
      'Build-time Indian fund factsheet snapshots plus optional client-side AI summary for pasted factsheets.',
    description:
      'Browse curated static factsheet summaries for 23 Indian equity, international, gold, REIT and debt sleeves, or summarize any pasted fund factsheet excerpt in your browser with optional AI assist.',
    keywords: ['mutual fund factsheet summary', 'indian mutual fund analyzer', 'amfi fund factsheet'],
    icon: 'file-text',
    hasAi: true,
    seo: {
      howToTitle: 'How to review a mutual fund factsheet',
      steps: [
        {
          title: 'Browse the curated Indian fund sleeves',
          text: 'Filter 23 documented Indian equity, global, gold, REIT, arbitrage and debt sleeves by category to compare expected return, volatility, CAGR and risk notes.',
        },
        {
          title: 'Paste an excerpt from any uploaded factsheet',
          text: 'Paste key paragraphs or table text from a scheme factsheet into the browser-only box.',
        },
        {
          title: 'Use deterministic extraction or optional AI assist',
          text: 'Instant regex extraction pulls TER, AUM, exit load, benchmark and riskometer locally; optional AI assist summarizes the numbers with an educational disclaimer.',
        },
      ],
      faqs: [
        {
          question: 'Does pasting a factsheet upload anything to Oriz servers?',
          answer:
            'Oriz has no backend server for this app. Deterministic metric extraction runs 100% locally. Optional AI assist only runs when you click it and accept the once-per-device consent dialog, and supports local-only mode.',
        },
        {
          question: 'Is the factsheet summary investment advice?',
          answer:
            'No. All summaries only explain disclosed metrics and historical figures for educational use.',
        },
      ],
    },
  },
  {
    slug: 'glossary',
    name: 'Indian Market Ratio & Term Glossary',
    shortName: 'Market Glossary',
    group: 'research',
    tagline:
      'Instant search across 45+ Indian stock market and mutual fund ratios, with optional AI follow-up.',
    description:
      'Search 45+ Indian stock market, valuation, mutual fund, IPO and brokerage terms (P/E, P/B, EV/EBITDA, ROCE, XIRR, TER, MMI, GMP, MTF, STT) with formulas, examples, and optional AI follow-up Q&A.',
    keywords: [
      'indian stock market glossary',
      'financial ratios india',
      'mutual fund terms explained',
      'pe pb roce formula',
    ],
    icon: 'book-open',
    hasAi: true,
    seo: {
      howToTitle: 'How to use the Indian market glossary',
      steps: [
        {
          title: 'Search any ratio or acronym',
          text: 'Type P/E, ROCE, XIRR, GMP, MTF, STT, or any topic to filter the static build-time glossary instantaneously via MiniSearch.',
        },
        {
          title: 'Filter by category',
          text: 'Browse Valuation, Profitability, Mutual Funds, IPO & Trading, or Risk & Portfolio terms.',
        },
        {
          title: 'Ask an optional follow-up question',
          text: 'Need a plain-English walkthrough of how two ratios relate to your computed numbers? Use the optional AI explainer panel below.',
        },
      ],
      faqs: [
        {
          question: 'Does the glossary work offline or without AI?',
          answer:
            'Yes. All 45+ definitions, formulas and Indian-market examples are built into the static site and require zero AI or network calls.',
        },
        {
          question: 'Will the optional AI follow-up recommend stocks to buy?',
          answer:
            'No. It is strictly scoped to explaining financial definitions and computed ratios for education, with a YMYL disclaimer.',
        },
      ],
    },
  },
];

export function getMarketTool(slug: string): MarketToolDef {
  const found = MARKET_TOOLS.find((t) => t.slug === slug);
  if (!found) throw new Error(`Unknown market tool: ${slug}`);
  return found;
}

export function toolHref(slug: string): string {
  return `/${slug}/`;
}
